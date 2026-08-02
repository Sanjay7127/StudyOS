# StudyOS

**An AI-powered learning operating system that transforms documents into personalized study experiences.**

Built by [Prakash Sanjay Palani](https://github.com/Sanjay7127)

---

## Vision

Learning should be intelligent, adaptive, and personal.

StudyOS is my answer to the fragmented landscape of educational tools. Instead of switching between PDF readers, flashcard apps, note-taking software, and quiz platforms, StudyOS brings everything into one unified system powered by modern AI.

Upload any document. Get instant comprehension through conversational AI. Generate flashcards automatically. Track your knowledge gaps. Receive personalized study schedules. All backed by a retrieval-augmented generation pipeline that actually understands your materials.

---

## Why I Built This

I started this project because I was frustrated with how disconnected learning tools are.

When studying for exams, I found myself constantly context-switching:
- Reading PDFs in one app
- Creating flashcards manually in another
- Tracking progress in spreadsheets
- Searching through notes to find specific concepts

None of these tools talked to each other. None of them understood what I was actually learning.

StudyOS solves this by treating your study materials as a knowledge base that the system can reason about. It knows what you've read, what you've struggled with, and what you need to review next.

---

## Features

### Document Intelligence
- Process PDF, DOCX, TXT files and web URLs
- Extract structured content with section detection
- YouTube video transcript extraction
- Automatic chunking optimized for retrieval

### RAG-Powered Chat
- Ask questions about your uploaded materials
- Get answers with source citations
- Context-aware follow-up conversations
- Three explanation modes: Standard, Simple (ELI5), Exam-Focused

### Knowledge Graph
- Visual mapping of concepts and relationships
- Interactive node exploration
- Mastery tracking per concept
- Automatic relationship extraction

### Spaced Repetition
- SM-2 algorithm implementation
- Automatic flashcard generation
- Optimal review scheduling
- Performance-based interval adjustments

### Study Planner
- AI-generated daily study schedules
- Priority-based task ordering
- Adaptive planning based on progress
- Time block recommendations

### Weakness Detection
- Automatic identification of knowledge gaps
- Performance pattern analysis
- Targeted review suggestions
- Progress tracking over time

### Analytics Dashboard
- Study streak tracking
- Time spent analysis
- Mastery progression charts
- Material coverage metrics

---

## AI Architecture

StudyOS uses a multi-agent system where specialized agents handle different tasks:

```
┌─────────────────────────────────────────────────────────┐
│                     ORCHESTRATOR                        │
│            Coordinates agent workflows                  │
└─────────────────────────────────────────────────────────┘
                           │
       ┌───────────────────┼───────────────────┐
       │                   │                   │
       ▼                   ▼                   ▼
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│  CONTENT    │     │  KNOWLEDGE  │     │  FLASHCARD  │
│  ANALYZER   │     │  EXTRACTOR  │     │  GENERATOR  │
└─────────────┘     └─────────────┘     └─────────────┘
       │                   │                   │
       ▼                   ▼                   ▼
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   TUTOR     │     │  EVALUATOR  │     │  PLANNER    │
└─────────────┘     └─────────────┘     └─────────────┘
```

**Supported AI Providers:**
- OpenAI (GPT-4o, GPT-4o-mini)
- Anthropic (Claude 3.5 Sonnet)
- Google (Gemini Pro)
- Ollama (Local models)

The system automatically selects the appropriate provider based on configuration and falls back gracefully when services are unavailable.

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript 5 |
| Styling | Tailwind CSS 4 |
| Components | shadcn/ui + Radix UI |
| Database | Supabase (PostgreSQL) |
| Vector Store | pgvector |
| Auth | Supabase Auth |
| Storage | Supabase Storage |
| AI | OpenAI, Anthropic, Google AI, Ollama |
| Charts | Recharts |
| Graph Viz | react-force-graph-2d |
| Validation | Zod |
| Testing | Vitest |

---

## System Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                        NEXT.JS APP                           │
├──────────────────────────────────────────────────────────────┤
│  Pages          │  API Routes        │  Middleware           │
│  - Dashboard    │  - /api/chat       │  - Auth               │
│  - Workspace    │  - /api/upload     │  - Rate Limiting      │
│  - Profile      │  - /api/process    │  - Security Headers   │
│  - History      │  - /api/learning/* │                       │
└──────────────────────────────────────────────────────────────┘
                              │
┌──────────────────────────────────────────────────────────────┐
│                      CORE LIBRARIES                          │
├──────────────────────────────────────────────────────────────┤
│  RAG Pipeline    │  Learning Engine   │  Agent System        │
│  - Extractors    │  - SM-2 Algorithm  │  - Multi-Provider    │
│  - Chunking      │  - Graph Generator │  - Orchestration     │
│  - Embeddings    │  - Weakness Detect │  - Token Management  │
│  - Retrieval     │  - Planner         │  - Retry Logic       │
└──────────────────────────────────────────────────────────────┘
                              │
┌──────────────────────────────────────────────────────────────┐
│                        SUPABASE                              │
├──────────────────────────────────────────────────────────────┤
│  PostgreSQL      │  Auth              │  Storage             │
│  - Materials     │  - Email/Password  │  - Documents         │
│  - Chunks        │  - OAuth           │  - Exports           │
│  - Flashcards    │  - RLS Policies    │                      │
│  - Analytics     │                    │                      │
│  - pgvector      │                    │                      │
└──────────────────────────────────────────────────────────────┘
```

---

## Folder Structure

```
src/
├── app/                    # Next.js App Router
│   ├── api/               # API routes
│   │   ├── chat/          # RAG chat endpoint
│   │   ├── upload/        # File upload
│   │   ├── process/       # Document processing
│   │   ├── health/        # Health check
│   │   └── learning/      # Learning features
│   ├── dashboard/         # Main dashboard
│   ├── workspace/         # Study workspace
│   └── profile/           # User settings
│
├── agents/                 # Multi-agent system
│   ├── orchestrator/      # Workflow coordination
│   ├── content-analyzer/  # Document analysis
│   ├── knowledge-extractor/
│   ├── flashcard-generator/
│   ├── tutor/             # RAG tutor
│   ├── planner/           # Study planning
│   └── shared/            # Shared utilities
│       └── providers/     # AI provider adapters
│
├── components/            # React components
│   ├── ui/               # Base UI components
│   ├── workspace/        # Workspace components
│   ├── learning/         # Learning feature UIs
│   └── layout/           # Layout components
│
├── lib/                   # Core libraries
│   ├── rag/              # RAG pipeline
│   │   ├── extractors/   # Document extractors
│   │   ├── embeddings/   # Vector embeddings
│   │   └── retrieval/    # Search & retrieval
│   ├── learning/         # Learning algorithms
│   │   ├── flashcards/   # SM-2 implementation
│   │   ├── graph/        # Knowledge graph
│   │   ├── planner/      # Study scheduler
│   │   └── weakness/     # Gap detection
│   ├── database/         # Database operations
│   ├── security/         # Security utilities
│   ├── logging/          # Structured logging
│   └── validations/      # Input validation
│
├── hooks/                 # React hooks
└── types/                 # TypeScript definitions

supabase/
├── schema.sql            # Core database schema
├── schema-rag.sql        # RAG tables
├── schema-learning.sql   # Learning tables
└── schema-agents.sql     # Agent tables
```

---

## Installation

### Prerequisites

- Node.js 20+
- npm or yarn
- Supabase account
- At least one AI provider API key (OpenAI, Anthropic, Google, or Ollama)

### Setup

```bash
# Clone the repository
git clone https://github.com/Sanjay7127/StudyOS.git
cd StudyOS

# Install dependencies
npm install

# Copy environment template
cp .env.example .env.local

# Configure environment variables (see below)

# Run database migrations in Supabase SQL Editor
# Execute: supabase/schema.sql
# Execute: supabase/schema-rag.sql
# Execute: supabase/schema-learning.sql
# Execute: supabase/schema-agents.sql
```

---

## Environment Variables

Create `.env.local` with the following:

```env
# Supabase (Required) - New API Key System
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...

# Server-side only (optional, for admin operations)
# SUPABASE_SECRET_KEY=sb_secret_...

# AI Providers (At least one required)
OPENAI_API_KEY=your_openai_key
ANTHROPIC_API_KEY=your_anthropic_key
GOOGLE_AI_API_KEY=your_google_key

# Optional: Ollama for local models
OLLAMA_BASE_URL=http://localhost:11434

# Optional: Configuration
AI_PROVIDER=openai
LOG_LEVEL=info
```

---

## Running Locally

```bash
# Development server
npm run dev

# Type checking
npm run type-check

# Linting
npm run lint

# Run tests
npm test

# Production build
npm run build
npm start
```

The app runs at `http://localhost:3000`

---

## Production Deployment

### Vercel

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel
```

Set environment variables in the Vercel dashboard.

### Docker

```bash
# Build image
docker build -t studyos .

# Run container
docker run -p 3000:3000 --env-file .env.local studyos
```

### Docker Compose

```bash
docker-compose up -d
```

---

## Screenshots

Screenshots will be added after the UI is finalized for v1.0 release.

---

## Roadmap

### Completed
- [x] Document processing pipeline (PDF, DOCX, TXT, URL)
- [x] RAG chat with citations
- [x] Knowledge graph visualization
- [x] SM-2 spaced repetition flashcards
- [x] AI study planner
- [x] Analytics dashboard
- [x] Weakness detection
- [x] Multi-provider AI support
- [x] Rate limiting and security headers

### Planned
- [ ] Collaborative study groups
- [ ] Export to Anki format
- [ ] Mobile application
- [ ] Audio/video content support
- [ ] Study session reminders
- [ ] Public material sharing
- [ ] API for third-party integrations

---

## Challenges Solved

### Semantic Chunking
Standard text splitting breaks context. I implemented semantic chunking that respects document structure, keeping sections and paragraphs intact for better retrieval quality.

### Hybrid Search
Pure vector search misses exact matches. Pure keyword search misses semantics. StudyOS combines both with reciprocal rank fusion for optimal results.

### Token Budget Management
LLM context windows are limited. The system dynamically selects chunks that maximize relevance while staying within token budgets.

### Provider Abstraction
Switching between OpenAI, Anthropic, and Google required a unified interface. The provider factory pattern makes the AI layer pluggable and resilient.

### SM-2 Implementation
The SuperMemo 2 algorithm needed careful implementation to handle edge cases in interval calculations and ease factor adjustments.

---

## Security

- Row-Level Security (RLS) on all database tables
- Input validation with Zod on all API routes
- Rate limiting to prevent abuse
- Security headers (HSTS, CSP, X-Frame-Options)
- File upload signature validation
- No sensitive data in client bundles
- Authentication required for all protected routes

---

## Performance

- Dynamic imports for heavy dependencies
- Memoization of expensive computations
- Parallel database queries where possible
- Streaming responses for chat
- Optimized bundle splitting
- Edge-compatible middleware

---

## License

MIT License. See [LICENSE](LICENSE) for details.

---

## Contact

**Prakash Sanjay Palani**

- GitHub: [@Sanjay7127](https://github.com/Sanjay7127)

For bugs and feature requests, open an issue on GitHub.

---

## About the Developer

I'm **Prakash Sanjay Palani**, an AI & Data Science student and full-stack developer from India.

I designed, architected, and implemented StudyOS from the ground up as a way to explore the intersection of modern AI capabilities and practical learning tools. This project represents my approach to building software: start with a real problem, design a clean architecture, and iterate until it works well.

My interests span machine learning, distributed systems, and developer tooling. I enjoy building products that solve problems I personally experience.

This is my flagship open-source project.

---

**If you find StudyOS useful, consider giving it a star.**
