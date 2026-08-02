# StudyOS Agentic AI Architecture

## Overview

StudyOS uses a multi-agent architecture to transform uploaded study materials into comprehensive learning resources. Each agent is independently reusable, supports multiple AI providers, and can be orchestrated together for complex workflows.

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────┐
│                              ORCHESTRATOR                                │
│  Coordinates workflow, manages state, handles errors, tracks progress   │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
        ┌───────────────────────────┼───────────────────────────┐
        │                           │                           │
        ▼                           ▼                           ▼
┌───────────────┐          ┌───────────────┐          ┌───────────────┐
│    CONTENT    │          │  SUMMARIZER   │          │   KNOWLEDGE   │
│   ANALYZER    │─────────▶│               │─────────▶│   EXTRACTOR   │
│               │          │               │          │               │
│ • Detect type │          │ • Structure   │          │ • Concepts    │
│ • Clean text  │          │ • Sections    │          │ • Definitions │
│ • Chunk       │          │ • Takeaways   │          │ • Formulas    │
└───────────────┘          └───────────────┘          └───────────────┘
                                                               │
        ┌──────────────────────────────────────────────────────┤
        │                           │                           │
        ▼                           ▼                           ▼
┌───────────────┐          ┌───────────────┐          ┌───────────────┐
│     QUIZ      │          │  FLASHCARD    │          │    PLANNER    │
│   GENERATOR   │          │   GENERATOR   │          │               │
│               │          │               │          │ • Study plan  │
│ • MCQ         │          │ • Front/Back  │          │ • Revision    │
│ • True/False  │          │ • Topics      │          │ • Schedule    │
│ • Short ans   │          │ • Difficulty  │          │               │
│ • Coding      │          │               │          │               │
└───────────────┘          └───────────────┘          └───────────────┘
        │
        ▼
┌───────────────┐          ┌───────────────┐
│   EVALUATOR   │          │     TUTOR     │◀─── On-demand
│               │          │               │
│ • Score quiz  │          │ • Q&A         │
│ • Feedback    │          │ • Explain     │
│ • Analysis    │          │ • Socratic    │
└───────────────┘          └───────────────┘
```

## Agent Communication Flow

```
User Upload
     │
     ▼
┌─────────────────────────────────────────────────────────────────────┐
│ 1. CONTENT ANALYZER                                                  │
│    Input: Raw content, source type                                   │
│    Output: AnalyzedContent (cleaned, chunked, metadata)             │
└─────────────────────────────────────────────────────────────────────┘
     │
     ▼
┌─────────────────────────────────────────────────────────────────────┐
│ 2. SUMMARIZER                                                        │
│    Input: AnalyzedContent                                            │
│    Output: ContentSummary (title, summary, sections, takeaways)     │
└─────────────────────────────────────────────────────────────────────┘
     │
     ▼
┌─────────────────────────────────────────────────────────────────────┐
│ 3. KNOWLEDGE EXTRACTOR                                               │
│    Input: AnalyzedContent, ContentSummary                           │
│    Output: ExtractedKnowledge (concepts, definitions, formulas)     │
└─────────────────────────────────────────────────────────────────────┘
     │
     ├──────────────────┬──────────────────┬──────────────────┐
     ▼                  ▼                  ▼                  ▼
┌────────────┐   ┌────────────┐   ┌────────────┐   ┌────────────┐
│ 4. QUIZ    │   │ 5. FLASH   │   │ 6. PLANNER │   │ 7. TUTOR   │
│ GENERATOR  │   │ CARDS      │   │            │   │ CONTEXT    │
└────────────┘   └────────────┘   └────────────┘   └────────────┘
     │
     ▼
