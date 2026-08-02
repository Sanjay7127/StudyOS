/**
 * Knowledge Extractor Agent
 * Extracts concepts, definitions, formulas, keywords, and learning objectives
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
} from "../shared";

export interface KnowledgeExtractorInput {
  analyzedContent: AnalyzedContent;
  summary?: ContentSummary;
  extractionDepth?: "basic" | "standard" | "comprehensive";
  subjectArea?: string;
}

export type KnowledgeExtractorOutput = ExtractedKnowledge;

const KNOWLEDGE_EXTRACTOR_SYSTEM_PROMPT = `You are an expert educational knowledge extractor. Your task is to identify and extract key learning elements from educational content.

Extract the following:
1. **Concepts**: Important ideas and their definitions
2. **Definitions**: Technical terms and their meanings
3. **Formulas**: Mathematical or scientific formulas with explanations
4. **Keywords**: Important terms with frequency and importance
5. **Learning Objectives**: What a student should learn from this content
6. **Prerequisites**: What knowledge is assumed or required

Guidelines:
- Be thorough but avoid redundancy
- Rate importance as high/medium/low based on educational value
- Include related terms for concepts to help with understanding
- For formulas, explain all variables
- Learning objectives should be actionable (e.g., "Understand...", "Apply...", "Analyze...")

Output Format (JSON):
{
  "concepts": [
    {
      "term": "Concept name",
      "definition": "Clear definition",
      "importance": "high|medium|low",
      "relatedTerms": ["related1", "related2"]
    }
  ],
  "definitions": [
    {
      "term": "Technical term",
      "definition": "Precise definition",
      "context": "Where/how it's used (optional)"
    }
  ],
  "formulas": [
    {
      "name": "Formula name",
      "formula": "Mathematical notation",
      "description": "What it calculates",
      "variables": [
        {"symbol": "x", "meaning": "Description of x"}
      ]
    }
  ],
  "keywords": [
    {
      "term": "Keyword",
      "frequency": 5,
      "importance": "high|medium|low"
    }
  ],
  "learningObjectives": [
    "Learning objective 1",
    "Learning objective 2"
  ],
  "prerequisites": [
    "Required knowledge 1",
    "Required knowledge 2"
  ]
}`;

export class KnowledgeExtractorAgent extends BaseAgent<
  KnowledgeExtractorInput,
  KnowledgeExtractorOutput
> {
  readonly metadata: AgentMetadata = {
    name: "Knowledge Extractor",
    type: "knowledge_extractor",
    version: "1.0.0",
    description:
      "Extracts concepts, definitions, formulas, keywords, and learning objectives from content",
    inputSchema: {
      analyzedContent: "AnalyzedContent",
      summary: "ContentSummary (optional)",
      extractionDepth: "basic | standard | comprehensive (optional)",
      subjectArea: "string (optional)",
    },
    outputSchema: {
      concepts: "Concept[]",
      definitions: "Definition[]",
      formulas: "Formula[]",
      keywords: "Keyword[]",
      learningObjectives: "string[]",
      prerequisites: "string[]",
    },
  };

  constructor(config?: AgentConfig) {
    super(config);
  }

  validateInput(input: KnowledgeExtractorInput): {
    valid: boolean;
    errors?: string[];
  } {
    const errors: string[] = [];

    if (!input.analyzedContent) {
      errors.push("Analyzed content is required");
    }

    if (!input.analyzedContent?.cleanedContent) {
      errors.push("Cleaned content is required");
    }

    if (
      input.extractionDepth &&
      !["basic", "standard", "comprehensive"].includes(input.extractionDepth)
    ) {
      errors.push("Invalid extraction depth");
    }

    return { valid: errors.length === 0, errors };
  }

  validateOutput(output: KnowledgeExtractorOutput): {
    valid: boolean;
    errors?: string[];
  } {
    const errors: string[] = [];

    if (!output.concepts) errors.push("Concepts array is missing");
    if (!output.definitions) errors.push("Definitions array is missing");
    if (!output.keywords) errors.push("Keywords array is missing");
    if (!output.learningObjectives) {
      errors.push("Learning objectives array is missing");
    }

    return { valid: errors.length === 0, errors };
  }

  async execute(
    input: AgentInput<KnowledgeExtractorInput>
  ): Promise<AgentOutput<KnowledgeExtractorOutput>> {
    const startTime = new Date();
    this.log("info", "Starting knowledge extraction", {
      contentLength: input.data.analyzedContent.cleanedContent.length,
      depth: input.data.extractionDepth || "standard",
    });

    // Validate input
    const validation = this.validateInput(input.data);
    if (!validation.valid) {
      throw new Error(`Invalid input: ${validation.errors?.join(", ")}`);
    }

    const depth = input.data.extractionDepth || "standard";
    const content = input.data.analyzedContent.cleanedContent;

    // Build user prompt
    const userPrompt = this.buildUserPrompt(
      content,
      depth,
      input.data.summary,
      input.data.subjectArea
    );

    // Call AI for extraction
    const result = await this.complete({
      messages: [
        { role: "system", content: KNOWLEDGE_EXTRACTOR_SYSTEM_PROMPT },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.2, // Low temperature for accurate extraction
      json: true,
    });

    // Parse response
    const knowledge = this.parseJSON<KnowledgeExtractorOutput>(result.content);

    // Ensure all arrays exist
    knowledge.concepts = knowledge.concepts || [];
    knowledge.definitions = knowledge.definitions || [];
    knowledge.formulas = knowledge.formulas || [];
    knowledge.keywords = knowledge.keywords || [];
    knowledge.learningObjectives = knowledge.learningObjectives || [];
    knowledge.prerequisites = knowledge.prerequisites || [];

    // Post-process: merge duplicate keywords
    knowledge.keywords = this.mergeKeywords(knowledge.keywords);

    // Post-process: sort by importance
    knowledge.concepts.sort((a, b) =>
      this.compareImportance(a.importance, b.importance)
    );
    knowledge.keywords.sort((a, b) =>
      this.compareImportance(a.importance, b.importance)
    );

    this.log("info", "Knowledge extraction complete", {
      concepts: knowledge.concepts.length,
      definitions: knowledge.definitions.length,
      formulas: knowledge.formulas.length,
      keywords: knowledge.keywords.length,
      objectives: knowledge.learningObjectives.length,
    });

    return this.createOutput(knowledge, startTime, result, input.context);
  }

  private buildUserPrompt(
    content: string,
    depth: "basic" | "standard" | "comprehensive",
    summary?: ContentSummary,
    subjectArea?: string
  ): string {
    const depthInstructions = {
      basic:
        "Extract only the most essential concepts (3-5) and keywords (5-10). Focus on high-importance items only.",
      standard:
        "Extract a balanced set of concepts (5-10), definitions, keywords (10-20), and all formulas. Include medium and high importance items.",
      comprehensive:
        "Extract all concepts, definitions, formulas, and keywords thoroughly. Include items of all importance levels. Be exhaustive.",
    };

    let prompt = `Extract knowledge from the following educational content.

${depthInstructions[depth]}

`;

    if (subjectArea) {
      prompt += `Subject Area: ${subjectArea}\n\n`;
    }

    if (summary) {
      prompt += `Content Summary (for context):
Title: ${summary.title}
${summary.shortSummary}

`;
    }

    prompt += `Content to analyze:
---
${content}
---

Extract all relevant knowledge elements in the specified JSON format.`;

    return prompt;
  }

  private mergeKeywords(
    keywords: KnowledgeExtractorOutput["keywords"]
  ): KnowledgeExtractorOutput["keywords"] {
    const merged = new Map<
      string,
      { term: string; frequency: number; importance: "high" | "medium" | "low" }
    >();

    for (const kw of keywords) {
      const key = kw.term.toLowerCase();
      if (merged.has(key)) {
        const existing = merged.get(key)!;
        existing.frequency += kw.frequency;
        // Upgrade importance if needed
        if (this.compareImportance(kw.importance, existing.importance) < 0) {
          existing.importance = kw.importance;
        }
      } else {
        merged.set(key, { ...kw });
      }
    }

    return Array.from(merged.values());
  }

  private compareImportance(
    a: "high" | "medium" | "low",
    b: "high" | "medium" | "low"
  ): number {
    const order = { high: 0, medium: 1, low: 2 };
    return order[a] - order[b];
  }
}

export function createKnowledgeExtractorAgent(
  config?: AgentConfig
): KnowledgeExtractorAgent {
  return new KnowledgeExtractorAgent(config);
}
