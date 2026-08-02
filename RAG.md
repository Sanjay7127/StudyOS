# RAG Pipeline Documentation

The Retrieval-Augmented Generation (RAG) pipeline powers the AI tutoring features, enabling contextual question answering with source citations.

## Pipeline Overview

```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   Extract   │ ─▶ │   Chunk     │ ─▶ │   Embed     │ ─▶ │   Store     │
│   Text      │    │   Text      │    │   Vectors   │    │   DB        │
└─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘
                                                              │
┌─────────────┐    ┌─────────────┐    ┌─────────────┐        │
│  Generate   │ ◀─ │   Rerank    │ ◀─ │   Search    │ ◀──────┘
│  Answer     │    │   Results   │    │   Similar   │
└─────────────┘    └─────────────┘    └─────────────┘
```

## Document Processing

### Text Extraction

Located in `src/lib/rag/extractors/`

**PDF Extraction** (`pdf.ts`)
- Uses `pdf-parse` for text extraction
- Preserves page numbers for citations
- Handles multi-column layouts

**DOCX Extraction** (`docx.ts`)
- Uses `mammoth` for Word documents
- Extracts headings, paragraphs, lists
- Preserves document structure

**Plain Text** (`text.ts`)
- Direct text processing
- Markdown support

**URL Extraction** (`url.ts`)
- Web page scraping with `cheerio`
- YouTube transcript extraction
- Content cleanup and formatting

### Text Chunking

Located in `src/lib/rag/chunking/`

**Semantic Chunking Strategy:**
1. Split on paragraph boundaries
2. Respect sentence boundaries
3. Target chunk size: 500-1000 tokens
4. Overlap: 100 tokens for context

```typescript
interface ChunkConfig {
  targetSize: number;    // Target tokens per chunk
  maxSize: number;       // Maximum chunk size
  minSize: number;       // Minimum chunk size
  overlap: number;       // Token overlap between chunks
}
```

### Embedding Generation

Located in `src/lib/rag/embeddings/`

**Supported Models:**
- OpenAI: `text-embedding-3-small` (1536 dimensions)
- OpenAI: `text-embedding-3-large` (3072 dimensions)
- Ollama: Local embedding models

**Batch Processing:**
- Parallel embedding generation
- Automatic retry with backoff
- Progress tracking

## Retrieval

### Vector Search

Uses pgvector for similarity search:

```sql
SELECT id, content,
       1 - (embedding <=> query_embedding) as similarity
FROM document_chunks
WHERE material_id = $1
ORDER BY embedding <=> query_embedding
LIMIT 10;
```

**Distance Metrics:**
- Cosine similarity (default)
- L2 distance (optional)

### Reranking

After initial retrieval, results are reranked using:

1. **Semantic Relevance**: Query-document similarity
2. **Position Weight**: Earlier chunks get slight boost
3. **Diversity**: Avoid redundant chunks
4. **Recency**: Recent materials slightly preferred

```typescript
interface RerankConfig {
  topK: number;           // Final number of chunks
  diversityWeight: number; // Diversity factor
  positionWeight: number;  // Position bias
}
```

## Answer Generation

### Prompt Engineering

The system prompt instructs the AI to:
1. Answer based ONLY on provided context
2. Cite sources using [1], [2] notation
3. Admit uncertainty when context is insufficient
4. Match the user's language

**Explanation Modes:**

| Mode | Description |
|------|-------------|
| `standard` | Balanced explanation |
| `simple` | Simplified, beginner-friendly |
| `exam_focused` | Key points for exam prep |

### Streaming

Supports streaming responses for better UX:

```typescript
const stream = streamRAGAnswer(query, context, options);
for await (const chunk of stream) {
  // chunk.type: 'citations' | 'content' | 'done' | 'error'
}
```

### Citation Format

```json
{
  "content": "The mitochondria is the powerhouse of the cell.",
  "chunkId": "uuid",
  "relevanceScore": 0.95,
  "pageNumber": 12
}
```

## Configuration

### Environment Variables

```env
# Embedding model
AI_EMBEDDING_MODEL=text-embedding-3-small

# Chunk settings (optional)
RAG_CHUNK_SIZE=800
RAG_CHUNK_OVERLAP=100

# Retrieval settings (optional)
RAG_TOP_K=10
RAG_SIMILARITY_THRESHOLD=0.7
```

### Runtime Configuration

```typescript
const options: RAGOptions = {
  topK: 10,                    // Chunks to retrieve
  similarityThreshold: 0.7,   // Minimum similarity
  rerank: true,               // Enable reranking
  explanationMode: 'standard',
  maxTokens: 1000,            // Response length
};
```

## Performance Optimization

### Indexing

pgvector index for fast similarity search:

```sql
CREATE INDEX ON document_chunks
USING ivfflat (embedding vector_cosine_ops)
WITH (lists = 100);
```

### Caching

- Query embeddings cached per session
- Frequent queries cached with TTL
- Chunk metadata cached in memory

### Batching

- Embedding generation batched (10 chunks)
- Database operations batched
- Progress callbacks for large documents

## Error Handling

### Graceful Degradation

1. If AI provider fails, try fallback provider
2. If embedding fails, queue for retry
3. If search fails, return cached results if available

### Logging

All operations logged with context:

```typescript
logger.info('RAG query executed', {
  materialId,
  chunksRetrieved: 10,
  topSimilarity: 0.95,
  responseTokens: 500
});
```

## Metrics

Track RAG performance:

- **Retrieval Latency**: Time to search and rerank
- **Generation Latency**: Time for AI response
- **Relevance Scores**: Average similarity scores
- **Token Usage**: Prompt and completion tokens
- **Cache Hit Rate**: Query cache effectiveness

## Best Practices

### Document Quality

1. Clean, well-formatted documents work best
2. Remove headers/footers before processing
3. Ensure text is OCR'd for scanned PDFs

### Query Optimization

1. Specific questions yield better results
2. Include context in complex queries
3. Use conversation history for follow-ups

### Chunk Quality

1. Keep related concepts together
2. Avoid splitting mid-sentence
3. Include enough context in each chunk
