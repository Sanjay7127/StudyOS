-- ============================================================================
-- StudyOS Personalized Learning Intelligence Schema
-- Phase 5: Knowledge Graph, Weakness Detection, Study Planner, Analytics
-- ============================================================================

-- ============================================================================
-- ENUMS
-- ============================================================================

-- Knowledge node types
DO $$ BEGIN
    CREATE TYPE knowledge_node_type AS ENUM ('concept', 'definition', 'formula', 'topic');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Knowledge edge relationships
DO $$ BEGIN
    CREATE TYPE knowledge_relationship AS ENUM ('prerequisite', 'related', 'depends_on', 'part_of');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Weakness types
DO $$ BEGIN
    CREATE TYPE weakness_type AS ENUM ('incorrect_answer', 'low_confidence', 'slow_response', 'frequent_search');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Study activity types
DO $$ BEGIN
    CREATE TYPE study_activity_type AS ENUM ('quiz', 'flashcard', 'chat', 'reading', 'review');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Task types
DO $$ BEGIN
    CREATE TYPE task_type AS ENUM ('learn', 'review', 'quiz', 'flashcard', 'practice');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Task priority
DO $$ BEGIN
    CREATE TYPE task_priority AS ENUM ('high', 'medium', 'low');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Task status
DO $$ BEGIN
    CREATE TYPE task_status AS ENUM ('pending', 'in_progress', 'completed', 'skipped');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Revision frequency
DO $$ BEGIN
    CREATE TYPE revision_frequency AS ENUM ('daily', 'every_2_days', 'weekly');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Recommendation types
DO $$ BEGIN
    CREATE TYPE recommendation_type AS ENUM ('study_next', 'revise', 'take_quiz', 'review_weakness');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- ============================================================================
-- KNOWLEDGE GRAPH TABLES
-- ============================================================================

-- Knowledge Graph Nodes
CREATE TABLE IF NOT EXISTS knowledge_nodes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    material_id UUID REFERENCES study_materials(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    type knowledge_node_type NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    importance_score DECIMAL(3,2) DEFAULT 0.50 CHECK (importance_score >= 0 AND importance_score <= 1),
    mastery_level DECIMAL(3,2) DEFAULT 0.00 CHECK (mastery_level >= 0 AND mastery_level <= 1),
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Knowledge Graph Edges
CREATE TABLE IF NOT EXISTS knowledge_edges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    source_node_id UUID NOT NULL REFERENCES knowledge_nodes(id) ON DELETE CASCADE,
    target_node_id UUID NOT NULL REFERENCES knowledge_nodes(id) ON DELETE CASCADE,
    relationship knowledge_relationship NOT NULL,
    strength DECIMAL(3,2) DEFAULT 0.50 CHECK (strength >= 0 AND strength <= 1),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(source_node_id, target_node_id, relationship)
);

-- ============================================================================
-- WEAKNESS TRACKING
-- ============================================================================

-- User Weaknesses
CREATE TABLE IF NOT EXISTS user_weaknesses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    node_id UUID REFERENCES knowledge_nodes(id) ON DELETE SET NULL,
    material_id UUID REFERENCES study_materials(id) ON DELETE CASCADE,
    concept TEXT NOT NULL,
    weakness_type weakness_type NOT NULL,
    frequency INTEGER DEFAULT 1,
    severity DECIMAL(3,2) DEFAULT 0.50 CHECK (severity >= 0 AND severity <= 1),
    last_occurred TIMESTAMPTZ DEFAULT NOW(),
    resolved BOOLEAN DEFAULT false,
    resolved_at TIMESTAMPTZ,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- STUDY SESSIONS & TIME TRACKING
-- ============================================================================

-- Study Sessions
CREATE TABLE IF NOT EXISTS study_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    material_id UUID REFERENCES study_materials(id) ON DELETE SET NULL,
    activity_type study_activity_type NOT NULL,
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    ended_at TIMESTAMPTZ,
    duration_seconds INTEGER,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- STUDY PLANNER
-- ============================================================================

-- Study Tasks (Daily planner)
CREATE TABLE IF NOT EXISTS study_tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    material_id UUID REFERENCES study_materials(id) ON DELETE SET NULL,
    node_id UUID REFERENCES knowledge_nodes(id) ON DELETE SET NULL,
    task_type task_type NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    scheduled_date DATE NOT NULL,
    scheduled_time TIME,
    duration_minutes INTEGER DEFAULT 30,
    priority task_priority DEFAULT 'medium',
    status task_status DEFAULT 'pending',
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- User Study Preferences
CREATE TABLE IF NOT EXISTS study_preferences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    available_hours_per_day DECIMAL(3,1) DEFAULT 2.0 CHECK (available_hours_per_day >= 0 AND available_hours_per_day <= 24),
    preferred_study_times JSONB DEFAULT '["morning", "evening"]'::jsonb,
    exam_date DATE,
    revision_frequency revision_frequency DEFAULT 'every_2_days',
    focus_areas JSONB DEFAULT '[]'::jsonb,
    notification_enabled BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- LEARNING ANALYTICS
