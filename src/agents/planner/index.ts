/**
 * Planner Agent
 * Creates personalized study plans and revision schedules
 */

import { v4 as uuidv4 } from "uuid";
import {
  BaseAgent,
  type AgentConfig,
  type AgentMetadata,
  type AgentInput,
  type AgentOutput,
  type ContentSummary,
  type ExtractedKnowledge,
  type StudyPlan,
  type StudyPlanItem,
} from "../shared";

export interface PlannerInput {
  summary: ContentSummary;
  knowledge: ExtractedKnowledge;
  userPreferences?: {
    availableTimeMinutes?: number;
    studyDays?: number;
    preferredStyle?: "intensive" | "balanced" | "relaxed";
    weakAreas?: string[];
    deadline?: string;
  };
  previousPerformance?: {
    averageScore: number;
    weakTopics: string[];
    strongTopics: string[];
  };
}

export type PlannerOutput = StudyPlan;

const PLANNER_SYSTEM_PROMPT = `You are an expert learning strategist. Create personalized study plans based on spaced repetition and cognitive science principles.

Study Plan Principles:
1. Start with foundational concepts before advanced ones
2. Use spaced repetition for long-term retention
3. Mix different types of learning activities
4. Build in review sessions at optimal intervals
5. Adapt to the student's available time and preferences
6. Prioritize weak areas while maintaining strengths

Activity Types:
- **read**: Initial learning of new material
- **review**: Revisiting previously learned material
- **practice**: Active problem-solving or application
- **quiz**: Testing knowledge with questions

Revision Schedule (based on spaced repetition):
- Day 1: Initial learning
- Day 2: First review
- Day 4: Second review
- Day 7: Third review
- Day 14: Fourth review
- Day 30: Long-term review

Output Format (JSON):
{
  "title": "Study Plan Title",
  "totalTimeMinutes": 180,
  "items": [
    {
      "topic": "Topic name",
      "estimatedTimeMinutes": 20,
      "priority": "high|medium|low",
      "type": "read|review|practice|quiz",
      "description": "What to do"
    }
  ],
  "revisionSchedule": [
    {
      "day": 1,
      "topics": ["topic1", "topic2"],
      "activities": ["Read and take notes", "Complete practice problems"]
    }
  ],
  "recommendations": [
    "Study tip 1",
    "Study tip 2"
  ]
}`;

export class PlannerAgent extends BaseAgent<PlannerInput, PlannerOutput> {
  readonly metadata: AgentMetadata = {
    name: "Planner",
    type: "planner",
    version: "1.0.0",
    description:
      "Creates personalized study plans and revision schedules based on learning science",
    inputSchema: {
      summary: "ContentSummary",
      knowledge: "ExtractedKnowledge",
      userPreferences: "UserPreferences (optional)",
      previousPerformance: "PerformanceData (optional)",
    },
    outputSchema: {
      id: "string",
      title: "string",
      totalTimeMinutes: "number",
      items: "StudyPlanItem[]",
      revisionSchedule: "RevisionDay[]",
      recommendations: "string[]",
    },
  };

  constructor(config?: AgentConfig) {
    super(config);
  }

  validateInput(input: PlannerInput): { valid: boolean; errors?: string[] } {
    const errors: string[] = [];

    if (!input.summary) {
      errors.push("Content summary is required");
    }

    if (!input.knowledge) {
      errors.push("Extracted knowledge is required");
    }

    if (
      input.userPreferences?.availableTimeMinutes &&
      input.userPreferences.availableTimeMinutes < 15
    ) {
      errors.push("Available time must be at least 15 minutes");
    }

    return { valid: errors.length === 0, errors };
  }

  validateOutput(output: PlannerOutput): {
    valid: boolean;
    errors?: string[];
  } {
    const errors: string[] = [];

    if (!output.title) errors.push("Plan title is required");
    if (!output.items || output.items.length === 0) {
      errors.push("Study items are required");
    }
    if (!output.revisionSchedule || output.revisionSchedule.length === 0) {
      errors.push("Revision schedule is required");
    }

    return { valid: errors.length === 0, errors };
  }

