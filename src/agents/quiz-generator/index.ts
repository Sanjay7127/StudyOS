/**
 * Quiz Generator Agent
 * Generates various types of quiz questions from extracted knowledge
 */

import { v4 as uuidv4 } from "uuid";
import {
  BaseAgent,
  type AgentConfig,
  type AgentMetadata,
  type AgentInput,
  type AgentOutput,
  type AnalyzedContent,
  type ContentSummary,
  type ExtractedKnowledge,
  type QuestionType,
  type DifficultyLevel,
  type QuizQuestion,
  type GeneratedQuiz,
} from "../shared";

export interface QuizGeneratorInput {
  analyzedContent: AnalyzedContent;
  summary: ContentSummary;
  knowledge: ExtractedKnowledge;
  config: {
    totalQuestions?: number;
    difficulty?: DifficultyLevel | "mixed";
    questionTypes?: QuestionType[];
    includeExplanations?: boolean;
    includeHints?: boolean;
    focusTopics?: string[];
  };
}

export type QuizGeneratorOutput = GeneratedQuiz;

const QUIZ_GENERATOR_SYSTEM_PROMPT = `You are an expert educational quiz creator. Create engaging, educational quiz questions that test understanding at various cognitive levels.

Question Types:
1. **mcq**: Multiple choice with 4 options (A, B, C, D)
2. **true_false**: True/False questions
3. **fill_blank**: Fill in the blank (use ___ for blank)
4. **short_answer**: Short answer questions (1-2 sentences)
5. **coding**: Code completion or bug fixing (for technical content)

Difficulty Levels:
- **easy**: Tests basic recall and recognition
- **medium**: Tests understanding and application
- **hard**: Tests analysis, synthesis, and evaluation

Guidelines:
1. Questions should be clear and unambiguous
2. Distractors (wrong answers) should be plausible
3. Explanations should teach, not just state the answer
4. Hints should guide without giving away the answer
5. Cover different topics from the content
6. For coding questions, include the language

Output Format (JSON):
{
  "title": "Quiz title",
  "description": "Brief quiz description",
  "difficulty": "easy|medium|hard|mixed",
  "estimatedTimeMinutes": 15,
  "questions": [
    {
      "id": "uuid",
      "type": "mcq|true_false|fill_blank|short_answer|coding",
      "question": "Question text",
      "options": ["A) ...", "B) ...", "C) ...", "D) ..."],
      "correctAnswer": "The correct answer",
      "explanation": "Why this is correct",
      "difficulty": "easy|medium|hard",
      "topic": "Topic covered",
      "hints": ["Hint 1"],
      "codeLanguage": "python"
    }
  ]
}`;

export class QuizGeneratorAgent extends BaseAgent<
  QuizGeneratorInput,
  QuizGeneratorOutput
