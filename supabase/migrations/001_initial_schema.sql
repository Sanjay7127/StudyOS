-- StudyOS Initial Schema Migration
-- Run this in Supabase SQL Editor after creating your project
-- Order: 1. Extensions 2. Schema 3. RAG 4. Learning 5. Agents

-- ============================================================================
-- EXTENSIONS
-- ============================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "vector";

-- ============================================================================
-- INCLUDE SCHEMA FILES IN ORDER:
-- 1. supabase/schema.sql
-- 2. supabase/schema-rag.sql
-- 3. supabase/schema-learning.sql
-- 4. supabase/schema-agents.sql
-- ============================================================================

-- Note: Copy and paste the contents of each schema file in the Supabase SQL Editor
-- Or run them individually in order.

-- After running all schemas, verify with:
-- SELECT table_name FROM information_schema.tables WHERE table_schema = 'public';

-- Expected tables:
-- - profiles
-- - study_materials
-- - quizzes
-- - questions
-- - learning_progress
-- - agent_runs
-- - document_chunks
-- - knowledge_graphs
-- - flashcard_decks
-- - flashcards
-- - review_sessions
-- - study_sessions
-- - analytics_events
-- - workflow_runs
-- - workflow_steps