┌─────────────────────────────────────────────────────────────────────┐
│ 8. EVALUATOR (On quiz submission)                                    │
│    Input: Quiz questions, User answers                              │
│    Output: QuizEvaluation (scores, feedback, recommendations)       │
└─────────────────────────────────────────────────────────────────────┘
```

## Directory Structure

```
src/agents/
├── orchestrator/          # Workflow coordinator
│   └── index.ts
├── content-analyzer/      # Content parsing & chunking
│   └── index.ts
├── summarizer/           # Summary generation
│   └── index.ts
├── knowledge-extractor/  # Concept extraction
│   └── index.ts
├── quiz-generator/       # Quiz question generation
│   └── index.ts
├── flashcard-generator/  # Flashcard creation
│   └── index.ts
├── tutor/               # Interactive tutoring
│   └── index.ts
├── evaluator/           # Quiz evaluation
│   └── index.ts
├── planner/             # Study plan creation
│   └── index.ts
├── shared/              # Shared utilities
│   ├── types/           # Type definitions
│   │   └── index.ts
│   ├── providers/       # AI provider implementations
│   │   ├── base.ts
│   │   ├── openai.ts
│   │   ├── anthropic.ts
│   │   ├── gemini.ts
│   │   ├── ollama.ts
│   │   ├── factory.ts
│   │   └── index.ts
│   └── utils/           # Shared utilities
│       ├── base-agent.ts
│       ├── logger.ts
│       ├── token-counter.ts
│       ├── retry.ts
│       └── index.ts
├── __tests__/           # Unit tests
│   ├── content-analyzer.test.ts
│   └── providers.test.ts
└── index.ts             # Main exports
```

## AI Provider Abstraction

The architecture supports multiple AI providers through a unified interface:

```typescript
interface IAIProvider {
  readonly name: AIProvider;
  readonly model: string;

  complete(options: AICompletionOptions): Promise<AICompletionResult>;
  stream(options: AICompletionOptions): AsyncGenerator<AIStreamChunk>;
  isAvailable(): Promise<boolean>;
  getConfig(): AIProviderConfig;
}
```

### Supported Providers

| Provider | Models | Streaming | JSON Mode |
|----------|--------|-----------|-----------|
| OpenAI | gpt-4o, gpt-4-turbo, gpt-3.5-turbo | ✓ | ✓ |
| Anthropic | claude-3.5-sonnet, claude-3-opus | ✓ | ✓ |
| Google Gemini | gemini-1.5-pro, gemini-1.5-flash | ✓ | ✓ |
| Ollama | llama3.2, mistral, codellama | ✓ | ✓ |

### Configuration

Set your preferred provider via environment variables:

```env
# Primary AI provider
AI_PROVIDER=openai
AI_MODEL=gpt-4o

# API Keys
OPENAI_API_KEY=sk-...
ANTHROPIC_API_KEY=sk-ant-...
GOOGLE_AI_API_KEY=...
OLLAMA_BASE_URL=http://localhost:11434
```

## Base Agent Interface

Every agent implements this interface:

```typescript
abstract class BaseAgent<TInput, TOutput> {
  // Metadata about the agent
  abstract readonly metadata: AgentMetadata;

  // Execute the agent's main task
  abstract execute(input: AgentInput<TInput>): Promise<AgentOutput<TOutput>>;

  // Validate input before execution
  abstract validateInput(input: TInput): { valid: boolean; errors?: string[] };

  // Validate output after execution
  abstract validateOutput(output: TOutput): { valid: boolean; errors?: string[] };

  // Retry with exponential backoff
  retry(input: AgentInput<TInput>, maxRetries?: number): Promise<AgentOutput<TOutput>>;

