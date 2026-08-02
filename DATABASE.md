# Database Schema

StudyOS uses Supabase (PostgreSQL) with pgvector for vector similarity search.

## Core Tables

### `study_materials`

Stores uploaded documents and URLs.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid | Primary key |
| user_id | uuid | Owner (references auth.users) |
| title | text | Material title |
| source_type | text | 'pdf', 'docx', 'txt', 'url', 'youtube' |
| source_url | text | Original URL (if applicable) |
| file_name | text | Original filename |
| file_size | integer | File size in bytes |
| mime_type | text | MIME type |
| word_count | integer | Extracted word count |
| processing_status | text | 'pending', 'processing', 'ready', 'failed' |
| created_at | timestamp | Creation time |
| updated_at | timestamp | Last update |

### `document_chunks`

Stores chunked text with embeddings.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid | Primary key |
| material_id | uuid | References study_materials |
| content | text | Chunk text content |
| chunk_index | integer | Position in document |
| token_count | integer | Token count |
| embedding | vector(1536) | OpenAI embedding vector |
| embedding_status | text | 'pending', 'completed', 'failed' |
| metadata | jsonb | Additional metadata |
| created_at | timestamp | Creation time |

### `rag_chat_sessions`

Stores conversation sessions.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid | Primary key |
| user_id | uuid | References auth.users |
| material_id | uuid | References study_materials |
| title | text | Session title |
| created_at | timestamp | Creation time |
| updated_at | timestamp | Last message time |

### `rag_chat_messages`

Stores individual chat messages.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid | Primary key |
| session_id | uuid | References rag_chat_sessions |
| user_id | uuid | References auth.users |
| role | text | 'user' or 'assistant' |
| content | text | Message content |
| citations | jsonb | Source citations |
| confidence_score | numeric | Response confidence |
| explanation_mode | text | 'standard', 'simple', 'exam_focused' |
| prompt_tokens | integer | Tokens used for prompt |
| completion_tokens | integer | Tokens used for completion |
| created_at | timestamp | Message time |

## Learning Tables

### `flashcards`

SM-2 spaced repetition flashcards.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid | Primary key |
| user_id | uuid | References auth.users |
| material_id | uuid | References study_materials |
| deck_id | uuid | Optional deck grouping |
| front | text | Question/prompt |
| back | text | Answer |
| topic | text | Topic category |
| difficulty | text | 'easy', 'medium', 'hard' |
| hints | text[] | Optional hints |
| ease_factor | numeric | SM-2 ease factor (default 2.5) |
| interval_days | integer | Days until next review |
| repetitions | integer | Successful review count |
| next_review_at | timestamp | Next scheduled review |
| last_reviewed_at | timestamp | Last review time |
| total_reviews | integer | Total review count |
| correct_reviews | integer | Correct review count |
| retention_score | numeric | Calculated retention rate |
| created_at | timestamp | Creation time |

### `knowledge_nodes`

Knowledge graph nodes (concepts).

| Column | Type | Description |
|--------|------|-------------|
| id | uuid | Primary key |
| user_id | uuid | References auth.users |
| material_id | uuid | References study_materials |
| type | text | 'concept', 'definition', 'formula', 'topic' |
| name | text | Node name |
| description | text | Node description |
| importance_score | numeric | Importance (0-1) |
| mastery_level | numeric | User mastery (0-1) |
| created_at | timestamp | Creation time |
| updated_at | timestamp | Last update |

### `knowledge_edges`

Knowledge graph edges (relationships).

| Column | Type | Description |
|--------|------|-------------|
| id | uuid | Primary key |
| source_node_id | uuid | References knowledge_nodes |
| target_node_id | uuid | References knowledge_nodes |
| relationship | text | Relationship type |
| strength | numeric | Edge weight (0-1) |
| created_at | timestamp | Creation time |

### `study_tasks`

AI-generated study tasks.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid | Primary key |
| user_id | uuid | References auth.users |
| material_id | uuid | Optional material reference |
| date | date | Scheduled date |
| type | text | Task type |
| title | text | Task title |
| description | text | Task description |
| priority | text | 'high', 'medium', 'low' |
| estimated_minutes | integer | Estimated duration |
| status | text | 'pending', 'in_progress', 'completed', 'skipped' |
| completed_at | timestamp | Completion time |
| created_at | timestamp | Creation time |

### `study_preferences`

User study preferences.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid | Primary key |
| user_id | uuid | References auth.users (unique) |
| available_hours_per_day | numeric | Daily study hours |
| preferred_study_times | text[] | Preferred times |
| exam_date | date | Upcoming exam date |
| revision_frequency | text | 'daily', 'every_2_days', 'weekly' |
| notification_enabled | boolean | Enable notifications |
| created_at | timestamp | Creation time |
| updated_at | timestamp | Last update |

### `weaknesses`

Detected learning weaknesses.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid | Primary key |
| user_id | uuid | References auth.users |
| material_id | uuid | References study_materials |
| topic | text | Weak topic |
| description | text | Weakness description |
| severity | text | 'low', 'medium', 'high' |
| detection_source | text | 'quiz', 'chat', 'flashcard' |
| resolved | boolean | Resolution status |
| resolved_at | timestamp | Resolution time |
| created_at | timestamp | Detection time |

### `recommendations`

AI-generated study recommendations.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid | Primary key |
| user_id | uuid | References auth.users |
| type | text | Recommendation type |
| priority | text | 'high', 'medium', 'low' |
| title | text | Recommendation title |
| description | text | Action description |
| action_type | text | Suggested action |
| action_data | jsonb | Action parameters |
| acted_on | boolean | User acted on this |
| expires_at | timestamp | Expiration time |
| created_at | timestamp | Creation time |

## Analytics Tables

### `learning_progress`

User learning progress.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid | Primary key |
| user_id | uuid | References auth.users (unique) |
| xp | integer | Experience points |
| level | integer | Current level |
| streak | integer | Current streak days |
| completed_quizzes | integer | Total quizzes completed |
| average_score | numeric | Average quiz score |
| created_at | timestamp | Creation time |
| updated_at | timestamp | Last update |

### `study_sessions`

Study session tracking.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid | Primary key |
| user_id | uuid | References auth.users |
| material_id | uuid | Optional material reference |
| activity_type | text | 'quiz', 'flashcard', 'chat', 'reading' |
| started_at | timestamp | Session start |
| ended_at | timestamp | Session end |
| duration_seconds | integer | Session duration |
| metadata | jsonb | Session metadata |

## Indexes

```sql
-- Vector similarity search
CREATE INDEX ON document_chunks USING ivfflat (embedding vector_cosine_ops);

-- Performance indexes
CREATE INDEX ON document_chunks(material_id);
CREATE INDEX ON flashcards(user_id, next_review_at);
CREATE INDEX ON knowledge_nodes(user_id, material_id);
CREATE INDEX ON study_tasks(user_id, date);
CREATE INDEX ON weaknesses(user_id, resolved);
```

## Row-Level Security (RLS)

All tables have RLS policies ensuring users can only access their own data:

```sql
-- Example policy for study_materials
CREATE POLICY "Users can access own materials"
ON study_materials FOR ALL
USING (auth.uid() = user_id);
```
