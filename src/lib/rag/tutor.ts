/**
 * RAG Tutor
 * AI tutor that answers questions using retrieved context with citations
 */

import OpenAI from "openai";
import { retrieve, resultsToCitations, rerankResults, filterByConfidence } from "./retrieval";
import type {
  RAGResponse,
  RAGChatMessage,
  Citation,
  SearchResult,
  SearchOptions,
} from "./types";

const DEFAULT_MODEL = "gpt-4o";
const MAX_CONTEXT_TOKENS = 4000;
const MIN_CONFIDENCE = 0.5;

interface TutorOptions {
  model?: string;
  maxContextTokens?: number;
  minConfidence?: number;
  explanationMode?: "standard" | "simple" | "exam_focused";
  searchOptions?: SearchOptions;
}

interface TutorContext {
  userId: string;
  materialId: string;
  conversationHistory?: RAGChatMessage[];
}

/**
 * Get OpenAI client
 */
function getOpenAIClient(): OpenAI {
  return new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });
}

/**
 * Generate an answer using RAG
 */
export async function generateRAGAnswer(
  question: string,
  context: TutorContext,
  options?: TutorOptions
): Promise<RAGResponse> {
  const model = options?.model || DEFAULT_MODEL;
  const maxContextTokens = options?.maxContextTokens || MAX_CONTEXT_TOKENS;
  const minConfidence = options?.minConfidence || MIN_CONFIDENCE;
  const explanationMode = options?.explanationMode || "standard";

  // Retrieve relevant chunks
  const searchOptions: SearchOptions = {
    type: "hybrid",
    topK: 10,
    materialId: context.materialId,
    ...options?.searchOptions,
  };

  let results = await retrieve(question, context.userId, searchOptions);

  // Rerank and filter results
  results = rerankResults(results as SearchResult[], question);
  results = filterByConfidence(results as SearchResult[], minConfidence);

  if (results.length === 0) {
    return createNoContextResponse(explanationMode);
  }

  // Select top chunks that fit within token budget
  const selectedChunks = selectChunksWithinBudget(results as SearchResult[], maxContextTokens);
  const citations = resultsToCitations(selectedChunks);

  // Build prompt with context
  const systemPrompt = buildSystemPrompt(explanationMode, citations);
  const userPrompt = buildUserPrompt(question, selectedChunks, explanationMode);

  // Build messages including conversation history
  const messages = buildMessages(
    systemPrompt,
    userPrompt,
    context.conversationHistory
  );

  // Call OpenAI
  const client = getOpenAIClient();
  const response = await client.chat.completions.create({
    model,
    messages,
    temperature: 0.7,
    max_tokens: 1500,
  });

  const answer = response.choices[0]?.message?.content || "";
  const confidenceScore = calculateConfidence(results as SearchResult[]);

  return {
    answer,
    citations,
    confidenceScore,
    explanationMode,
    tokensUsed: {
      prompt: response.usage?.prompt_tokens || 0,
      completion: response.usage?.completion_tokens || 0,
      total: response.usage?.total_tokens || 0,
    },
  };
}

/**
 * Stream RAG answer for real-time response
 */
export async function* streamRAGAnswer(
  question: string,
  context: TutorContext,
  options?: TutorOptions
): AsyncGenerator<
  { content: string; done: boolean; citations?: Citation[] },
  RAGResponse,
  unknown
