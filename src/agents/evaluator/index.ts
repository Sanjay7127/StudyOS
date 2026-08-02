/**
 * Evaluator Agent
 * Evaluates quiz answers and provides detailed feedback
 */

import {
  BaseAgent,
  type AgentConfig,
  type AgentMetadata,
  type AgentInput,
  type AgentOutput,
  type QuizQuestion,
  type DifficultyLevel,
} from "../shared";

export interface AnswerEvaluation {
  questionId: string;
  userAnswer: string;
  isCorrect: boolean;
  score: number; // 0-100 for partial credit
  feedback: string;
  conceptsToReview: string[];
  hints?: string[];
}

export interface QuizEvaluation {
  totalScore: number;
  correctCount: number;
  totalQuestions: number;
  grade: "A" | "B" | "C" | "D" | "F";
  evaluations: AnswerEvaluation[];
  strengths: string[];
  weaknesses: string[];
  recommendedTopics: string[];
  overallFeedback: string;
}

export interface EvaluatorInput {
  questions: QuizQuestion[];
  answers: Array<{
    questionId: string;
    answer: string;
  }>;
  strictMode?: boolean;
}

export type EvaluatorOutput = QuizEvaluation;

const EVALUATOR_SYSTEM_PROMPT = `You are an expert educational evaluator. Your role is to assess student answers fairly and provide constructive feedback.

Evaluation Guidelines:
1. Be fair but accurate in assessing correctness
2. Award partial credit where appropriate
3. Provide constructive, encouraging feedback
4. Identify concepts that need review
5. Recognize good attempts even if not fully correct
6. Consider common misconceptions

Scoring:
- Exact correct answer: 100
- Partially correct: 50-90 (based on understanding shown)
- Wrong but shows some understanding: 20-40
- Completely wrong: 0-10

For short answer and coding questions:
- Focus on whether the core concept is understood
- Don't penalize minor syntax errors too heavily
- Give credit for correct reasoning

Output Format (JSON):
{
  "evaluations": [
    {
      "questionId": "id",
      "userAnswer": "what they answered",
      "isCorrect": true/false,
      "score": 0-100,
      "feedback": "Constructive feedback",
      "conceptsToReview": ["concept1"],
      "hints": ["Optional hint for improvement"]
    }
  ],
  "totalScore": 85,
  "correctCount": 8,
  "totalQuestions": 10,
  "grade": "A|B|C|D|F",
  "strengths": ["Areas where student excelled"],
  "weaknesses": ["Areas needing improvement"],
  "recommendedTopics": ["Topics to study more"],
  "overallFeedback": "Overall assessment and encouragement"
}`;

export class EvaluatorAgent extends BaseAgent<EvaluatorInput, EvaluatorOutput> {
  readonly metadata: AgentMetadata = {
    name: "Evaluator",
    type: "evaluator",
    version: "1.0.0",
    description: "Evaluates quiz answers and provides detailed feedback",
    inputSchema: {
      questions: "QuizQuestion[]",
      answers: "UserAnswer[]",
      strictMode: "boolean (optional)",
    },
    outputSchema: {
      totalScore: "number",
      correctCount: "number",
      totalQuestions: "number",
      grade: "A|B|C|D|F",
      evaluations: "AnswerEvaluation[]",
      strengths: "string[]",
      weaknesses: "string[]",
      recommendedTopics: "string[]",
      overallFeedback: "string",
    },
  };

  constructor(config?: AgentConfig) {
    super(config);
  }

  validateInput(input: EvaluatorInput): { valid: boolean; errors?: string[] } {
    const errors: string[] = [];

    if (!input.questions || input.questions.length === 0) {
      errors.push("Questions are required");
    }

    if (!input.answers || input.answers.length === 0) {
      errors.push("Answers are required");
    }

    // Check that all answers have corresponding questions
    const questionIds = new Set(input.questions.map((q) => q.id));
    for (const answer of input.answers || []) {
      if (!questionIds.has(answer.questionId)) {
        errors.push(`No question found for answer with id: ${answer.questionId}`);
      }
    }

    return { valid: errors.length === 0, errors };
  }

  validateOutput(output: EvaluatorOutput): {
    valid: boolean;
    errors?: string[];
  } {
    const errors: string[] = [];

    if (typeof output.totalScore !== "number") {
      errors.push("Total score is required");
    }

    if (!output.evaluations || output.evaluations.length === 0) {
      errors.push("Evaluations are required");
    }

    if (!output.overallFeedback) {
      errors.push("Overall feedback is required");
    }

    return { valid: errors.length === 0, errors };
  }