-- ============================================================================

-- Daily Learning Analytics (aggregated)
CREATE TABLE IF NOT EXISTS learning_analytics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    study_time_minutes INTEGER DEFAULT 0,
    questions_answered INTEGER DEFAULT 0,
    correct_answers INTEGER DEFAULT 0,
    flashcards_reviewed INTEGER DEFAULT 0,
    flashcards_correct INTEGER DEFAULT 0,
    chat_messages INTEGER DEFAULT 0,
    topics_studied JSONB DEFAULT '[]'::jsonb,
    mastery_changes JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, date)
);

-- ============================================================================
-- AI RECOMMENDATIONS
-- ============================================================================

-- AI-Generated Recommendations
CREATE TABLE IF NOT EXISTS ai_recommendations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    type recommendation_type NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    priority DECIMAL(3,2) DEFAULT 0.50 CHECK (priority >= 0 AND priority <= 1),
    material_id UUID REFERENCES study_materials(id) ON DELETE CASCADE,
    node_id UUID REFERENCES knowledge_nodes(id) ON DELETE SET NULL,
    metadata JSONB DEFAULT '{}'::jsonb,
    expires_at TIMESTAMPTZ,
    acted_on BOOLEAN DEFAULT false,
    acted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- EXTEND EXISTING TABLES
-- ============================================================================