> {
  const model = options?.model || DEFAULT_MODEL;
  const maxContextTokens = options?.maxContextTokens || MAX_CONTEXT_TOKENS;
  const minConfidence = options?.minConfidence || MIN_CONFIDENCE;
  const explanationMode = options?.explanationMode || "standard";

  // Retrieve relevant chunks
  const searchOptions: SearchOptions = {
    type: "hybrid",
    topK: 10,
    materialId: context.materialId,
    ...options?.searchOptions,
  };

  let results = await retrieve(question, context.userId, searchOptions);
  results = rerankResults(results as SearchResult[], question);
  results = filterByConfidence(results as SearchResult[], minConfidence);

  if (results.length === 0) {
    const noContextResponse = createNoContextResponse(explanationMode);
    yield { content: noContextResponse.answer, done: true, citations: [] };
    return noContextResponse;
  }

  const selectedChunks = selectChunksWithinBudget(results as SearchResult[], maxContextTokens);
  const citations = resultsToCitations(selectedChunks);

  // Yield citations first
  yield { content: "", done: false, citations };

  const systemPrompt = buildSystemPrompt(explanationMode, citations);
  const userPrompt = buildUserPrompt(question, selectedChunks, explanationMode);
  const messages = buildMessages(
    systemPrompt,
    userPrompt,
    context.conversationHistory
  );

  const client = getOpenAIClient();
  const stream = await client.chat.completions.create({
    model,
    messages,
    temperature: 0.7,
    max_tokens: 1500,
    stream: true,
  });

  let fullAnswer = "";
  let promptTokens = 0;
  let completionTokens = 0;

  for await (const chunk of stream) {
    const content = chunk.choices[0]?.delta?.content || "";
    if (content) {
      fullAnswer += content;
      yield { content, done: false };
    }

    // Estimate tokens (actual usage comes at end for streaming)
    if (chunk.usage) {
      promptTokens = chunk.usage.prompt_tokens;
      completionTokens = chunk.usage.completion_tokens;
    }
  }

  yield { content: "", done: true };

  const confidenceScore = calculateConfidence(results as SearchResult[]);

  return {
    answer: fullAnswer,
    citations,
    confidenceScore,
    explanationMode,
    tokensUsed: {
      prompt: promptTokens,
      completion: completionTokens,
      total: promptTokens + completionTokens,
    },
  };
}

/**
 * Build system prompt based on explanation mode
 */
function buildSystemPrompt(
  mode: "standard" | "simple" | "exam_focused",
  citations: Citation[]
): string {
  const basePrompt = `You are StudyOS's AI Tutor, helping students understand their study materials. You MUST ONLY answer based on the provided context from the user's documents.

IMPORTANT RULES:
1. ONLY use information from the provided context to answer
2. If the context doesn't contain enough information, say so clearly
3. Always reference the source by mentioning which section or page the information comes from
4. Be helpful, encouraging, and patient
5. If you're uncertain, indicate your level of confidence

Available sources (${citations.length} excerpts):
${citations.map((c, i) => `[${i + 1}] ${c.sectionTitle || "Excerpt"} (Page ${c.pageNumber || "N/A"})`).join("\n")}`;

  const modeInstructions = {
    standard: `
Teaching Style: Standard
- Provide clear, balanced explanations
- Use the exact terminology from the source material
- Include relevant examples from the context
- Explain concepts step by step`,

    simple: `
Teaching Style: Simple (ELI5)
- Use very simple language, avoid jargon
- Use everyday analogies and examples
- Break down complex ideas into tiny steps
- Imagine explaining to someone new to the topic
- Keep sentences short and clear`,

    exam_focused: `
Teaching Style: Exam-Focused
- Highlight key points likely to appear on exams
- Structure answers in a way that's easy to memorize
- Point out common misconceptions and traps
- Provide mnemonics or memory aids when helpful
- Focus on definitions, formulas, and core concepts
- Suggest how this might be tested`,
  };

  return basePrompt + "\n" + modeInstructions[mode];
}

/**
 * Build user prompt with context
 */
