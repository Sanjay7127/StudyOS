/**
 * Process Study Material API Route
 * Executes the multi-agent workflow with streaming progress
 */

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createOrchestrator, type WorkflowConfig } from "@/agents";
import { z } from "zod";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Zod schema for process request validation
 */
const processRequestSchema = z.object({
  content: z.string().min(1, "Content is required").max(500000, "Content too large"),
  materialId: z.string().uuid("Invalid material ID"),
  sourceType: z.enum(["text", "file", "url", "youtube"]).optional(),
  quizConfig: z.object({
    totalQuestions: z.number().int().min(1).max(50).optional(),
    difficulty: z.enum(["easy", "medium", "hard", "mixed"]).optional(),
    questionTypes: z.array(z.enum(["mcq", "true_false", "fill_blank", "short_answer", "coding"])).optional(),
  }).optional(),
  flashcardConfig: z.object({
    maxCards: z.number().int().min(1).max(100).optional(),
    includeHints: z.boolean().optional(),
  }).optional(),
  plannerConfig: z.object({
    availableTimeMinutes: z.number().int().min(1).max(10000).optional(),
    studyDays: z.number().int().min(1).max(365).optional(),
    preferredStyle: z.enum(["intensive", "balanced", "relaxed"]).optional(),
  }).optional(),
});

type ProcessRequest = z.infer<typeof processRequestSchema>;

/**
 * Zod schema for GET streaming request validation
 */
const streamRequestSchema = z.object({
  materialId: z.string().uuid("Invalid material ID"),
  content: z.string().min(1, "Content is required").max(500000, "Content too large"),
});

export async function POST(request: NextRequest) {
  try {
    // Authenticate user
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    // Parse and validate request body
    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON body" },
        { status: 400 }
      );
    }

    const validation = processRequestSchema.safeParse(rawBody);
    if (!validation.success) {
      return NextResponse.json(
        {
          error: "Validation failed",
          details: validation.error.issues.map(i => ({
            path: i.path.join('.'),
            message: i.message,
          })),
        },
        { status: 400 }
      );
    }

    const body = validation.data;

    // Create orchestrator
    const config: WorkflowConfig = {
      userId: user.id,
      materialId: body.materialId,
      quizConfig: body.quizConfig,
      flashcardConfig: body.flashcardConfig,
      plannerConfig: body.plannerConfig,
    };

    const orchestrator = createOrchestrator(config);

    // Execute workflow
    const result = await orchestrator.execute(body.content, body.sourceType);

    // Store results in database
    if (result.status === "completed") {
      await storeResults(supabase, user.id, body.materialId, result);
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error("Process error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Processing failed" },
      { status: 500 }
    );
  }
}

/**
 * Streaming endpoint for real-time progress updates
 */
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const rawParams = {
    materialId: searchParams.get("materialId"),
    content: searchParams.get("content"),
  };

  // Validate query parameters
  const validation = streamRequestSchema.safeParse(rawParams);
  if (!validation.success) {
    return NextResponse.json(
      {
        error: "Validation failed",
        details: validation.error.issues.map(i => ({
          path: i.path.join('.'),
          message: i.message,
        })),
      },
      { status: 400 }
    );
  }

  const { materialId, content } = validation.data;

  // Authenticate user
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  // Create streaming response
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const orchestrator = createOrchestrator({
        userId: user.id,
        materialId,
        onProgress: (progress) => {
          const data = `data: ${JSON.stringify(progress)}\n\n`;
          controller.enqueue(encoder.encode(data));
        },
      });

      try {
        const result = await orchestrator.execute(content);

        // Send final result
        const finalData = `data: ${JSON.stringify({ type: "complete", result })}\n\n`;
        controller.enqueue(encoder.encode(finalData));
      } catch (error) {
        const errorData = `data: ${JSON.stringify({
          type: "error",
          error: error instanceof Error ? error.message : "Unknown error",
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

async function storeResults(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  materialId: string,
  result: Awaited<ReturnType<ReturnType<typeof createOrchestrator>["execute"]>>
) {
  // Store summary
  if (result.summary) {
    await supabase.from("content_summaries").upsert({
      material_id: materialId,
      user_id: userId,
      title: result.summary.title,
      short_summary: result.summary.shortSummary,
      detailed_summary: result.summary.detailedSummary,
      sections: result.summary.sections,
      key_takeaways: result.summary.keyTakeaways,
    });
  }

  // Store knowledge
  if (result.knowledge) {
    await supabase.from("extracted_knowledge").upsert({
      material_id: materialId,
      user_id: userId,
      concepts: result.knowledge.concepts,
      definitions: result.knowledge.definitions,
      formulas: result.knowledge.formulas,
      keywords: result.knowledge.keywords,
      learning_objectives: result.knowledge.learningObjectives,
      prerequisites: result.knowledge.prerequisites,
    });
  }

  // Store flashcards
  if (result.flashcards) {
    const deckResult = await supabase
      .from("flashcard_decks")
      .insert({
        material_id: materialId,
        user_id: userId,
        title: result.flashcards.title,
        description: result.flashcards.description,
        total_cards: result.flashcards.metadata.totalCards,
        cards_by_difficulty: result.flashcards.metadata.cardsByDifficulty,
        topics: result.flashcards.metadata.topics,
        estimated_study_time_minutes:
          result.flashcards.metadata.estimatedStudyTimeMinutes,
      })
      .select()
      .single();

    if (deckResult.data) {
      const cards = result.flashcards.cards.map((card) => ({
        deck_id: deckResult.data.id,
        user_id: userId,
        front: card.front,
        back: card.back,
        topic: card.topic,
        difficulty: card.difficulty,
        tags: card.tags,
        hints: card.hints,
      }));

      await supabase.from("flashcards").insert(cards);
    }
  }

  // Store study plan
  if (result.studyPlan) {
    await supabase.from("study_plans").insert({
      material_id: materialId,
      user_id: userId,
      title: result.studyPlan.title,
      total_time_minutes: result.studyPlan.totalTimeMinutes,
      items: result.studyPlan.items,
      revision_schedule: result.studyPlan.revisionSchedule,
      recommendations: result.studyPlan.recommendations,
    });
  }

  // Store workflow run
  await supabase.from("workflow_runs").insert({
    material_id: materialId,
    user_id: userId,
    status: result.status,
    total_duration_ms: result.totalDurationMs,
    total_tokens: result.totalTokens,
    errors: result.errors,
    results: {
      hasSummary: !!result.summary,
      hasKnowledge: !!result.knowledge,
      hasQuiz: !!result.quiz,
      hasFlashcards: !!result.flashcards,
      hasStudyPlan: !!result.studyPlan,
    },
    completed_at: new Date().toISOString(),
  });
}
