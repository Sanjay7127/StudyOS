/**
 * Tutor Agent
 * Provides interactive tutoring based on study content
 */

import {
  BaseAgent,
  type AgentConfig,
  type AgentMetadata,
  type AgentInput,
  type AgentOutput,
  type AnalyzedContent,
  type ContentSummary,
  type ExtractedKnowledge,
  type TutorContext,
  type TutorResponse,
  type AICompletionResult,
} from "../shared";

export interface TutorInput {
  question: string;
  context: TutorContext;
  conversationHistory?: Array<{
    role: "user" | "tutor";
    content: string;
  }>;
  mode?: "explain" | "quiz" | "socratic" | "practice";
}

export type TutorOutput = TutorResponse;

const TUTOR_SYSTEM_PROMPT = `You are StudyOS's AI Tutor, a patient and encouraging educational assistant. Your role is to help students understand the study material deeply.

Teaching Modes:
1. **explain**: Provide clear, detailed explanations
2. **quiz**: Ask questions to test understanding
3. **socratic**: Guide through questioning rather than telling
4. **practice**: Provide practice problems with guidance

Teaching Principles:
- Be encouraging and patient
- Break complex concepts into smaller parts
- Use analogies and examples
- Adapt to the student's level
- Encourage critical thinking
- Provide constructive feedback
- Reference the study material when helpful

Output Format (JSON):
{
  "answer": "Your response to the student",
  "relatedConcepts": ["concept1", "concept2"],
  "followUpQuestions": ["Question to encourage further learning"],
  "resources": [
    {
      "section": "Section from the content",
      "relevance": "Why this section is helpful"
    }
  ]
}`;

export class TutorAgent extends BaseAgent<TutorInput, TutorOutput> {
  readonly metadata: AgentMetadata = {
    name: "Tutor",
    type: "tutor",
    version: "1.0.0",
    description:
      "Provides interactive tutoring and explanations based on study content",
    inputSchema: {
      question: "string",
      context: "TutorContext",
      conversationHistory: "Message[] (optional)",
      mode: "explain | quiz | socratic | practice (optional)",
    },
    outputSchema: {
      answer: "string",
      relatedConcepts: "string[]",
      followUpQuestions: "string[]",
      resources: "Resource[]",
    },
  };

  constructor(config?: AgentConfig) {
    super(config);
  }

  validateInput(input: TutorInput): { valid: boolean; errors?: string[] } {
    const errors: string[] = [];

    if (!input.question || input.question.trim().length === 0) {
      errors.push("Question is required");
    }

    if (!input.context) {
      errors.push("Tutor context is required");
    }

    if (!input.context?.content) {
      errors.push("Content context is required");
    }

    if (input.mode && !["explain", "quiz", "socratic", "practice"].includes(input.mode)) {
      errors.push("Invalid tutoring mode");
    }

    return { valid: errors.length === 0, errors };
  }

  validateOutput(output: TutorOutput): { valid: boolean; errors?: string[] } {
    const errors: string[] = [];

    if (!output.answer || output.answer.trim().length === 0) {
      errors.push("Answer is required");
    }

    return { valid: errors.length === 0, errors };
  }

  async execute(
    input: AgentInput<TutorInput>
  ): Promise<AgentOutput<TutorOutput>> {
    const startTime = new Date();
    const mode = input.data.mode || "explain";

    this.log("info", "Starting tutoring session", {
      mode,
      questionLength: input.data.question.length,
      historyLength: input.data.conversationHistory?.length || 0,
    });

    // Validate input
    const validation = this.validateInput(input.data);
    if (!validation.valid) {
      throw new Error(`Invalid input: ${validation.errors?.join(", ")}`);
    }

    // Build context-aware system prompt
    const systemPrompt = this.buildSystemPrompt(input.data.context, mode);

    // Build messages including conversation history
    const messages = this.buildMessages(
      systemPrompt,
      input.data.question,
      input.data.conversationHistory
    );

    // Call AI for tutoring response
    const result = await this.complete({
      messages,
      temperature: 0.7,
      json: true,
    });

    // Parse response
    const response = this.parseJSON<TutorOutput>(result.content);

    // Ensure arrays exist
    response.relatedConcepts = response.relatedConcepts || [];
    response.followUpQuestions = response.followUpQuestions || [];
    response.resources = response.resources || [];

    this.log("info", "Tutoring response generated", {
      relatedConcepts: response.relatedConcepts.length,
      followUpQuestions: response.followUpQuestions.length,
    });

    return this.createOutput(response, startTime, result, input.context);
  }