function buildUserPrompt(
  question: string,
  chunks: SearchResult[],
  mode: "standard" | "simple" | "exam_focused"
): string {
  const contextParts = chunks.map((chunk, i) => {
    const header = chunk.sectionTitle
      ? `[Source ${i + 1}: ${chunk.sectionTitle}]`
      : `[Source ${i + 1}]`;
    const page = chunk.pageNumber ? ` (Page ${chunk.pageNumber})` : "";
    return `${header}${page}\n${chunk.content}`;
  });

  const modeRequest = {
    standard: "",
    simple:
      "\n\nPlease explain this in the simplest possible terms, as if teaching a beginner.",
    exam_focused:
      "\n\nPlease focus on what's most important for exams and how this might be tested.",
  };

  return `Context from study materials:
---
${contextParts.join("\n\n---\n\n")}
---

Student's question: ${question}${modeRequest[mode]}

Please answer based on the context above, citing sources where appropriate.`;
}

/**
 * Build messages array including conversation history
 */
function buildMessages(
  systemPrompt: string,
  userPrompt: string,
  history?: RAGChatMessage[]
): Array<{ role: "system" | "user" | "assistant"; content: string }> {
  const messages: Array<{ role: "system" | "user" | "assistant"; content: string }> = [
    { role: "system", content: systemPrompt },
  ];

  // Add conversation history (last 6 messages to stay within context)
  if (history && history.length > 0) {
    const recentHistory = history.slice(-6);
    for (const msg of recentHistory) {
      if (msg.role === "user" || msg.role === "assistant") {
        messages.push({
          role: msg.role,
          content: msg.content,
        });
      }
    }
  }

  // Add current user prompt
  messages.push({ role: "user", content: userPrompt });

  return messages;
}

/**
 * Select chunks that fit within token budget
 */
function selectChunksWithinBudget(
  results: SearchResult[],
  maxTokens: number
): SearchResult[] {
  const selected: SearchResult[] = [];
  let totalTokens = 0;

  for (const result of results) {
    const chunkTokens = Math.ceil(result.content.length / 4);

    if (totalTokens + chunkTokens > maxTokens) {
      break;
    }

    selected.push(result);
    totalTokens += chunkTokens;
  }

  return selected;
}

/**
 * Calculate overall confidence score
 */
function calculateConfidence(results: SearchResult[]): number {
  if (results.length === 0) return 0;

  // Weighted average with more weight on top results
  let weightedSum = 0;
  let weightSum = 0;

  results.forEach((result, i) => {
    const weight = 1 / (i + 1); // First result has weight 1, second 0.5, etc.
    weightedSum += result.similarity * weight;
    weightSum += weight;
  });

  return weightedSum / weightSum;
}

/**
 * Create response when no relevant context is found
 */
function createNoContextResponse(
  mode: "standard" | "simple" | "exam_focused"
): RAGResponse {
  const message =
    "I couldn't find relevant information in your study materials to answer this question. This might be because:\n\n" +
    "1. The topic isn't covered in the uploaded materials\n" +
    "2. The question uses different terminology than the source\n" +
    "3. More specific context might help\n\n" +
    "Could you try rephrasing your question or uploading additional materials that cover this topic?";

  return {
    answer: message,
    citations: [],
    confidenceScore: 0,
    explanationMode: mode,
    tokensUsed: { prompt: 0, completion: 0, total: 0 },
  };
}

/**
 * Get follow-up questions based on context
 */
export async function generateFollowUpQuestions(
  answer: string,
  citations: Citation[],
  originalQuestion: string
): Promise<string[]> {
  const client = getOpenAIClient();

  const prompt = `Based on this Q&A exchange, suggest 3 follow-up questions the student might want to ask to deepen their understanding.

Original question: ${originalQuestion}

Answer: ${answer}

Topics covered: ${citations.map((c) => c.sectionTitle || "General").join(", ")}

Provide exactly 3 short, specific follow-up questions (one per line, no numbering):`;

  const response = await client.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [{ role: "user", content: prompt }],
    temperature: 0.7,
    max_tokens: 200,
  });

  const content = response.choices[0]?.message?.content || "";
  return content
    .split("\n")
    .map((q) => q.trim())
    .filter((q) => q.length > 0)
    .slice(0, 3);
}