  async execute(
    input: AgentInput<EvaluatorInput>
  ): Promise<AgentOutput<EvaluatorOutput>> {
    const startTime = new Date();
    const strictMode = input.data.strictMode ?? false;

    this.log("info", "Starting quiz evaluation", {
      questions: input.data.questions.length,
      answers: input.data.answers.length,
      strictMode,
    });

    // Validate input
    const validation = this.validateInput(input.data);
    if (!validation.valid) {
      throw new Error(`Invalid input: ${validation.errors?.join(", ")}`);
    }

    // Build evaluation prompt
    const userPrompt = this.buildUserPrompt(input.data, strictMode);

    // Call AI for evaluation
    const result = await this.complete({
      messages: [
        { role: "system", content: EVALUATOR_SYSTEM_PROMPT },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.3, // Lower temperature for consistent evaluation
      json: true,
    });

    // Parse response
    const evaluation = this.parseJSON<EvaluatorOutput>(result.content);

    // Ensure arrays exist
    evaluation.evaluations = evaluation.evaluations || [];
    evaluation.strengths = evaluation.strengths || [];
    evaluation.weaknesses = evaluation.weaknesses || [];
    evaluation.recommendedTopics = evaluation.recommendedTopics || [];

    // Calculate grade if not provided
    if (!evaluation.grade) {
      evaluation.grade = this.calculateGrade(evaluation.totalScore);
    }

    this.log("info", "Evaluation complete", {
      score: evaluation.totalScore,
      grade: evaluation.grade,
      correct: evaluation.correctCount,
    });

    return this.createOutput(evaluation, startTime, result, input.context);
  }

  private buildUserPrompt(
    input: EvaluatorInput,
    strictMode: boolean
  ): string {
    let prompt = `Evaluate the following quiz answers.

Evaluation Mode: ${strictMode ? "STRICT (exact answers required)" : "STANDARD (partial credit allowed)"}

`;

    prompt += `## Questions and Answers\n\n`;

    for (const question of input.questions) {
      const answer = input.answers.find((a) => a.questionId === question.id);
      const userAnswer = answer?.answer || "(No answer provided)";

      prompt += `### Question ${question.id}
Type: ${question.type}
Difficulty: ${question.difficulty}
Topic: ${question.topic}

Question: ${question.question}
`;

      if (question.options) {
        prompt += `Options:\n${question.options.join("\n")}\n`;
      }

      prompt += `
Correct Answer: ${question.correctAnswer}
Student's Answer: ${userAnswer}
${question.explanation ? `Explanation: ${question.explanation}` : ""}

---

`;
    }

    prompt += `
Evaluate each answer and provide:
1. Individual feedback for each question
2. Overall score and grade
3. Strengths and weaknesses
4. Topics to review

Respond in the specified JSON format.`;

    return prompt;
  }

  private calculateGrade(score: number): "A" | "B" | "C" | "D" | "F" {
    if (score >= 90) return "A";
    if (score >= 80) return "B";
    if (score >= 70) return "C";
    if (score >= 60) return "D";
    return "F";
  }

  /**
   * Quick evaluation for simple question types (without AI)
   */
  evaluateSimple(
    question: QuizQuestion,
    userAnswer: string
  ): { isCorrect: boolean; score: number } {
    const normalizedUser = userAnswer.trim().toLowerCase();
    const normalizedCorrect = question.correctAnswer.trim().toLowerCase();

    switch (question.type) {
      case "true_false":
        return {
          isCorrect: normalizedUser === normalizedCorrect,
          score: normalizedUser === normalizedCorrect ? 100 : 0,
        };

      case "mcq":
        // Extract letter from answer (e.g., "A" from "A) Something")
        const userLetter = normalizedUser.charAt(0);
        const correctLetter = normalizedCorrect.charAt(0);
        const isCorrect = userLetter === correctLetter;
        return {
          isCorrect,
          score: isCorrect ? 100 : 0,
        };

      case "fill_blank":
        // Simple string comparison with some tolerance
        const isMatch =
          normalizedUser === normalizedCorrect ||
          normalizedCorrect.includes(normalizedUser) ||
          normalizedUser.includes(normalizedCorrect);
        return {
          isCorrect: isMatch,
          score: isMatch ? 100 : 0,
        };

      default:
        // For short_answer and coding, need AI evaluation
        return { isCorrect: false, score: 0 };
    }
  }
}

export function createEvaluatorAgent(config?: AgentConfig): EvaluatorAgent {
  return new EvaluatorAgent(config);
}
