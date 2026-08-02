/**
 * Flashcard Generator Agent
 * Generates flashcards from extracted knowledge
 */

import { v4 as uuidv4 } from "uuid";
import {
  BaseAgent,
  type AgentConfig,
  type AgentMetadata,
  type AgentInput,
  type AgentOutput,
  type ExtractedKnowledge,
  type ContentSummary,
  type DifficultyLevel,
  type Flashcard,
  type FlashcardDeck,
} from "../shared";

export interface FlashcardGeneratorInput {
  knowledge: ExtractedKnowledge;
  summary: ContentSummary;
  config?: {
    maxCards?: number;
    includeHints?: boolean;
    difficulty?: DifficultyLevel | "mixed";
    focusAreas?: ("concepts" | "definitions" | "formulas" | "objectives")[];
  };
}

export type FlashcardGeneratorOutput = FlashcardDeck;

const FLASHCARD_GENERATOR_SYSTEM_PROMPT = `You are an expert flashcard creator for educational content. Create effective flashcards that facilitate spaced repetition learning.

Flashcard Design Principles:
1. One concept per card (atomic learning)
2. Clear, concise questions on the front
3. Comprehensive but focused answers on the back
4. Use active recall prompts (not just definitions)
5. Vary question types: "What is...", "How does...", "Why...", "Compare..."
6. Include context when helpful

Difficulty Levels:
- **easy**: Basic recall and recognition
- **medium**: Understanding and simple application
- **hard**: Analysis, synthesis, and complex application

Output Format (JSON):
{
  "title": "Deck title",
  "description": "Deck description",
  "cards": [
    {
      "id": "uuid",
      "front": "Question or prompt",
      "back": "Answer or explanation",
      "topic": "Topic covered",
      "difficulty": "easy|medium|hard",
      "tags": ["tag1", "tag2"],
      "hints": ["Optional hint"]
    }
  ]
}`;

export class FlashcardGeneratorAgent extends BaseAgent<
  FlashcardGeneratorInput,
  FlashcardGeneratorOutput