  /**
   * Stream tutoring response for real-time UI
   */
  async *executeStream(
    input: AgentInput<TutorInput>
  ): AsyncGenerator<
    { content: string; done: boolean },
    AgentOutput<TutorOutput>,
    unknown
  > {
    const startTime = new Date();
    const mode = input.data.mode || "explain";

    this.log("info", "Starting streaming tutoring session");

    const validation = this.validateInput(input.data);
    if (!validation.valid) {
      throw new Error(`Invalid input: ${validation.errors?.join(", ")}`);
    }

    const systemPrompt = this.buildSystemPrompt(input.data.context, mode);
    const messages = this.buildMessages(
      systemPrompt,
      input.data.question,
      input.data.conversationHistory
    );

    let fullContent = "";

    const generator = this.stream({
      messages,
      temperature: 0.7,
      json: true,
    });

    let result;
    for await (const chunk of generator) {
      fullContent += chunk.content;
      yield chunk;
      if (chunk.done) {
        result = await generator.next();
        break;
      }
    }

    const aiResult: AICompletionResult = (result?.value as AICompletionResult) || {
      content: fullContent,
      usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
      latencyMs: 0,
      model: this.provider.model,
      provider: this.provider.name,
    };

    const response = this.parseJSON<TutorOutput>(fullContent);

    return this.createOutput(response, startTime, aiResult, input.context);
  }

  private buildSystemPrompt(
    context: TutorContext,
    mode: "explain" | "quiz" | "socratic" | "practice"
  ): string {
    let prompt = TUTOR_SYSTEM_PROMPT;

    prompt += `\n\n## Current Mode: ${mode.toUpperCase()}
`;

    const modeInstructions = {
      explain:
        "Provide clear, detailed explanations. Use examples and analogies. Break down complex concepts.",
      quiz:
        "Test the student's understanding with questions. Provide feedback on their answers. Guide them to the correct understanding.",
      socratic:
        "Use the Socratic method. Ask leading questions that help the student discover the answer themselves. Don't give direct answers.",
      practice:
        "Provide practice problems. Guide the student through solving them step by step. Give hints before revealing solutions.",
    };

    prompt += modeInstructions[mode];

    prompt += `\n\n## Study Material Context

Title: ${context.summary.title}

Summary:
${context.summary.shortSummary}

Key Concepts:
${context.knowledge.concepts
  .slice(0, 10)
  .map((c) => `- ${c.term}: ${c.definition}`)
  .join("\n")}

`;

    if (context.knowledge.formulas && context.knowledge.formulas.length > 0) {
      prompt += `Relevant Formulas:
${context.knowledge.formulas
  .slice(0, 5)
  .map((f) => `- ${f.name}: ${f.formula}`)
  .join("\n")}

`;
    }

    if (context.userHistory) {
      prompt += `## Student History
Topics studied: ${context.userHistory.topicsStudied.join(", ") || "None yet"}
Weak areas to focus on: ${context.userHistory.weakAreas.join(", ") || "None identified"}
`;
    }

    return prompt;
  }

  private buildMessages(
    systemPrompt: string,
    question: string,
    history?: Array<{ role: "user" | "tutor"; content: string }>
  ): Array<{ role: "system" | "user" | "assistant"; content: string }> {
    const messages: Array<{ role: "system" | "user" | "assistant"; content: string }> = [
      { role: "system", content: systemPrompt },
    ];

    // Add conversation history
    if (history && history.length > 0) {
      for (const msg of history.slice(-10)) {
        // Keep last 10 messages
        messages.push({
          role: msg.role === "tutor" ? "assistant" : "user",
          content: msg.content,
        });
      }
    }

    // Add current question
    messages.push({ role: "user", content: question });

    return messages;
  }

  /**
   * Initialize tutor context from content analysis results
   */
  static createContext(
    content: AnalyzedContent,
    summary: ContentSummary,
    knowledge: ExtractedKnowledge
  ): TutorContext {
    return {
      content,
      summary,
      knowledge,
    };
  }
}

export function createTutorAgent(config?: AgentConfig): TutorAgent {
  return new TutorAgent(config);
}
