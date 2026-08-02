/**
 * RAG Chat API Route
 * Provides AI tutoring with source citations from uploaded materials
 */

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import {
  generateRAGAnswer,
  streamRAGAnswer,
  generateFollowUpQuestions,
} from "@/lib/rag";
import type { RAGChatMessage } from "@/lib/rag/types";
import { logger } from "@/lib/logging/logger";
import { validateBody, validateQuery, unauthorizedResponse, notFoundResponse, internalErrorResponse, rateLimitedResponse, withRateLimitHeaders } from "@/lib/validations/middleware";
import { uuidSchema } from "@/lib/validations/schemas/common";
import { checkRateLimit, getRateLimitIdentifier, RATE_LIMITS } from "@/lib/security/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Request validation schemas
const chatRequestSchema = z.object({
  message: z.string().min(1).max(4000, { message: 'Message must be between 1 and 4000 characters' }),
  materialId: uuidSchema,
  sessionId: uuidSchema.optional(),
  explanationMode: z.enum(["standard", "simple", "exam_focused"]).optional().default("standard"),
  stream: z.boolean().optional().default(false),
});

const chatQuerySchema = z.object({
  sessionId: uuidSchema.optional(),
  materialId: uuidSchema.optional(),
});

const deleteQuerySchema = z.object({
  sessionId: uuidSchema,
});

/**
 * POST: Send a message and get AI response
 */
export async function POST(request: NextRequest) {
  const chatLogger = logger.child({ route: 'chat', method: 'POST' });

  try {
    // Authenticate user
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return unauthorizedResponse();
    }

    // Rate limiting
    const rateLimitId = getRateLimitIdentifier(user.id, undefined, 'chat');
    const rateLimit = checkRateLimit(rateLimitId, RATE_LIMITS.chat);
    if (!rateLimit.success) {
      chatLogger.warn('Rate limit exceeded', { userId: user.id });
      return rateLimitedResponse(Math.ceil((rateLimit.resetAt - Date.now()) / 1000), rateLimit);
    }

    // Store rate limit info for response headers
    const rateLimitInfo = rateLimit;

    // Validate request body
    const validation = await validateBody(request, chatRequestSchema);
    if (!validation.success) {
      return validation.error;
    }

    const { message, materialId, sessionId, explanationMode, stream } = validation.data;

    // Verify user has access to this material
    const { data: material, error: materialError } = await supabase
      .from("study_materials")
      .select("id, title")
      .eq("id", materialId)
      .eq("user_id", user.id)
      .single();

    if (materialError || !material) {
      return notFoundResponse('Material');
    }

    // Get or create session
    let currentSessionId = sessionId;
    if (!currentSessionId) {
      const { data: newSession } = await supabase
        .from("rag_chat_sessions")
        .insert({
          user_id: user.id,
          material_id: materialId,
          title: message.substring(0, 100),
        })
        .select()
        .single();

      currentSessionId = newSession?.id;
    }

    // Get conversation history
    const conversationHistory = await getConversationHistory(
      supabase,
      currentSessionId,
      user.id
    );

    // Save user message
    if (currentSessionId) {
      await supabase.from("rag_chat_messages").insert({
        session_id: currentSessionId,
        user_id: user.id,
        role: "user",
        content: message,
      });
    }

    // Stream response if requested
    if (stream) {
      return streamResponse(
        message,
        user.id,
        materialId,
        currentSessionId,
        conversationHistory,
        explanationMode
      );
    }

    // Generate non-streaming response
    const response = await generateRAGAnswer(
      message,
      {
        userId: user.id,
        materialId,
        conversationHistory,
      },
      { explanationMode }
    );

    // Save assistant message
    if (currentSessionId) {
      await supabase.from("rag_chat_messages").insert({
        session_id: currentSessionId,
        user_id: user.id,
        role: "assistant",
        content: response.answer,
        citations: response.citations,
        confidence_score: response.confidenceScore,
        explanation_mode: response.explanationMode,
        prompt_tokens: response.tokensUsed.prompt,
        completion_tokens: response.tokensUsed.completion,
      });
    }

    // Generate follow-up questions
    const followUpQuestions = await generateFollowUpQuestions(
      response.answer,
      response.citations,
      message
    ).catch(() => []);

    const jsonResponse = NextResponse.json({
      sessionId: currentSessionId,
      answer: response.answer,
      citations: response.citations,
      confidenceScore: response.confidenceScore,
      explanationMode: response.explanationMode,
      followUpQuestions,
      tokensUsed: response.tokensUsed,
    });

    return withRateLimitHeaders(jsonResponse, rateLimitInfo);
  } catch (error) {
    chatLogger.error('Chat error', { error });
    return internalErrorResponse(error instanceof Error ? error.message : 'Chat failed');
  }
}

/**
 * Stream response using SSE
 */
