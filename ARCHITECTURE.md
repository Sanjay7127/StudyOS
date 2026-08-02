# Architecture

## Overview

StudyOS is built on a modern stack designed for scalability, maintainability, and developer experience.

## System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Client (Browser)                          │
│                   Next.js App Router (React)                     │
└─────────────────────────────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│                     Next.js Server (Node.js)                     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │ API Routes   │  │ Server       │  │ Middleware           │  │
│  │              │  │ Components   │  │ (Auth, Rate Limit)   │  │
│  └──────────────┘  └──────────────┘  └──────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                                │
           ┌────────────────────┼────────────────────┐
           ▼                    ▼                    ▼
┌─────────────────┐  ┌─────────────────┐  ┌─────────────────────┐
│   Supabase      │  │   AI Providers  │  │   External APIs     │
│  ┌───────────┐  │  │                 │  │                     │
│  │ PostgreSQL│  │  │  OpenAI         │  │  YouTube API        │
│  │ + pgvector│  │  │  Anthropic      │  │  Web Scraping       │
│  ├───────────┤  │  │  Gemini         │  │                     │
│  │ Auth      │  │  │  Ollama         │  │                     │
│  ├───────────┤  │  │                 │  │                     │
│  │ Storage   │  │  │                 │  │                     │
│  └───────────┘  │  │                 │  │                     │
└─────────────────┘  └─────────────────┘  └─────────────────────┘
```

## Design Principles

### 1. Provider Abstraction

AI functionality is abstracted through a provider interface, allowing seamless switching between OpenAI, Anthropic, Gemini, and Ollama.

```typescript
// src/lib/ai/providers/index.ts
interface AIProvider {
  chat(messages: Message[]): Promise<Response>;
  embed(text: string): Promise<number[]>;
}
```

### 2. RAG Pipeline

The Retrieval-Augmented Generation pipeline follows a modular design:

```
Document → Extract → Chunk → Embed → Store
                                        │
Query → Embed → Search → Rerank → Generate Answer
```

### 3. Learning Algorithms

- **SM-2 Spaced Repetition**: Implements SuperMemo 2 algorithm for flashcard scheduling
- **Knowledge Graph**: Concept mapping with mastery tracking
- **Weakness Detection**: Pattern analysis from quiz/chat performance

### 4. Security Layers

```
Request → Rate Limit → Auth → Validation → Handler → Response
```

## Key Modules

### `/lib/rag`

RAG pipeline implementation:
- `pipeline.ts` - Main processing orchestration
- `extractors/` - PDF, DOCX, TXT, URL extractors
- `chunking/` - Semantic text chunking
- `embeddings/` - Vector embedding generation
- `retrieval/` - Semantic search and reranking
- `generation/` - Answer synthesis with citations

### `/lib/ai`

AI provider abstraction:
- `providers/` - OpenAI, Anthropic, Gemini, Ollama implementations
- `config.ts` - Provider selection and configuration

### `/lib/learning`

Learning intelligence:
- `spaced-repetition/` - SM-2 algorithm
- `knowledge-graph/` - Graph generation and traversal
- `weakness-detection/` - Performance analysis
- `planner/` - AI study scheduling
- `recommendations/` - Personalized suggestions

### `/lib/supabase`

Database access:
- `server.ts` - Server-side client
- `client.ts` - Browser client
- `middleware.ts` - Auth middleware

### `/lib/security`

Security utilities:
- `rate-limit.ts` - In-memory rate limiting
- `file-validation.ts` - File type and signature validation
- `headers.ts` - Security header configuration

### `/lib/validations`

Input validation:
- `schemas/` - Zod schemas for all API routes
- `middleware.ts` - Validation helpers

## Data Flow

### Document Upload Flow

```
1. User uploads file/URL
2. Server validates file type/signature
3. Create material record (processing status)
4. Extract text content
5. Chunk into semantic segments
6. Generate embeddings
7. Store chunks and embeddings
8. Update material status (ready)
```

### Chat Flow

```
1. User sends message
2. Validate and rate limit
3. Generate query embedding
4. Search similar chunks (pgvector)
5. Rerank results for relevance
6. Generate answer with citations
7. Stream response to client
8. Save conversation history
```

### Learning Flow

```
1. User reviews flashcard
2. Submit quality rating (0-5)
3. Calculate SM-2 parameters
4. Update ease factor, interval
5. Schedule next review
6. Update analytics
```

## Database Schema

See [DATABASE.md](./DATABASE.md) for complete schema documentation.

## Deployment Architecture

### Vercel (Recommended)

- Edge functions for API routes
- Static generation for pages
- Automatic scaling

### Docker

- Multi-stage builds for minimal image size
- Health checks included
- Docker Compose for local development

See [DEPLOYMENT.md](./DEPLOYMENT.md) for deployment guides.