-- Add columns to flashcards for enhanced tracking
ALTER TABLE flashcards
    ADD COLUMN IF NOT EXISTS node_id UUID REFERENCES knowledge_nodes(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS retention_score DECIMAL(3,2) DEFAULT 0.00 CHECK (retention_score >= 0 AND retention_score <= 1),
    ADD COLUMN IF NOT EXISTS total_reviews INTEGER DEFAULT 0,
    ADD COLUMN IF NOT EXISTS correct_reviews INTEGER DEFAULT 0;

-- Add columns to quiz_attempts for detailed tracking
ALTER TABLE quiz_attempts
    ADD COLUMN IF NOT EXISTS concepts_tested JSONB DEFAULT '[]'::jsonb,
    ADD COLUMN IF NOT EXISTS time_per_question JSONB DEFAULT '[]'::jsonb;

-- ============================================================================
-- INDEXES
-- ============================================================================

-- Knowledge nodes indexes
CREATE INDEX IF NOT EXISTS idx_knowledge_nodes_user_id ON knowledge_nodes(user_id);
CREATE INDEX IF NOT EXISTS idx_knowledge_nodes_material_id ON knowledge_nodes(material_id);
CREATE INDEX IF NOT EXISTS idx_knowledge_nodes_type ON knowledge_nodes(type);
CREATE INDEX IF NOT EXISTS idx_knowledge_nodes_mastery ON knowledge_nodes(user_id, mastery_level);

-- Knowledge edges indexes
CREATE INDEX IF NOT EXISTS idx_knowledge_edges_user_id ON knowledge_edges(user_id);
CREATE INDEX IF NOT EXISTS idx_knowledge_edges_source ON knowledge_edges(source_node_id);
CREATE INDEX IF NOT EXISTS idx_knowledge_edges_target ON knowledge_edges(target_node_id);

-- Weaknesses indexes
CREATE INDEX IF NOT EXISTS idx_user_weaknesses_user_id ON user_weaknesses(user_id);
CREATE INDEX IF NOT EXISTS idx_user_weaknesses_resolved ON user_weaknesses(user_id, resolved);
CREATE INDEX IF NOT EXISTS idx_user_weaknesses_severity ON user_weaknesses(user_id, severity DESC);

-- Study sessions indexes
CREATE INDEX IF NOT EXISTS idx_study_sessions_user_id ON study_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_study_sessions_started_at ON study_sessions(user_id, started_at DESC);

-- Study tasks indexes
CREATE INDEX IF NOT EXISTS idx_study_tasks_user_id ON study_tasks(user_id);
CREATE INDEX IF NOT EXISTS idx_study_tasks_scheduled ON study_tasks(user_id, scheduled_date);
CREATE INDEX IF NOT EXISTS idx_study_tasks_status ON study_tasks(user_id, status);

-- Analytics indexes
CREATE INDEX IF NOT EXISTS idx_learning_analytics_user_id ON learning_analytics(user_id);
CREATE INDEX IF NOT EXISTS idx_learning_analytics_date ON learning_analytics(user_id, date DESC);

-- Recommendations indexes
CREATE INDEX IF NOT EXISTS idx_ai_recommendations_user_id ON ai_recommendations(user_id);
CREATE INDEX IF NOT EXISTS idx_ai_recommendations_active ON ai_recommendations(user_id, acted_on, expires_at);
CREATE INDEX IF NOT EXISTS idx_ai_recommendations_priority ON ai_recommendations(user_id, priority DESC);

-- Flashcard enhancements indexes
CREATE INDEX IF NOT EXISTS idx_flashcards_node_id ON flashcards(node_id);
CREATE INDEX IF NOT EXISTS idx_flashcards_retention ON flashcards(user_id, retention_score);

-- ============================================================================
-- AUTO-UPDATE TRIGGERS
-- ============================================================================

-- Apply updated_at trigger to new tables
CREATE TRIGGER update_knowledge_nodes_updated_at
    BEFORE UPDATE ON knowledge_nodes
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_weaknesses_updated_at
    BEFORE UPDATE ON user_weaknesses
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_study_tasks_updated_at
    BEFORE UPDATE ON study_tasks
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_study_preferences_updated_at
    BEFORE UPDATE ON study_preferences
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_learning_analytics_updated_at
    BEFORE UPDATE ON learning_analytics
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- ROW LEVEL SECURITY POLICIES
-- ============================================================================

-- Enable RLS on all new tables
ALTER TABLE knowledge_nodes ENABLE ROW LEVEL SECURITY;
ALTER TABLE knowledge_edges ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_weaknesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE study_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE study_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE study_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE learning_analytics ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_recommendations ENABLE ROW LEVEL SECURITY;

-- Knowledge Nodes Policies
CREATE POLICY "Users can view their own knowledge nodes"
    ON knowledge_nodes FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own knowledge nodes"
    ON knowledge_nodes FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own knowledge nodes"
    ON knowledge_nodes FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own knowledge nodes"
    ON knowledge_nodes FOR DELETE
    USING (auth.uid() = user_id);

-- Knowledge Edges Policies
CREATE POLICY "Users can view their own knowledge edges"
    ON knowledge_edges FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own knowledge edges"
    ON knowledge_edges FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own knowledge edges"
    ON knowledge_edges FOR DELETE
    USING (auth.uid() = user_id);

-- User Weaknesses Policies
CREATE POLICY "Users can view their own weaknesses"
    ON user_weaknesses FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own weaknesses"
    ON user_weaknesses FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own weaknesses"
    ON user_weaknesses FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own weaknesses"
    ON user_weaknesses FOR DELETE
    USING (auth.uid() = user_id);

-- Study Sessions Policies
CREATE POLICY "Users can view their own study sessions"
    ON study_sessions FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own study sessions"
    ON study_sessions FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own study sessions"
    ON study_sessions FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- Study Tasks Policies
CREATE POLICY "Users can view their own study tasks"
    ON study_tasks FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own study tasks"
    ON study_tasks FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own study tasks"
    ON study_tasks FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own study tasks"
    ON study_tasks FOR DELETE
    USING (auth.uid() = user_id);

-- Study Preferences Policies
CREATE POLICY "Users can view their own preferences"
    ON study_preferences FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own preferences"
    ON study_preferences FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own preferences"
    ON study_preferences FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- Learning Analytics Policies
CREATE POLICY "Users can view their own analytics"
    ON learning_analytics FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own analytics"
    ON learning_analytics FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own analytics"
    ON learning_analytics FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- AI Recommendations Policies
CREATE POLICY "Users can view their own recommendations"
    ON ai_recommendations FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own recommendations"
    ON ai_recommendations FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own recommendations"
    ON ai_recommendations FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own recommendations"
    ON ai_recommendations FOR DELETE
    USING (auth.uid() = user_id);

-- ============================================================================
-- HELPER FUNCTIONS
-- ============================================================================

-- Function to get nodes with low mastery (weak areas)
CREATE OR REPLACE FUNCTION get_weak_nodes(
    p_user_id UUID,
    p_threshold DECIMAL DEFAULT 0.5,
    p_limit INTEGER DEFAULT 10
)
RETURNS TABLE (
    node_id UUID,
    node_name TEXT,
    node_type knowledge_node_type,
    mastery_level DECIMAL,
    material_id UUID
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        kn.id,
        kn.name,
        kn.type,
        kn.mastery_level,
        kn.material_id
    FROM knowledge_nodes kn
    WHERE kn.user_id = p_user_id
    AND kn.mastery_level < p_threshold
    ORDER BY kn.mastery_level ASC, kn.importance_score DESC
    LIMIT p_limit;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get flashcards due for review
CREATE OR REPLACE FUNCTION get_due_flashcards(
    p_user_id UUID,
    p_limit INTEGER DEFAULT 20
)
RETURNS TABLE (
    card_id UUID,
    deck_id UUID,
    front TEXT,
    back TEXT,
    ease_factor DECIMAL,
    interval_days INTEGER,
    repetitions INTEGER,
    last_reviewed_at TIMESTAMPTZ
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        f.id,
        f.deck_id,
        f.front,
        f.back,
        f.ease_factor,
        f.interval_days,
        f.repetitions,
        f.last_reviewed_at
    FROM flashcards f
    WHERE f.user_id = p_user_id
    AND (
        f.next_review_at IS NULL
        OR f.next_review_at <= NOW()
    )
    ORDER BY
        f.next_review_at ASC NULLS FIRST,
        f.ease_factor ASC
    LIMIT p_limit;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to calculate user's current streak
CREATE OR REPLACE FUNCTION get_study_streak(p_user_id UUID)
RETURNS INTEGER AS $$
DECLARE
    streak INTEGER := 0;
    check_date DATE := CURRENT_DATE;
    has_activity BOOLEAN;
BEGIN
    LOOP
        SELECT EXISTS(
            SELECT 1 FROM learning_analytics
            WHERE user_id = p_user_id
            AND date = check_date
            AND study_time_minutes > 0
        ) INTO has_activity;

        IF has_activity THEN
            streak := streak + 1;
            check_date := check_date - INTERVAL '1 day';
        ELSE
            -- Allow skipping today if no activity yet
            IF check_date = CURRENT_DATE THEN
                check_date := check_date - INTERVAL '1 day';
            ELSE
                EXIT;
            END IF;
        END IF;

        -- Safety limit
        IF streak > 365 THEN
            EXIT;
        END IF;
    END LOOP;

    RETURN streak;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to aggregate daily analytics
CREATE OR REPLACE FUNCTION aggregate_daily_analytics(
    p_user_id UUID,
    p_date DATE DEFAULT CURRENT_DATE
)
RETURNS VOID AS $$
DECLARE
    v_study_time INTEGER;
    v_questions INTEGER;
    v_correct INTEGER;
    v_flashcards INTEGER;
    v_flashcards_correct INTEGER;
    v_chat_messages INTEGER;
BEGIN
    -- Calculate study time from sessions
    SELECT COALESCE(SUM(duration_seconds) / 60, 0)
    INTO v_study_time
    FROM study_sessions
    WHERE user_id = p_user_id
    AND DATE(started_at) = p_date;

    -- Calculate quiz stats from quiz_attempts
    SELECT
        COALESCE(SUM(JSONB_ARRAY_LENGTH(answers)), 0),
        COALESCE(SUM(correct_count), 0)
    INTO v_questions, v_correct
    FROM quiz_attempts
    WHERE user_id = p_user_id
    AND DATE(started_at) = p_date;

    -- Calculate flashcard stats
    SELECT
        COUNT(*),
        COUNT(*) FILTER (WHERE ease_factor >= 2.5)
    INTO v_flashcards, v_flashcards_correct
    FROM flashcards
    WHERE user_id = p_user_id
    AND DATE(last_reviewed_at) = p_date;

    -- Calculate chat messages
    SELECT COUNT(*)
    INTO v_chat_messages
    FROM rag_chat_messages
    WHERE user_id = p_user_id
    AND role = 'user'
    AND DATE(created_at) = p_date;

    -- Upsert analytics record
    INSERT INTO learning_analytics (
        user_id,
        date,
        study_time_minutes,
        questions_answered,
        correct_answers,
        flashcards_reviewed,
        flashcards_correct,
        chat_messages
    ) VALUES (
        p_user_id,
        p_date,
        v_study_time,
        v_questions,
        v_correct,
        v_flashcards,
        v_flashcards_correct,
        v_chat_messages
    )
    ON CONFLICT (user_id, date)
    DO UPDATE SET
        study_time_minutes = EXCLUDED.study_time_minutes,
        questions_answered = EXCLUDED.questions_answered,
        correct_answers = EXCLUDED.correct_answers,
        flashcards_reviewed = EXCLUDED.flashcards_reviewed,
        flashcards_correct = EXCLUDED.flashcards_correct,
        chat_messages = EXCLUDED.chat_messages,
        updated_at = NOW();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
