-- RAG (Retrieval-Augmented Generation) Schema
-- Requires pgvector extension for vector similarity search

-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Document chunks table - stores chunked content with metadata
CREATE TABLE IF NOT EXISTS document_chunks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  material_id UUID NOT NULL REFERENCES study_materials(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Chunk content and position
  content TEXT NOT NULL,
  chunk_index INTEGER NOT NULL,
  start_char INTEGER NOT NULL,
  end_char INTEGER NOT NULL,

  -- Metadata for retrieval
  token_count INTEGER,
  section_title TEXT,
  page_number INTEGER,

  -- Processing status
  embedding_status TEXT DEFAULT 'pending' CHECK (embedding_status IN ('pending', 'processing', 'completed', 'failed')),

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(material_id, chunk_index)
);

-- Embeddings table - stores vector embeddings for chunks
CREATE TABLE IF NOT EXISTS embeddings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chunk_id UUID NOT NULL REFERENCES document_chunks(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  material_id UUID NOT NULL REFERENCES study_materials(id) ON DELETE CASCADE,

  -- Vector embedding (OpenAI text-embedding-3-small uses 1536 dimensions)
  embedding vector(1536) NOT NULL,

  -- Embedding model metadata
  model TEXT NOT NULL DEFAULT 'text-embedding-3-small',
  model_version TEXT,

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(chunk_id)
);

-- Retrieval logs - tracks search queries and results for analytics
CREATE TABLE IF NOT EXISTS retrieval_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  material_id UUID REFERENCES study_materials(id) ON DELETE SET NULL,

  -- Query information
  query TEXT NOT NULL,
  query_embedding vector(1536),

  -- Search parameters
  search_type TEXT NOT NULL CHECK (search_type IN ('semantic', 'keyword', 'hybrid')),
  top_k INTEGER NOT NULL DEFAULT 5,
  similarity_threshold REAL,

  -- Results
  retrieved_chunk_ids UUID[],
  similarity_scores REAL[],

  -- Performance metrics
  latency_ms INTEGER,

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Chat sessions for RAG tutor
CREATE TABLE IF NOT EXISTS rag_chat_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  material_id UUID NOT NULL REFERENCES study_materials(id) ON DELETE CASCADE,

  -- Session metadata
  title TEXT,

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Chat messages with source citations
CREATE TABLE IF NOT EXISTS rag_chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES rag_chat_sessions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Message content
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content TEXT NOT NULL,

  -- For assistant messages: source citations
  citations JSONB, -- [{chunk_id, content_preview, confidence, page_number}]
  confidence_score REAL,

  -- Explanation modes
  explanation_mode TEXT CHECK (explanation_mode IN ('standard', 'simple', 'exam_focused')),

  -- Token usage
  prompt_tokens INTEGER,
  completion_tokens INTEGER,

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Embedding cache for frequently used queries
CREATE TABLE IF NOT EXISTS embedding_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Cache key (hash of the text)
  text_hash TEXT NOT NULL UNIQUE,
  text_preview TEXT, -- First 100 chars for debugging

  -- Cached embedding
  embedding vector(1536) NOT NULL,
  model TEXT NOT NULL,

  -- Cache metadata
  hit_count INTEGER DEFAULT 0,
  last_accessed TIMESTAMPTZ DEFAULT NOW(),

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for fast retrieval

-- Vector similarity search index (IVFFlat for approximate nearest neighbor)
CREATE INDEX IF NOT EXISTS embeddings_vector_idx ON embeddings
  USING ivfflat (embedding vector_cosine_ops)
  WITH (lists = 100);

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS document_chunks_material_idx ON document_chunks(material_id);
CREATE INDEX IF NOT EXISTS document_chunks_user_idx ON document_chunks(user_id);
CREATE INDEX IF NOT EXISTS document_chunks_status_idx ON document_chunks(embedding_status);

CREATE INDEX IF NOT EXISTS embeddings_material_idx ON embeddings(material_id);
CREATE INDEX IF NOT EXISTS embeddings_user_idx ON embeddings(user_id);

CREATE INDEX IF NOT EXISTS retrieval_logs_user_idx ON retrieval_logs(user_id);
CREATE INDEX IF NOT EXISTS retrieval_logs_material_idx ON retrieval_logs(material_id);
CREATE INDEX IF NOT EXISTS retrieval_logs_created_idx ON retrieval_logs(created_at DESC);

CREATE INDEX IF NOT EXISTS rag_chat_sessions_user_material_idx ON rag_chat_sessions(user_id, material_id);
CREATE INDEX IF NOT EXISTS rag_chat_messages_session_idx ON rag_chat_messages(session_id);

CREATE INDEX IF NOT EXISTS embedding_cache_text_hash_idx ON embedding_cache(text_hash);
CREATE INDEX IF NOT EXISTS embedding_cache_accessed_idx ON embedding_cache(last_accessed DESC);

-- Full-text search index for hybrid search
CREATE INDEX IF NOT EXISTS document_chunks_content_fts_idx ON document_chunks
  USING gin(to_tsvector('english', content));

-- Row Level Security (RLS) Policies

ALTER TABLE document_chunks ENABLE ROW LEVEL SECURITY;
ALTER TABLE embeddings ENABLE ROW LEVEL SECURITY;
ALTER TABLE retrieval_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE rag_chat_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE rag_chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE embedding_cache ENABLE ROW LEVEL SECURITY;

