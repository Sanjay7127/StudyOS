<div align="center">

<!-- Logo -->
<img src="public/icon.svg" alt="StudyOS Logo" width="140" height="140" />

# StudyOS

### The AI Learning Operating System.

**Transform any document into an intelligent, interactive learning experience.**

[![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)](https://github.com/Sanjay7127/StudyOS/releases)
[![License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
[![GitHub Stars](https://img.shields.io/github/stars/Sanjay7127/StudyOS?style=social)](https://github.com/Sanjay7127/StudyOS/stargazers)
[![GitHub Issues](https://img.shields.io/github/issues/Sanjay7127/StudyOS)](https://github.com/Sanjay7127/StudyOS/issues)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](https://github.com/Sanjay7127/StudyOS/pulls)

[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Supabase](https://img.shields.io/badge/Supabase-Database-3FCF8E?logo=supabase&logoColor=white)](https://supabase.com/)
[![OpenAI](https://img.shields.io/badge/OpenAI-API-412991?logo=openai&logoColor=white)](https://openai.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-CSS-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

<br />

[**Live Demo**](https://studyos.app) · [**Documentation**](docs/) · [**Report Bug**](https://github.com/Sanjay7127/StudyOS/issues) · [**Request Feature**](https://github.com/Sanjay7127/StudyOS/issues)

<br />

<img src="docs/images/hero-preview.png" alt="StudyOS Preview" width="800" />

</div>

---

## 📖 Overview

### The Problem

Traditional learning platforms are fundamentally broken:

- **Static content** — You read, highlight, maybe make some notes. Then forget everything.
- **No personalization** — Everyone gets the same generic experience regardless of their knowledge level.
- **Passive consumption** — Watching videos and reading PDFs doesn't translate to actual understanding.
- **Fragmented tools** — Flashcard apps, note-taking apps, quiz apps, planners — none of them talk to each other.
- **Manual effort** — Creating study materials is tedious and time-consuming.

### The Solution

**StudyOS** is a production-ready, AI-powered learning operating system that transforms any document into a complete, personalized learning experience.

Upload a PDF, paste a URL, or drop any document — and StudyOS's **agentic AI system** automatically:

- Analyzes and understands your content
- Generates intelligent quizzes tailored to your material
- Creates spaced-repetition flashcards for optimal retention
- Builds an interactive knowledge graph of concepts
- Identifies your weak areas and knowledge gaps
- Creates personalized study plans
- Provides an AI tutor that answers questions with citations

This is not just another AI quiz generator. This is a **complete learning intelligence platform** built with modern agentic AI architecture.

### Why StudyOS?

| Traditional Tools | StudyOS |
|-------------------|---------|
| Manual flashcard creation | AI-generated flashcards with SM-2 spaced repetition |
| Generic quiz platforms | Contextual quizzes generated from YOUR content |
| Disconnected apps | Unified learning operating system |
| No personalization | AI that adapts to your knowledge gaps |
| Static study plans | Dynamic AI-powered study scheduling |
| Passive reading | Interactive RAG-powered conversations |

---

## ✨ Features

<details open>
<summary><strong>🤖 AI Features</strong></summary>

<br />

| Feature | Description |
|---------|-------------|
| **Multi-Provider AI** | Seamlessly switch between OpenAI, Anthropic Claude, Google Gemini, or local Ollama models |
| **Agentic Architecture** | 8 specialized AI agents working together: Content Analyzer, Summarizer, Knowledge Extractor, Quiz Generator, Flashcard Generator, Tutor, Evaluator, Planner |
| **RAG Pipeline** | Production-grade Retrieval-Augmented Generation with semantic search, reranking, and source citations |
| **Streaming Responses** | Real-time AI responses with Server-Sent Events for instant feedback |
| **Context-Aware Chat** | Multi-turn conversations that remember context and provide relevant answers |

</details>

<details open>
<summary><strong>📚 Learning Features</strong></summary>

<br />

| Feature | Description |
|---------|-------------|
| **SM-2 Spaced Repetition** | Industry-standard algorithm for optimal long-term retention |
| **Knowledge Graph** | Interactive visualization of concept relationships and dependencies |
| **Weakness Detection** | AI identifies knowledge gaps based on quiz performance and study patterns |
| **AI Study Planner** | Personalized daily study schedules that adapt to your progress |
| **Smart Recommendations** | AI suggests what to study next based on your learning history |
| **Progress Analytics** | Comprehensive dashboard with streaks, mastery levels, and learning metrics |

</details>

<details open>
<summary><strong>📄 Document Processing</strong></summary>

<br />

| Format | Support |
|--------|---------|
| **PDF** | Full text extraction with page-level chunking |
| **DOCX** | Microsoft Word document processing |
| **TXT/Markdown** | Plain text and Markdown files |
| **URLs** | Web page content extraction |
| **YouTube** | Automatic transcript extraction and processing |

</details>

<details open>
<summary><strong>🔒 Security & Performance</strong></summary>

<br />

| Feature | Implementation |
|---------|----------------|
| **Authentication** | Supabase Auth with OAuth (Google, GitHub) and email/password |
| **Row Level Security** | PostgreSQL RLS policies ensure users only access their own data |
| **Rate Limiting** | API rate limiting with proper headers and backoff |
| **Input Validation** | Zod schema validation on all API endpoints |
| **CSP Headers** | Content Security Policy to prevent XSS attacks |
| **CORS Protection** | Environment-based origin allowlists |
| **Streaming** | SSE for real-time responses without blocking |
| **Dynamic Imports** | Code splitting for optimal bundle sizes |
| **Memoization** | React.memo and useMemo for render optimization |

</details>

<details open>
<summary><strong>🎨 Modern UI</strong></summary>

<br />

| Feature | Technology |
|---------|------------|
| **Component Library** | shadcn/ui + Radix UI primitives |
| **Styling** | Tailwind CSS 4 with CSS variables |
| **Animations** | Framer Motion for smooth transitions |
| **Dark Mode** | System-aware theme switching |
| **Responsive** | Mobile-first responsive design |
| **Accessibility** | WCAG-compliant with proper ARIA labels |

</details>

---

## 📸 Screenshots

<details open>
<summary><strong>View Screenshots</strong></summary>

<br />

<table>
<tr>
<td align="center" width="50%">
<img src="docs/images/screenshot-landing.png" alt="Landing Page" />
<br />
<strong>Landing Page</strong>
</td>
<td align="center" width="50%">
<img src="docs/images/screenshot-dashboard.png" alt="Dashboard" />
<br />
<strong>Analytics Dashboard</strong>
</td>
</tr>
<tr>
<td align="center">
<img src="docs/images/screenshot-workspace.png" alt="AI Workspace" />
<br />
<strong>AI Workspace</strong>
</td>
<td align="center">
<img src="docs/images/screenshot-chat.png" alt="RAG Chat" />
<br />
<strong>RAG-Powered Chat</strong>
</td>
</tr>
<tr>
<td align="center">
<img src="docs/images/screenshot-graph.png" alt="Knowledge Graph" />
<br />
<strong>Knowledge Graph</strong>
</td>
<td align="center">
<img src="docs/images/screenshot-flashcards.png" alt="Flashcards" />
<br />
<strong>Spaced Repetition Flashcards</strong>
</td>
</tr>
<tr>
<td align="center">
<img src="docs/images/screenshot-planner.png" alt="Study Planner" />
<br />
<strong>AI Study Planner</strong>
</td>
<td align="center">
<img src="docs/images/screenshot-analytics.png" alt="Analytics" />
<br />
<strong>Learning Analytics</strong>
</td>
</tr>
</table>

</details>

---

## 🏗️ Architecture

### System Overview

```mermaid
flowchart TB
    subgraph Client["🖥️ Client Layer"]
        UI[React Components]
        State[Client State]
        Cache[Local Cache]
    end

    subgraph NextJS["⚡ Next.js App Router"]
        Pages[Pages & Layouts]
        API[API Routes]
        Middleware[Middleware]
    end

    subgraph Core["🧠 Core Services"]
        RAG[RAG Pipeline]
        Agents[AI Agents]
        Learning[Learning Engine]
    end

    subgraph AI["🤖 AI Providers"]
        OpenAI[OpenAI]
        Anthropic[Anthropic]
        Gemini[Google Gemini]
        Ollama[Ollama]
    end

    subgraph Data["💾 Data Layer"]
        Supabase[(Supabase)]
        PGVector[(pgvector)]
        Storage[File Storage]
    end

    UI --> Pages
    Pages --> API
    API --> Middleware
    Middleware --> Core

    RAG --> AI
    Agents --> AI

    Core --> Data

    style Client fill:#e0f2fe
    style NextJS fill:#fef3c7
    style Core fill:#dcfce7
    style AI fill:#f3e8ff
    style Data fill:#fee2e2
```

### Request Flow

```mermaid
sequenceDiagram
    participant U as User
    participant N as Next.js
    participant M as Middleware
    participant A as API Route
    participant R as RAG Pipeline
    participant AI as AI Provider
    participant DB as Supabase

    U->>N: Upload Document
    N->>M: Validate Request
    M->>A: Route to Handler
    A->>DB: Store Document
    A->>R: Process Content
    R->>R: Extract & Chunk
    R->>AI: Generate Embeddings
    AI-->>R: Vector Embeddings
    R->>DB: Store Vectors
    R-->>A: Processing Complete
    A-->>N: SSE Progress Updates
    N-->>U: Real-time UI Update
```

### AI Agent Architecture

```mermaid
flowchart LR
    subgraph Orchestrator["🎯 Orchestrator"]
        O[Workflow Manager]
    end

    subgraph Analysis["📊 Analysis Agents"]
        CA[Content Analyzer]
        SUM[Summarizer]
        KE[Knowledge Extractor]
    end

    subgraph Generation["⚡ Generation Agents"]
        QG[Quiz Generator]
        FG[Flashcard Generator]
        PL[Planner]
    end

    subgraph Interactive["💬 Interactive Agents"]
        TU[Tutor]
        EV[Evaluator]
    end

    O --> CA
    CA --> SUM
    SUM --> KE
    KE --> QG
    KE --> FG
    KE --> PL
    QG --> EV
    TU -.-> KE

    style Orchestrator fill:#fef3c7
    style Analysis fill:#dcfce7
    style Generation fill:#e0f2fe
    style Interactive fill:#f3e8ff
```

### RAG Pipeline

```mermaid
flowchart LR
    subgraph Ingestion["📥 Ingestion"]
        D[Document] --> E[Extractor]
        E --> C[Chunker]
        C --> EM[Embedder]
        EM --> VS[(Vector Store)]
    end

    subgraph Retrieval["🔍 Retrieval"]
        Q[Query] --> QE[Query Embedding]
        QE --> SS[Similarity Search]
        SS --> RR[Reranker]
        RR --> TK[Top-K Results]
    end

    subgraph Generation["✨ Generation"]
        TK --> PT[Prompt Template]
        PT --> LLM[LLM]
        LLM --> ST[Streaming]
        ST --> CI[Citations]
    end

    VS --> SS

    style Ingestion fill:#dcfce7
    style Retrieval fill:#e0f2fe
    style Generation fill:#f3e8ff
```

---

## 🛠️ Technology Stack

### Frontend

| Technology | Purpose | Version |
|------------|---------|---------|
| [Next.js](https://nextjs.org/) | React Framework | 16.2 |
| [React](https://react.dev/) | UI Library | 19.2 |
| [TypeScript](https://www.typescriptlang.org/) | Type Safety | 5.x |
| [Tailwind CSS](https://tailwindcss.com/) | Styling | 4.x |
| [shadcn/ui](https://ui.shadcn.com/) | Component Library | Latest |
| [Radix UI](https://www.radix-ui.com/) | Primitives | Latest |
| [Framer Motion](https://www.framer.com/motion/) | Animations | 12.x |
| [Recharts](https://recharts.org/) | Charts | 3.x |
| [react-force-graph](https://github.com/vasturiano/react-force-graph) | Knowledge Graph | 1.x |

### Backend

| Technology | Purpose | Version |
|------------|---------|---------|
| [Next.js API Routes](https://nextjs.org/docs/app/building-your-application/routing/route-handlers) | REST API | 16.2 |
| [Zod](https://zod.dev/) | Validation | 4.x |
| [Server-Sent Events](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events) | Streaming | Native |

### AI & ML

| Technology | Purpose |
|------------|---------|
| [OpenAI API](https://platform.openai.com/) | GPT-4o, GPT-4 Turbo, Embeddings |
| [Anthropic API](https://www.anthropic.com/) | Claude 3.5 Sonnet, Claude 3 Opus |
| [Google AI](https://ai.google.dev/) | Gemini 1.5 Pro, Gemini 1.5 Flash |
| [Ollama](https://ollama.ai/) | Local Models (Llama 3.2, Mistral) |
| [pgvector](https://github.com/pgvector/pgvector) | Vector Similarity Search |

### Database & Auth

| Technology | Purpose |
|------------|---------|
| [Supabase](https://supabase.com/) | PostgreSQL Database |
| [Supabase Auth](https://supabase.com/auth) | Authentication (OAuth, Email) |
| [Supabase Storage](https://supabase.com/storage) | File Storage |
| [Row Level Security](https://supabase.com/docs/guides/auth/row-level-security) | Data Protection |

### DevOps

| Technology | Purpose |
|------------|---------|
| [Vercel](https://vercel.com/) | Deployment |
| [Docker](https://www.docker.com/) | Containerization |
| [GitHub Actions](https://github.com/features/actions) | CI/CD |
| [Vitest](https://vitest.dev/) | Testing |
| [ESLint](https://eslint.org/) | Linting |

---

## 📁 Project Structure

```
studyos/
├── 📁 src/
│   ├── 📁 app/                          # Next.js App Router
│   │   ├── 📁 api/                      # API Routes
│   │   │   ├── 📁 chat/                 # RAG chat endpoint
│   │   │   ├── 📁 upload/               # Document upload
│   │   │   ├── 📁 materials/            # Materials CRUD
│   │   │   ├── 📁 process/              # Content processing
│   │   │   ├── 📁 health/               # Health check
│   │   │   └── 📁 learning/             # Learning features
│   │   │       ├── 📁 analytics/        # Progress analytics
│   │   │       ├── 📁 flashcards/       # Spaced repetition
│   │   │       ├── 📁 graph/            # Knowledge graph
│   │   │       ├── 📁 planner/          # Study planner
│   │   │       ├── 📁 recommendations/  # AI recommendations
│   │   │       └── 📁 weaknesses/       # Gap detection
│   │   ├── 📁 dashboard/                # Main dashboard page
│   │   ├── 📁 workspace/                # AI workspace page
│   │   ├── 📁 history/                  # Quiz history page
│   │   ├── 📁 profile/                  # User profile page
│   │   ├── 📁 login/                    # Login page
│   │   ├── 📁 register/                 # Registration page
│   │   ├── 📄 layout.tsx                # Root layout
│   │   ├── 📄 page.tsx                  # Landing page
│   │   └── 📄 globals.css               # Global styles
│   │
│   ├── 📁 components/                   # React Components
│   │   ├── 📁 ui/                       # shadcn/ui components
│   │   ├── 📁 layout/                   # Layout components
│   │   ├── 📁 workspace/                # Workspace components
│   │   ├── 📁 dashboard/                # Dashboard components
│   │   └── 📁 learning/                 # Learning feature components
│   │       ├── 📁 analytics/
│   │       ├── 📁 flashcards/
│   │       ├── 📁 knowledge-graph/
│   │       ├── 📁 planner/
│   │       ├── 📁 recommendations/
│   │       └── 📁 weakness/
│   │
│   ├── 📁 lib/                          # Core Libraries
│   │   ├── 📁 rag/                      # RAG Pipeline
│   │   │   ├── 📁 extractors/           # Document extractors
│   │   │   ├── 📁 retrieval/            # Vector search
│   │   │   ├── 📁 embeddings/           # Embedding generation
│   │   │   ├── 📄 pipeline.ts           # Main pipeline
│   │   │   └── 📄 tutor.ts              # AI tutor
│   │   ├── 📁 ai/                       # AI provider abstraction
│   │   ├── 📁 learning/                 # Learning algorithms
│   │   │   ├── 📁 spaced-repetition/    # SM-2 algorithm
│   │   │   ├── 📁 knowledge-graph/      # Graph operations
│   │   │   ├── 📁 weakness-detection/   # Gap analysis
│   │   │   └── 📁 recommendations/      # AI recommendations
│   │   ├── 📁 supabase/                 # Database client
│   │   ├── 📁 validations/              # Zod schemas
│   │   ├── 📁 security/                 # Security utilities
│   │   └── 📁 logging/                  # Structured logging
│   │
│   ├── 📁 agents/                       # AI Agents
│   │   ├── 📁 orchestrator/             # Workflow coordinator
│   │   ├── 📁 content-analyzer/         # Content parsing
│   │   ├── 📁 summarizer/               # Summary generation
│   │   ├── 📁 knowledge-extractor/      # Concept extraction
│   │   ├── 📁 quiz-generator/           # Quiz generation
│   │   ├── 📁 flashcard-generator/      # Flashcard creation
│   │   ├── 📁 tutor/                    # Interactive tutoring
│   │   ├── 📁 evaluator/                # Quiz evaluation
│   │   ├── 📁 planner/                  # Study planning
│   │   └── 📁 shared/                   # Shared utilities
│   │       ├── 📁 types/                # Type definitions
│   │       ├── 📁 providers/            # AI provider implementations
│   │       └── 📁 utils/                # Utility functions
│   │
│   ├── 📁 hooks/                        # React Hooks
│   └── 📁 types/                        # TypeScript Types
│
├── 📁 public/                           # Static Assets
├── 📁 supabase/                         # Database Schemas
├── 📁 docs/                             # Documentation
├── 📄 package.json
├── 📄 next.config.ts
├── 📄 tailwind.config.ts
├── 📄 tsconfig.json
└── 📄 README.md
```

---

## 🤖 AI Architecture

StudyOS uses a **multi-agent architecture** where specialized AI agents collaborate to process content and generate learning materials.

### Agent Overview

| Agent | Purpose | Input | Output |
|-------|---------|-------|--------|
| **Content Analyzer** | Parse, clean, and chunk documents | Raw document | Analyzed content with metadata |
| **Summarizer** | Generate structured summaries | Analyzed content | Title, summary, sections, takeaways |
| **Knowledge Extractor** | Extract concepts and relationships | Content + Summary | Concepts, definitions, formulas, prerequisites |
| **Quiz Generator** | Generate contextual questions | Extracted knowledge | MCQ, True/False, Short Answer questions |
| **Flashcard Generator** | Create spaced-repetition cards | Extracted knowledge | Front/back flashcards with difficulty |
| **Tutor** | Interactive Q&A with citations | User question + Context | Answer with sources |
| **Evaluator** | Grade quiz responses | Questions + Answers | Scores, feedback, explanations |
| **Planner** | Generate study schedules | Learning history | Personalized daily study plan |

### Agent Communication

```mermaid
stateDiagram-v2
    [*] --> ContentAnalyzer: Document Upload
    ContentAnalyzer --> Summarizer: Analyzed Content
    Summarizer --> KnowledgeExtractor: Summary
    KnowledgeExtractor --> QuizGenerator: Knowledge
    KnowledgeExtractor --> FlashcardGenerator: Knowledge
    KnowledgeExtractor --> Planner: Knowledge
    QuizGenerator --> Evaluator: Quiz Taken
    Evaluator --> [*]: Results

    note right of KnowledgeExtractor: Parallel execution
```

### Provider Abstraction

All agents support multiple AI providers through a unified interface:

```typescript
interface IAIProvider {
  complete(options: CompletionOptions): Promise<CompletionResult>;
  stream(options: CompletionOptions): AsyncGenerator<StreamChunk>;
  isAvailable(): Promise<boolean>;
}
```

**Supported Models:**

| Provider | Models |
|----------|--------|
| OpenAI | gpt-4o, gpt-4-turbo, gpt-3.5-turbo |
| Anthropic | claude-3.5-sonnet, claude-3-opus |
| Google | gemini-1.5-pro, gemini-1.5-flash |
| Ollama | llama3.2, mistral, codellama |

---

## 🔄 RAG Pipeline

StudyOS implements a production-grade RAG (Retrieval-Augmented Generation) pipeline for accurate, contextual AI responses.

### Pipeline Stages

```mermaid
flowchart TD
    subgraph Stage1["1️⃣ Upload"]
        U[User Upload] --> V[Validation]
        V --> S[Storage]
    end

    subgraph Stage2["2️⃣ Extraction"]
        S --> D{Document Type}
        D -->|PDF| PDF[PDF Extractor]
        D -->|DOCX| DOCX[DOCX Extractor]
        D -->|URL| URL[URL Extractor]
        D -->|YouTube| YT[YouTube Extractor]
    end

    subgraph Stage3["3️⃣ Chunking"]
        PDF --> CH[Semantic Chunker]
        DOCX --> CH
        URL --> CH
        YT --> CH
        CH --> CK[Chunks with Metadata]
    end

    subgraph Stage4["4️⃣ Embedding"]
        CK --> EM[Embedding Model]
        EM --> VE[Vector Embeddings]
        VE --> DB[(pgvector)]
    end

    subgraph Stage5["5️⃣ Retrieval"]
        Q[User Query] --> QE[Query Embedding]
        QE --> SS[Similarity Search]
        DB --> SS
        SS --> RR[Reranker]
        RR --> TOP[Top-K Results]
    end

    subgraph Stage6["6️⃣ Generation"]
        TOP --> PT[Prompt Template]
        PT --> LLM[LLM]
        LLM --> STR[Streaming Response]
        STR --> CIT[Citations]
    end

    style Stage1 fill:#fef3c7
    style Stage2 fill:#dcfce7
    style Stage3 fill:#e0f2fe
    style Stage4 fill:#f3e8ff
    style Stage5 fill:#fee2e2
    style Stage6 fill:#d1fae5
```

### Key Features

| Feature | Description |
|---------|-------------|
| **Semantic Chunking** | Content is split at natural boundaries (paragraphs, sections) with overlap |
| **Hybrid Search** | Combines vector similarity with keyword matching |
| **Reranking** | Results are reranked by relevance before generation |
| **Citation Tracking** | Every response includes source references with page numbers |
| **Confidence Scoring** | Responses include confidence scores based on retrieval quality |
| **Streaming** | Responses stream in real-time via Server-Sent Events |

---

## 🚀 Installation

### Prerequisites

- **Node.js** 20.x or higher
- **npm** or **yarn** or **pnpm**
- **Supabase** account (free tier works)
- **API Key** for at least one AI provider

### Quick Start

```bash
# Clone the repository
git clone https://github.com/Sanjay7127/StudyOS.git
cd StudyOS

# Install dependencies
npm install

# Copy environment template
cp .env.example .env.local

# Configure your environment variables (see next section)

# Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Database Setup

1. Create a new project at [supabase.com](https://supabase.com)

2. Enable the vector extension:
```sql
CREATE EXTENSION IF NOT EXISTS vector;
```

3. Run the schema migrations in order:
```bash
# In Supabase SQL Editor, run:
# 1. supabase/schema.sql
# 2. supabase/schema-agents.sql
# 3. supabase/schema-learning.sql
```

### Build for Production

```bash
# Create production build
npm run build

# Start production server
npm start
```

---

## ⚙️ Environment Variables

Create a `.env.local` file in the root directory:

```env
# ==============================================================================
# SUPABASE (Required)
# ==============================================================================
# Get these from your Supabase project settings > API
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key

# ==============================================================================
# AI PROVIDERS (At least one required)
# ==============================================================================
# OpenAI - https://platform.openai.com/api-keys
OPENAI_API_KEY=sk-...

# Anthropic (Optional) - https://console.anthropic.com/
ANTHROPIC_API_KEY=sk-ant-...

# Google AI (Optional) - https://makersuite.google.com/app/apikey
GOOGLE_AI_API_KEY=...

# Ollama (Optional) - For local models
OLLAMA_BASE_URL=http://localhost:11434

# ==============================================================================
# AI CONFIGURATION (Optional)
# ==============================================================================
# Provider: openai | anthropic | gemini | ollama
AI_PROVIDER=openai

# Model for chat/generation
AI_MODEL=gpt-4o-mini

# Model for embeddings
AI_EMBEDDING_MODEL=text-embedding-3-small

# ==============================================================================
# APPLICATION (Optional)
# ==============================================================================
# Your application URL (for OAuth redirects)
NEXT_PUBLIC_APP_URL=http://localhost:3000

# CORS allowed origins (comma-separated for production)
ALLOWED_ORIGINS=http://localhost:3000

# Logging level: debug | info | warn | error
LOG_LEVEL=info

# ==============================================================================
# ANALYTICS (Optional)
# ==============================================================================
# Sentry for error tracking
SENTRY_DSN=

# PostHog for product analytics
NEXT_PUBLIC_POSTHOG_KEY=
NEXT_PUBLIC_POSTHOG_HOST=
```

### Variable Reference

| Variable | Required | Description |
|----------|----------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Your Supabase anon/public key |
| `OPENAI_API_KEY` | Yes* | OpenAI API key (*or another provider) |
| `ANTHROPIC_API_KEY` | No | Anthropic Claude API key |
| `GOOGLE_AI_API_KEY` | No | Google AI API key |
| `OLLAMA_BASE_URL` | No | Ollama server URL for local models |
| `AI_PROVIDER` | No | Default AI provider (openai) |
| `AI_MODEL` | No | Default model (gpt-4o-mini) |
| `NEXT_PUBLIC_APP_URL` | No | Application URL for OAuth |
| `ALLOWED_ORIGINS` | No | CORS allowed origins |

---

## 🌐 Deployment

### Vercel (Recommended)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/Sanjay7127/StudyOS)

1. Click the button above
2. Connect your GitHub repository
3. Add environment variables in Vercel dashboard
4. Deploy

### Docker

```dockerfile
# Build
docker build -t studyos .

# Run
docker run -p 3000:3000 \
  -e NEXT_PUBLIC_SUPABASE_URL=... \
  -e NEXT_PUBLIC_SUPABASE_ANON_KEY=... \
  -e OPENAI_API_KEY=... \
  studyos
```

### Docker Compose

```yaml
version: '3.8'
services:
  studyos:
    build: .
    ports:
      - "3000:3000"
    env_file:
      - .env.local
    restart: unless-stopped
```

```bash
docker-compose up -d
```

### GitHub Actions CI/CD

The repository includes GitHub Actions workflows for:

- **CI**: Runs on every push and PR
  - Linting
  - Type checking
  - Tests
  - Build verification

- **Deploy**: Automatic deployment to Vercel on main branch

---

## 🧪 Testing

```bash
# Run tests in watch mode
npm test

# Run tests once
npm run test:run

# Run tests with coverage
npm run test:coverage

# Type checking
npm run type-check

# Linting
npm run lint

# Fix lint issues
npm run lint:fix

# Full verification (lint + types + tests + build)
npm run verify
```

### Test Coverage

| Category | Coverage |
|----------|----------|
| AI Providers | ✅ Unit tests |
| RAG Pipeline | ✅ Integration tests |
| Agents | ✅ Unit tests |
| API Routes | ✅ Integration tests |
| Components | ✅ Component tests |

---

## 🔒 Security

StudyOS implements multiple layers of security:

### Authentication & Authorization

| Feature | Implementation |
|---------|----------------|
| **OAuth** | Google and GitHub via Supabase Auth |
| **Email/Password** | Secure email authentication |
| **Session Management** | JWT tokens with automatic refresh |
| **Row Level Security** | PostgreSQL RLS policies |

### API Security

| Feature | Implementation |
|---------|----------------|
| **Rate Limiting** | Token bucket with proper headers |
| **Input Validation** | Zod schema validation |
| **CORS** | Environment-based origin allowlist |
| **CSP** | Content Security Policy headers |
| **XSS Protection** | Input sanitization |

### Data Protection

| Feature | Implementation |
|---------|----------------|
| **Encryption** | TLS in transit, encrypted at rest |
| **RLS Policies** | Users can only access their own data |
| **Secure Redirects** | Protection against open redirects |
| **File Validation** | MIME type and magic byte verification |

---

## ⚡ Performance

### Optimizations

| Optimization | Implementation |
|--------------|----------------|
| **Dynamic Imports** | Code splitting for large dependencies |
| **Streaming** | SSE for real-time AI responses |
| **Memoization** | React.memo and useMemo |
| **Singleton Clients** | Reused database connections |
| **Parallel Queries** | Promise.all for independent queries |
| **Lazy Loading** | Deferred component loading |
| **Image Optimization** | Next.js Image component |

### Bundle Analysis

- **First Load JS**: ~150KB
- **Largest Component**: Knowledge Graph (~50KB, lazy loaded)
- **TTI**: < 3s on 3G

---

## 🗺️ Roadmap

### v1.0 (Current)

- [x] Document processing (PDF, DOCX, TXT, URL, YouTube)
- [x] RAG-powered chat with citations
- [x] Multi-provider AI support
- [x] Knowledge graph visualization
- [x] SM-2 spaced repetition flashcards
- [x] AI study planner
- [x] Weakness detection
- [x] Analytics dashboard
- [x] Production security hardening

### v1.1 (Q1 2025)

- [ ] Collaborative study rooms
- [ ] Voice input/output
- [ ] Mobile PWA optimization
- [ ] Notion integration
- [ ] Export to Anki

### v1.2 (Q2 2025)

- [ ] Real-time collaboration
- [ ] AI-generated practice exams
- [ ] Learning path templates
- [ ] LMS integrations (Canvas, Blackboard)
- [ ] Browser extension

### v2.0 (Q3 2025)

- [ ] Multi-language support
- [ ] Video content analysis
- [ ] Handwriting recognition
- [ ] AR flashcard mode
- [ ] Study groups with AI moderation

---

## 🤝 Contributing

Contributions are welcome! Please read our contributing guidelines before submitting a PR.

### Development Workflow

1. **Fork** the repository
2. **Clone** your fork
3. **Create** a feature branch: `git checkout -b feature/amazing-feature`
4. **Make** your changes
5. **Test** your changes: `npm run verify`
6. **Commit** with conventional commits: `git commit -m 'feat: add amazing feature'`
7. **Push** to your fork: `git push origin feature/amazing-feature`
8. **Open** a Pull Request

### Code Style

- TypeScript strict mode
- ESLint + Prettier formatting
- Conventional commit messages
- Component-first architecture
- Comprehensive JSDoc comments

### Commit Convention

| Prefix | Purpose |
|--------|---------|
| `feat:` | New feature |
| `fix:` | Bug fix |
| `docs:` | Documentation |
| `style:` | Formatting |
| `refactor:` | Code refactoring |
| `test:` | Adding tests |
| `chore:` | Maintenance |

---

## 📄 License

This project is licensed under the **MIT License** - see the [LICENSE](LICENSE) file for details.

```
MIT License

Copyright (c) 2024 Sanjay Palani

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

## 🙏 Acknowledgments

- [Next.js](https://nextjs.org/) - The React framework for production
- [Supabase](https://supabase.com/) - Open source Firebase alternative
- [shadcn/ui](https://ui.shadcn.com/) - Beautiful UI components
- [Tailwind CSS](https://tailwindcss.com/) - Utility-first CSS
- [OpenAI](https://openai.com/) - AI models and embeddings
- [Anthropic](https://anthropic.com/) - Claude AI models
- [Vercel](https://vercel.com/) - Deployment platform

---

<div align="center">

### Built with ❤️ by [Sanjay Palani](https://github.com/Sanjay7127)

<br />

**If you found this project helpful, please consider giving it a ⭐**

<br />

[![GitHub](https://img.shields.io/badge/GitHub-Sanjay7127-181717?logo=github)](https://github.com/Sanjay7127)

</div>