function streamResponse(
  message: string,
  userId: string,
  materialId: string,
  sessionId: string | undefined,
  conversationHistory: RAGChatMessage[],
  explanationMode?: "standard" | "simple" | "exam_focused"
): Response {
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      try {
        const generator = streamRAGAnswer(
          message,
          {
            userId,
            materialId,
            conversationHistory,
          },
          { explanationMode }
        );

        let fullAnswer = "";
        let citations;

        for await (const chunk of generator) {
          if (chunk.citations) {
            citations = chunk.citations;
            // Send citations as first event
            const citationData = `data: ${JSON.stringify({
              type: "citations",
              citations,
            })}\n\n`;
            controller.enqueue(encoder.encode(citationData));
          }

          if (chunk.content) {
            fullAnswer += chunk.content;
            const contentData = `data: ${JSON.stringify({
              type: "content",
              content: chunk.content,
            })}\n\n`;
            controller.enqueue(encoder.encode(contentData));
          }

          if (chunk.done) {
            break;
          }
        }

        // Get final result - the generator returns RAGResponse when done
        const result = await generator.next();
        const finalResponse = result.value as import("@/lib/rag/types").RAGResponse | undefined;

        // Save to database
        if (sessionId) {
          const supabase = await createClient();
          await supabase.from("rag_chat_messages").insert({
            session_id: sessionId,
            user_id: userId,
            role: "assistant",
            content: fullAnswer,
            citations: finalResponse?.citations || citations,
            confidence_score: finalResponse?.confidenceScore,
            explanation_mode: finalResponse?.explanationMode,
            prompt_tokens: finalResponse?.tokensUsed?.prompt,
            completion_tokens: finalResponse?.tokensUsed?.completion,
          });
        }

        // Send final event with metadata
        const finalData = `data: ${JSON.stringify({
          type: "done",
          sessionId,
          confidenceScore: finalResponse?.confidenceScore,
          tokensUsed: finalResponse?.tokensUsed,
        })}\n\n`;
        controller.enqueue(encoder.encode(finalData));
      } catch (error) {
        const errorData = `data: ${JSON.stringify({
          type: "error",
          error: error instanceof Error ? error.message : "Stream error",
        })}\n\n`;
        controller.enqueue(encoder.encode(errorData));
      }

      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}

/**
 * Get conversation history for a session
 */
async function getConversationHistory(
  supabase: Awaited<ReturnType<typeof createClient>>,
  sessionId: string | undefined,
  userId: string
): Promise<RAGChatMessage[]> {
  if (!sessionId) return [];

  const { data: messages } = await supabase
    .from("rag_chat_messages")
    .select("id, role, content, citations, created_at")
    .eq("session_id", sessionId)
    .eq("user_id", userId)
    .order("created_at", { ascending: true })
    .limit(20);

  return (
    messages?.map((m) => ({
      id: m.id,
      role: m.role as "user" | "assistant",
      content: m.content,
      citations: m.citations,
      createdAt: new Date(m.created_at),
    })) || []
  );
}

/**
 * GET: Get chat sessions and history
 */
export async function GET(request: NextRequest) {
  const chatLogger = logger.child({ route: 'chat', method: 'GET' });

  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return unauthorizedResponse();
    }

    // Validate query parameters
    const validation = validateQuery(request, chatQuerySchema);
    if (!validation.success) {
      return validation.error;
    }

    const { sessionId, materialId } = validation.data;

    // Get specific session with messages
    if (sessionId) {
      const { data: session, error } = await supabase
        .from("rag_chat_sessions")
        .select(
          `
          id,
          title,
          material_id,
          created_at,
          updated_at,
          rag_chat_messages (
            id,
            role,
            content,
            citations,
            confidence_score,
            explanation_mode,
            created_at
          )
        `
        )
        .eq("id", sessionId)
        .eq("user_id", user.id)
        .single();

      if (error || !session) {
        return notFoundResponse('Session');
      }

      return NextResponse.json(session);
    }

    // List sessions for a material
    if (materialId) {
      const { data: sessions } = await supabase
        .from("rag_chat_sessions")
        .select("id, title, created_at, updated_at")
        .eq("material_id", materialId)
        .eq("user_id", user.id)
        .order("updated_at", { ascending: false });

      return NextResponse.json({ sessions: sessions || [] });
    }

    // List all sessions
    const { data: sessions } = await supabase
      .from("rag_chat_sessions")
      .select(
        `
        id,
        title,
        material_id,
        created_at,
        updated_at,
        study_materials (
          title
        )
      `
      )
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false })
      .limit(50);

    return NextResponse.json({ sessions: sessions || [] });
  } catch (error) {
    chatLogger.error('Get chat error', { error });
    return internalErrorResponse(error instanceof Error ? error.message : 'Failed to get chat');
  }
}

/**
 * DELETE: Delete a chat session
 */
export async function DELETE(request: NextRequest) {
  const chatLogger = logger.child({ route: 'chat', method: 'DELETE' });

  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return unauthorizedResponse();
    }

    // Validate query parameters
    const validation = validateQuery(request, deleteQuerySchema);
    if (!validation.success) {
      return validation.error;
    }

    const { sessionId } = validation.data;

    // Messages cascade delete with session
    const { error } = await supabase
      .from("rag_chat_sessions")
      .delete()
      .eq("id", sessionId)
      .eq("user_id", user.id);

    if (error) {
      throw error;
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    chatLogger.error('Delete chat error', { error });
    return internalErrorResponse(error instanceof Error ? error.message : 'Delete failed');
  }
}