-- Users can only access their own data
CREATE POLICY "Users can view own chunks" ON document_chunks
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own chunks" ON document_chunks
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own chunks" ON document_chunks
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own chunks" ON document_chunks
  FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Users can view own embeddings" ON embeddings
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own embeddings" ON embeddings
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own embeddings" ON embeddings
  FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Users can view own retrieval logs" ON retrieval_logs
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own retrieval logs" ON retrieval_logs
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view own chat sessions" ON rag_chat_sessions
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own chat sessions" ON rag_chat_sessions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own chat sessions" ON rag_chat_sessions
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own chat sessions" ON rag_chat_sessions
  FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Users can view own chat messages" ON rag_chat_messages
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own chat messages" ON rag_chat_messages
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Embedding cache is shared but read-only for users
CREATE POLICY "Anyone can read embedding cache" ON embedding_cache
  FOR SELECT USING (true);

-- Only service role can write to embedding cache
CREATE POLICY "Service can manage embedding cache" ON embedding_cache
  FOR ALL USING (auth.role() = 'service_role');

-- Functions for vector search

-- Semantic search function
CREATE OR REPLACE FUNCTION search_chunks_semantic(
  query_embedding vector(1536),
  match_user_id UUID,
  match_material_id UUID DEFAULT NULL,
  match_count INT DEFAULT 5,
  match_threshold FLOAT DEFAULT 0.7
)
RETURNS TABLE (
  chunk_id UUID,
  content TEXT,
  similarity FLOAT,
  chunk_index INT,
  section_title TEXT,
  page_number INT
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    dc.id AS chunk_id,
    dc.content,
    1 - (e.embedding <=> query_embedding) AS similarity,
    dc.chunk_index,
    dc.section_title,
    dc.page_number
  FROM embeddings e
  JOIN document_chunks dc ON dc.id = e.chunk_id
  WHERE e.user_id = match_user_id
    AND (match_material_id IS NULL OR e.material_id = match_material_id)
    AND 1 - (e.embedding <=> query_embedding) > match_threshold
  ORDER BY e.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;

-- Keyword search function using full-text search
CREATE OR REPLACE FUNCTION search_chunks_keyword(
  query_text TEXT,
  match_user_id UUID,
  match_material_id UUID DEFAULT NULL,
  match_count INT DEFAULT 5
)
RETURNS TABLE (
  chunk_id UUID,
  content TEXT,
  rank FLOAT,
  chunk_index INT,
  section_title TEXT,
  page_number INT
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    dc.id AS chunk_id,
    dc.content,
    ts_rank(to_tsvector('english', dc.content), plainto_tsquery('english', query_text)) AS rank,
    dc.chunk_index,
    dc.section_title,
    dc.page_number
  FROM document_chunks dc
  WHERE dc.user_id = match_user_id
    AND (match_material_id IS NULL OR dc.material_id = match_material_id)
    AND to_tsvector('english', dc.content) @@ plainto_tsquery('english', query_text)
  ORDER BY rank DESC
  LIMIT match_count;
END;
$$;

-- Hybrid search combining semantic and keyword search
CREATE OR REPLACE FUNCTION search_chunks_hybrid(
  query_embedding vector(1536),
  query_text TEXT,
  match_user_id UUID,
  match_material_id UUID DEFAULT NULL,
  match_count INT DEFAULT 5,
  semantic_weight FLOAT DEFAULT 0.7,
  keyword_weight FLOAT DEFAULT 0.3
)
RETURNS TABLE (
  chunk_id UUID,
  content TEXT,
  combined_score FLOAT,
  semantic_score FLOAT,
  keyword_score FLOAT,
  chunk_index INT,
  section_title TEXT,
  page_number INT
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  WITH semantic_results AS (
    SELECT
      dc.id,
      dc.content,
      1 - (e.embedding <=> query_embedding) AS score,
      dc.chunk_index,
      dc.section_title,
      dc.page_number
    FROM embeddings e
    JOIN document_chunks dc ON dc.id = e.chunk_id
    WHERE e.user_id = match_user_id
      AND (match_material_id IS NULL OR e.material_id = match_material_id)
  ),
  keyword_results AS (
    SELECT
      dc.id,
      ts_rank(to_tsvector('english', dc.content), plainto_tsquery('english', query_text)) AS score
    FROM document_chunks dc
    WHERE dc.user_id = match_user_id
      AND (match_material_id IS NULL OR dc.material_id = match_material_id)
  ),
  combined AS (
    SELECT
      s.id AS chunk_id,
      s.content,
      (COALESCE(s.score, 0) * semantic_weight + COALESCE(k.score, 0) * keyword_weight) AS combined_score,
      COALESCE(s.score, 0) AS semantic_score,
      COALESCE(k.score, 0) AS keyword_score,
      s.chunk_index,
      s.section_title,
      s.page_number
    FROM semantic_results s
    LEFT JOIN keyword_results k ON k.id = s.id
  )
  SELECT * FROM combined
  ORDER BY combined_score DESC
  LIMIT match_count;
END;
$$;

-- Trigger to update timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_document_chunks_updated_at
  BEFORE UPDATE ON document_chunks
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_rag_chat_sessions_updated_at
  BEFORE UPDATE ON rag_chat_sessions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Cleanup old embedding cache entries (can be run periodically)
CREATE OR REPLACE FUNCTION cleanup_embedding_cache(max_age_days INT DEFAULT 30)
RETURNS INT
LANGUAGE plpgsql
AS $$
DECLARE
  deleted_count INT;
BEGIN
  DELETE FROM embedding_cache
  WHERE last_accessed < NOW() - (max_age_days || ' days')::INTERVAL
    AND hit_count < 10;

  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$$;