> {
  readonly metadata: AgentMetadata = {
    name: "Flashcard Generator",
    type: "flashcard_generator",
    version: "1.0.0",
    description:
      "Generates flashcards from extracted knowledge for spaced repetition learning",
    inputSchema: {
      knowledge: "ExtractedKnowledge",
      summary: "ContentSummary",
      config: "FlashcardConfig (optional)",
    },
    outputSchema: {
      id: "string",
      title: "string",
      description: "string",
      cards: "Flashcard[]",
      metadata: "object",
    },
  };

  constructor(config?: AgentConfig) {
    super(config);
  }

  validateInput(input: FlashcardGeneratorInput): {
    valid: boolean;
    errors?: string[];
  } {
    const errors: string[] = [];

    if (!input.knowledge) {
      errors.push("Extracted knowledge is required");
    }

    if (!input.summary) {
      errors.push("Content summary is required");
    }

    if (input.config?.maxCards && input.config.maxCards < 1) {
      errors.push("Max cards must be at least 1");
    }

    return { valid: errors.length === 0, errors };
  }

  validateOutput(output: FlashcardGeneratorOutput): {
    valid: boolean;
    errors?: string[];
  } {
    const errors: string[] = [];

    if (!output.title) errors.push("Deck title is missing");
    if (!output.cards || output.cards.length === 0) {
      errors.push("No flashcards generated");
    }

    output.cards?.forEach((card, i) => {
      if (!card.front) errors.push(`Card ${i + 1} has no front text`);
      if (!card.back) errors.push(`Card ${i + 1} has no back text`);
    });

    return { valid: errors.length === 0, errors };
  }

  async execute(
    input: AgentInput<FlashcardGeneratorInput>
  ): Promise<AgentOutput<FlashcardGeneratorOutput>> {
    const startTime = new Date();
    const config = this.normalizeConfig(input.data.config);

    this.log("info", "Starting flashcard generation", {
      maxCards: config.maxCards,
      focusAreas: config.focusAreas,
    });

    // Validate input
    const validation = this.validateInput(input.data);
    if (!validation.valid) {
      throw new Error(`Invalid input: ${validation.errors?.join(", ")}`);
    }

    // Build user prompt
    const userPrompt = this.buildUserPrompt(input.data, config);

    // Call AI for flashcard generation
    const result = await this.complete({
      messages: [
        { role: "system", content: FLASHCARD_GENERATOR_SYSTEM_PROMPT },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.6,
      json: true,
    });

    // Parse response
    const deck = this.parseJSON<Omit<FlashcardGeneratorOutput, "id" | "metadata">>(
      result.content
    );

    // Add IDs and ensure required fields
    deck.cards = deck.cards.map((card) => ({
      ...card,
      id: card.id || uuidv4(),
      tags: card.tags || [],
      hints: config.includeHints ? card.hints : undefined,
    }));

    // Build final output
    const output: FlashcardGeneratorOutput = {
      id: uuidv4(),
      title: deck.title,
      description: deck.description,
      cards: deck.cards,
      metadata: {
        totalCards: deck.cards.length,
        cardsByDifficulty: this.countByDifficulty(deck.cards),
        topics: this.extractTopics(deck.cards),
        estimatedStudyTimeMinutes: Math.ceil(deck.cards.length * 0.5), // ~30 seconds per card
      },
    };

    this.log("info", "Flashcard generation complete", {
      cards: output.cards.length,
      topics: output.metadata.topics.length,
    });

    return this.createOutput(output, startTime, result, input.context);
  }

  private normalizeConfig(config?: FlashcardGeneratorInput["config"]): {
    maxCards: number;
    includeHints: boolean;
    difficulty: DifficultyLevel | "mixed";
    focusAreas: ("concepts" | "definitions" | "formulas" | "objectives")[];
  } {
    return {
      maxCards: config?.maxCards || 30,
      includeHints: config?.includeHints || false,
      difficulty: config?.difficulty || "mixed",
      focusAreas: config?.focusAreas || [
        "concepts",
        "definitions",
        "formulas",
        "objectives",
      ],
    };
  }

  private buildUserPrompt(
    input: FlashcardGeneratorInput,
    config: ReturnType<typeof this.normalizeConfig>
  ): string {
    const { knowledge, summary } = input;

    let prompt = `Generate up to ${config.maxCards} flashcards from the following educational content.

Configuration:
- Difficulty: ${config.difficulty}
- Include Hints: ${config.includeHints}
- Focus Areas: ${config.focusAreas.join(", ")}

Content Summary:
Title: ${summary.title}
${summary.shortSummary}

`;

    if (config.focusAreas.includes("concepts") && knowledge.concepts.length > 0) {
      prompt += `\nKey Concepts to cover:
${knowledge.concepts
  .slice(0, 15)
  .map((c) => `- ${c.term}: ${c.definition}`)
  .join("\n")}
`;
    }

    if (config.focusAreas.includes("definitions") && knowledge.definitions.length > 0) {
      prompt += `\nDefinitions to cover:
${knowledge.definitions
  .slice(0, 15)
  .map((d) => `- ${d.term}: ${d.definition}`)
  .join("\n")}
`;
    }

    if (config.focusAreas.includes("formulas") && knowledge.formulas.length > 0) {
      prompt += `\nFormulas to cover:
${knowledge.formulas
  .map((f) => `- ${f.name}: ${f.formula} - ${f.description}`)
  .join("\n")}
`;
    }

    if (config.focusAreas.includes("objectives") && knowledge.learningObjectives.length > 0) {
      prompt += `\nLearning Objectives:
${knowledge.learningObjectives.map((obj) => `- ${obj}`).join("\n")}
`;
    }

    prompt += `
Create flashcards that:
1. Test recall of key concepts and definitions
2. Use varied question types (what, how, why, compare)
3. Have clear, focused answers
4. Cover the most important material
${config.includeHints ? "5. Include helpful hints that guide without giving away the answer" : ""}

Provide the flashcards in the specified JSON format.`;

    return prompt;
  }

  private countByDifficulty(cards: Flashcard[]): Record<DifficultyLevel, number> {
    const counts: Record<DifficultyLevel, number> = {
      easy: 0,
      medium: 0,
      hard: 0,
    };

    for (const card of cards) {
      counts[card.difficulty] = (counts[card.difficulty] || 0) + 1;
    }

    return counts;
  }

  private extractTopics(cards: Flashcard[]): string[] {
    const topics = new Set<string>();
    for (const card of cards) {
      if (card.topic) topics.add(card.topic);
    }
    return Array.from(topics);
  }
}

export function createFlashcardGeneratorAgent(
  config?: AgentConfig
): FlashcardGeneratorAgent {
  return new FlashcardGeneratorAgent(config);
}