  // Logging
  log(level: "debug" | "info" | "warn" | "error", message: string, data?: object): void;
  getLogs(): AgentLogEntry[];
}
```

## Data Flow Types

### AnalyzedContent
```typescript
interface AnalyzedContent {
  sourceType: "text" | "file" | "url" | "youtube";
  originalContent: string;
  cleanedContent: string;
  chunks: ContentChunk[];
  metadata: {
    wordCount: number;
    characterCount: number;
    language: string;
    readingTimeMinutes: number;
  };
}
```

### ExtractedKnowledge
```typescript
interface ExtractedKnowledge {
  concepts: Array<{
    term: string;
    definition: string;
    importance: "high" | "medium" | "low";
    relatedTerms: string[];
  }>;
  definitions: Array<{
    term: string;
    definition: string;
    context?: string;
  }>;
  formulas: Array<{
    name: string;
    formula: string;
    description: string;
    variables: Array<{ symbol: string; meaning: string }>;
  }>;
  keywords: Array<{
    term: string;
    frequency: number;
    importance: "high" | "medium" | "low";
  }>;
  learningObjectives: string[];
  prerequisites: string[];
}
```

### GeneratedQuiz
```typescript
interface GeneratedQuiz {
  id: string;
  title: string;
  description: string;
  difficulty: "easy" | "medium" | "hard";
  estimatedTimeMinutes: number;
  questions: QuizQuestion[];
  metadata: {
    totalQuestions: number;
    questionsByType: Record<QuestionType, number>;
    questionsByDifficulty: Record<DifficultyLevel, number>;
    topics: string[];
  };
}
```

## Workflow Execution

### Basic Usage

```typescript
import { processStudyMaterial } from "@/agents";

const result = await processStudyMaterial(
  content,
  userId,
  materialId,
  {
    quizConfig: {
      totalQuestions: 10,
      difficulty: "medium",
    },
  }
);

console.log(result.summary);
console.log(result.quiz);
console.log(result.flashcards);
```

### With Progress Tracking

```typescript
import { createOrchestrator } from "@/agents";

const orchestrator = createOrchestrator({
  userId,
  materialId,
  onProgress: (progress) => {
    console.log(`${progress.progress}% - ${progress.currentAgent}`);
  },
  onStepComplete: (step, result) => {
    console.log(`Completed: ${step}`);
  },
});

const result = await orchestrator.execute(content);
```

### Streaming API

```typescript
// Server-Sent Events for real-time UI updates
const eventSource = new EventSource(`/api/process?materialId=${id}&content=${content}`);

eventSource.onmessage = (event) => {
  const data = JSON.parse(event.data);
  if (data.type === "complete") {
    handleResult(data.result);
  } else {
    updateProgress(data);
  }
};
```

## Database Schema

### New Tables for Agent Outputs

| Table | Purpose |
|-------|---------|
| `content_summaries` | Store AI-generated summaries |
| `extracted_knowledge` | Store concepts, definitions, formulas |
| `flashcard_decks` | Flashcard deck metadata |
| `flashcards` | Individual flashcards with spaced repetition |
| `study_plans` | Personalized study plans |
| `tutor_sessions` | Tutoring conversation history |
| `quiz_attempts` | Quiz answers and evaluations |
| `workflow_runs` | Workflow execution logs |
| `token_usage` | AI token usage tracking |

## Real-Time UI

The workflow progress is displayed using a React component:

```tsx
import { WorkflowProgressDisplay, useWorkflowProgress } from "@/components/agents";

function ProcessingView({ materialId, content }) {
  const { progress, result, error, isProcessing, startProcessing } =
    useWorkflowProgress(materialId, content);

  return (
    <div>
      <button onClick={startProcessing}>Process</button>
      {progress && <WorkflowProgressDisplay progress={progress} />}
      {result && <ResultsView result={result} />}
    </div>
  );
}
```

## Error Handling

Each agent includes:
- Input validation before execution
- Output validation after execution
- Automatic retry with exponential backoff
- Detailed error logging
- Graceful degradation (workflow continues if non-critical steps fail)

## Testing

Run tests with:

```bash
npm run test          # Watch mode
npm run test:run      # Single run
npm run test:coverage # With coverage report
```

## Performance Considerations

1. **Token Management**: Use `TokenCounter` to estimate and limit token usage
2. **Chunking**: Large content is automatically chunked for processing
3. **Streaming**: Use streaming responses for better UX
4. **Caching**: Results are stored in database to avoid reprocessing
5. **Parallel Execution**: Quiz, flashcard, and planner agents run in parallel

## Security

- All database tables have Row Level Security (RLS) enabled
- Users can only access their own data
- API routes require authentication
- Input is validated before processing
- No sensitive data logged in production