> {
  readonly metadata: AgentMetadata = {
    name: "Quiz Generator",
    type: "quiz_generator",
    version: "1.0.0",
    description:
      "Generates various types of quiz questions from extracted knowledge",
    inputSchema: {
      analyzedContent: "AnalyzedContent",
      summary: "ContentSummary",
      knowledge: "ExtractedKnowledge",
      config: "QuizConfig",
    },
    outputSchema: {
      id: "string",
      title: "string",
      description: "string",
      difficulty: "DifficultyLevel",
      estimatedTimeMinutes: "number",
      questions: "QuizQuestion[]",
      metadata: "object",
    },
  };

  constructor(config?: AgentConfig) {
    super(config);
  }

  validateInput(input: QuizGeneratorInput): {
    valid: boolean;
    errors?: string[];
  } {
    const errors: string[] = [];

    if (!input.analyzedContent) {
      errors.push("Analyzed content is required");
    }

    if (!input.summary) {
      errors.push("Content summary is required");
    }

    if (!input.knowledge) {
      errors.push("Extracted knowledge is required");
    }

    if (input.config.totalQuestions && input.config.totalQuestions < 1) {
      errors.push("Total questions must be at least 1");
    }

    if (input.config.totalQuestions && input.config.totalQuestions > 50) {
      errors.push("Total questions cannot exceed 50");
    }

    return { valid: errors.length === 0, errors };
  }

  validateOutput(output: QuizGeneratorOutput): {
    valid: boolean;
    errors?: string[];
  } {
    const errors: string[] = [];

    if (!output.title) errors.push("Quiz title is missing");
    if (!output.questions || output.questions.length === 0) {
      errors.push("No questions generated");
    }

    // Validate each question
    output.questions?.forEach((q, i) => {
      if (!q.question) errors.push(`Question ${i + 1} has no question text`);
      if (!q.correctAnswer)
        errors.push(`Question ${i + 1} has no correct answer`);
      if (q.type === "mcq" && (!q.options || q.options.length < 2)) {
        errors.push(`MCQ question ${i + 1} needs at least 2 options`);
      }
    });

    return { valid: errors.length === 0, errors };
  }

  async execute(
    input: AgentInput<QuizGeneratorInput>
  ): Promise<AgentOutput<QuizGeneratorOutput>> {
    const startTime = new Date();
    const config = this.normalizeConfig(input.data.config);

    this.log("info", "Starting quiz generation", {
      totalQuestions: config.totalQuestions,
      difficulty: config.difficulty,
      questionTypes: config.questionTypes,
    });

    // Validate input
    const validation = this.validateInput(input.data);
    if (!validation.valid) {
      throw new Error(`Invalid input: ${validation.errors?.join(", ")}`);
    }

    // Build user prompt
    const userPrompt = this.buildUserPrompt(input.data, config);

    // Call AI for quiz generation
    const result = await this.complete({
      messages: [
        { role: "system", content: QUIZ_GENERATOR_SYSTEM_PROMPT },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.7, // Higher temperature for creativity
      maxTokens: 8000, // More tokens for longer quizzes
      json: true,
    });

    // Parse response
    const quiz = this.parseJSON<Omit<QuizGeneratorOutput, "id" | "metadata">>(
      result.content
    );

    // Add IDs to questions if missing
    quiz.questions = quiz.questions.map((q) => ({
      ...q,
      id: q.id || uuidv4(),
    }));

    // Build final output
    const output: QuizGeneratorOutput = {
      id: uuidv4(),
      title: quiz.title,
      description: quiz.description,
      difficulty: config.difficulty === "mixed" ? "medium" : config.difficulty,
      estimatedTimeMinutes: quiz.estimatedTimeMinutes || this.estimateTime(quiz.questions),
      questions: quiz.questions,
      metadata: {
        totalQuestions: quiz.questions.length,
        questionsByType: this.countByType(quiz.questions),
        questionsByDifficulty: this.countByDifficulty(quiz.questions),
        topics: this.extractTopics(quiz.questions),
      },
    };

    // Validate output
    const outputValidation = this.validateOutput(output);
    if (!outputValidation.valid) {
      this.log("warn", "Output validation issues", {
        errors: outputValidation.errors,
      });
    }

    this.log("info", "Quiz generation complete", {
      questions: output.questions.length,
      topics: output.metadata.topics.length,
    });

    return this.createOutput(output, startTime, result, input.context);
  }

  private normalizeConfig(config: QuizGeneratorInput["config"]): {
    totalQuestions: number;
    difficulty: DifficultyLevel | "mixed";
    questionTypes: QuestionType[];
    includeExplanations: boolean;
    includeHints: boolean;
    focusTopics: string[];
  } {
    return {
      totalQuestions: config.totalQuestions || 10,
      difficulty: config.difficulty || "mixed",
      questionTypes: config.questionTypes || [
        "mcq",
        "true_false",
        "short_answer",
      ],
      includeExplanations: config.includeExplanations !== false,
      includeHints: config.includeHints || false,
      focusTopics: config.focusTopics || [],
    };
  }

  private buildUserPrompt(
    input: QuizGeneratorInput,
    config: ReturnType<typeof this.normalizeConfig>
  ): string {
    const { summary, knowledge } = input;

    let prompt = `Generate a quiz with ${config.totalQuestions} questions.

Quiz Configuration:
- Difficulty: ${config.difficulty}
- Question Types: ${config.questionTypes.join(", ")}
- Include Explanations: ${config.includeExplanations}
- Include Hints: ${config.includeHints}

`;

    if (config.focusTopics.length > 0) {
      prompt += `Focus on these topics: ${config.focusTopics.join(", ")}\n\n`;
    }

    prompt += `Content Summary:
Title: ${summary.title}
${summary.detailedSummary}

Key Concepts:
${knowledge.concepts
  .slice(0, 10)
  .map((c) => `- ${c.term}: ${c.definition}`)
  .join("\n")}

Key Definitions:
${knowledge.definitions
  .slice(0, 10)
  .map((d) => `- ${d.term}: ${d.definition}`)
  .join("\n")}

`;

    if (knowledge.formulas && knowledge.formulas.length > 0) {
      prompt += `Formulas:
${knowledge.formulas.map((f) => `- ${f.name}: ${f.formula}`).join("\n")}

`;
    }

    prompt += `Learning Objectives:
${knowledge.learningObjectives.map((obj) => `- ${obj}`).join("\n")}

Generate ${config.totalQuestions} questions that:
1. Test understanding of the key concepts
2. Cover different topics from the content
3. Have a mix of difficulty levels (if difficulty is "mixed")
4. Are educational and help reinforce learning

Provide the quiz in the specified JSON format.`;

    return prompt;
  }

  private estimateTime(questions: QuizQuestion[]): number {
    let totalMinutes = 0;
    for (const q of questions) {
      switch (q.type) {
        case "mcq":
        case "true_false":
          totalMinutes += 1;
          break;
        case "fill_blank":
          totalMinutes += 1.5;
          break;
        case "short_answer":
          totalMinutes += 2;
          break;
        case "coding":
          totalMinutes += 5;
          break;
      }
    }
    return Math.ceil(totalMinutes);
  }

  private countByType(questions: QuizQuestion[]): Record<QuestionType, number> {
    const counts: Record<QuestionType, number> = {
      mcq: 0,
      true_false: 0,
      fill_blank: 0,
      short_answer: 0,
      coding: 0,
    };

    for (const q of questions) {
      counts[q.type] = (counts[q.type] || 0) + 1;
    }

    return counts;
  }

  private countByDifficulty(
    questions: QuizQuestion[]
  ): Record<DifficultyLevel, number> {
    const counts: Record<DifficultyLevel, number> = {
      easy: 0,
      medium: 0,
      hard: 0,
    };

    for (const q of questions) {
      counts[q.difficulty] = (counts[q.difficulty] || 0) + 1;
    }

    return counts;
  }

  private extractTopics(questions: QuizQuestion[]): string[] {
    const topics = new Set<string>();
    for (const q of questions) {
      if (q.topic) topics.add(q.topic);
    }
    return Array.from(topics);
  }
}

export function createQuizGeneratorAgent(
  config?: AgentConfig
): QuizGeneratorAgent {
  return new QuizGeneratorAgent(config);
}