  async execute(
    input: AgentInput<PlannerInput>
  ): Promise<AgentOutput<PlannerOutput>> {
    const startTime = new Date();
    const prefs = this.normalizePreferences(input.data.userPreferences);

    this.log("info", "Starting study plan creation", {
      availableTime: prefs.availableTimeMinutes,
      studyDays: prefs.studyDays,
      style: prefs.preferredStyle,
    });

    // Validate input
    const validation = this.validateInput(input.data);
    if (!validation.valid) {
      throw new Error(`Invalid input: ${validation.errors?.join(", ")}`);
    }

    // Build user prompt
    const userPrompt = this.buildUserPrompt(input.data, prefs);

    // Call AI for plan generation
    const result = await this.complete({
      messages: [
        { role: "system", content: PLANNER_SYSTEM_PROMPT },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.5,
      json: true,
    });

    // Parse response
    const plan = this.parseJSON<Omit<PlannerOutput, "id">>(result.content);

    // Build final output
    const output: PlannerOutput = {
      id: uuidv4(),
      title: plan.title,
      totalTimeMinutes: plan.totalTimeMinutes || this.calculateTotalTime(plan.items),
      items: plan.items,
      revisionSchedule: plan.revisionSchedule,
      recommendations: plan.recommendations || [],
    };

    this.log("info", "Study plan created", {
      items: output.items.length,
      totalTime: output.totalTimeMinutes,
      revisionDays: output.revisionSchedule.length,
    });

    return this.createOutput(output, startTime, result, input.context);
  }

  private normalizePreferences(
    prefs?: PlannerInput["userPreferences"]
  ): Required<NonNullable<PlannerInput["userPreferences"]>> {
    return {
      availableTimeMinutes: prefs?.availableTimeMinutes || 60,
      studyDays: prefs?.studyDays || 7,
      preferredStyle: prefs?.preferredStyle || "balanced",
      weakAreas: prefs?.weakAreas || [],
      deadline: prefs?.deadline || "",
    };
  }

  private buildUserPrompt(
    input: PlannerInput,
    prefs: ReturnType<typeof this.normalizePreferences>
  ): string {
    const { summary, knowledge, previousPerformance } = input;

    let prompt = `Create a personalized study plan for the following content.

## Student Preferences
- Available time per session: ${prefs.availableTimeMinutes} minutes
- Study days planned: ${prefs.studyDays} days
- Learning style: ${prefs.preferredStyle}
${prefs.deadline ? `- Deadline: ${prefs.deadline}` : ""}
${prefs.weakAreas.length > 0 ? `- Focus areas: ${prefs.weakAreas.join(", ")}` : ""}

`;

    if (previousPerformance) {
      prompt += `## Previous Performance
- Average score: ${previousPerformance.averageScore}%
- Strong topics: ${previousPerformance.strongTopics.join(", ") || "None identified"}
- Weak topics: ${previousPerformance.weakTopics.join(", ") || "None identified"}

`;
    }

    prompt += `## Content Overview
Title: ${summary.title}
${summary.shortSummary}

## Key Topics to Cover

Concepts (by importance):
${knowledge.concepts
  .map((c) => `- [${c.importance}] ${c.term}`)
  .join("\n")}

Learning Objectives:
${knowledge.learningObjectives.map((obj) => `- ${obj}`).join("\n")}

Prerequisites:
${knowledge.prerequisites.length > 0 ? knowledge.prerequisites.map((p) => `- ${p}`).join("\n") : "- None specified"}

`;

    prompt += `
Create a comprehensive study plan that:
1. Covers all important concepts
2. Builds from prerequisites to advanced topics
3. Includes varied learning activities
4. Has a realistic revision schedule
5. Fits within the available time constraints
6. Prioritizes weak areas if any are specified

Provide the plan in the specified JSON format.`;

    return prompt;
  }

  private calculateTotalTime(items: StudyPlanItem[]): number {
    return items.reduce((total, item) => total + item.estimatedTimeMinutes, 0);
  }

  /**
   * Generate a quick study plan without AI (for simple cases)
   */
  generateQuickPlan(
    knowledge: ExtractedKnowledge,
    availableMinutes: number
  ): StudyPlanItem[] {
    const items: StudyPlanItem[] = [];
    let remainingTime = availableMinutes;

    // High priority concepts first
    for (const concept of knowledge.concepts) {
      if (concept.importance === "high" && remainingTime > 10) {
        items.push({
          topic: concept.term,
          estimatedTimeMinutes: 10,
          priority: "high",
          type: "read",
          description: `Learn and understand: ${concept.definition}`,
        });
        remainingTime -= 10;
      }
    }

    // Medium priority concepts
    for (const concept of knowledge.concepts) {
      if (concept.importance === "medium" && remainingTime > 8) {
        items.push({
          topic: concept.term,
          estimatedTimeMinutes: 8,
          priority: "medium",
          type: "read",
          description: `Study: ${concept.definition}`,
        });
        remainingTime -= 8;
      }
    }

    // Add practice time
    if (remainingTime > 15) {
      items.push({
        topic: "Practice",
        estimatedTimeMinutes: 15,
        priority: "high",
        type: "practice",
        description: "Apply learned concepts through practice problems",
      });
      remainingTime -= 15;
    }

    // Add quiz time
    if (remainingTime > 10) {
      items.push({
        topic: "Self-Assessment",
        estimatedTimeMinutes: 10,
        priority: "medium",
        type: "quiz",
        description: "Test your understanding with a quick quiz",
      });
    }

    return items;
  }
}

export function createPlannerAgent(config?: AgentConfig): PlannerAgent {
  return new PlannerAgent(config);
}
