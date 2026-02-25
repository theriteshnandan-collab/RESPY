-- ============================================
-- AUTOCORP Phase 20: The Pulse (Autonomous Goals)
-- Agent Goals & Scheduling System
-- ============================================

-- Enable required extensions (if not already enabled)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- TABLE: agent_goals
-- Persistent objectives that agents pursue autonomously
-- ============================================
CREATE TABLE IF NOT EXISTS agent_goals (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Who owns this goal
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    
    -- Which agent type should execute this
    agent_type TEXT NOT NULL CHECK (agent_type IN ('sales', 'research', 'marketing', 'coder', 'general', 'outreach', 'analyst')),
    
    -- The actual task instruction
    description TEXT NOT NULL,
    
    -- Scheduling
    frequency TEXT NOT NULL CHECK (frequency IN ('hourly', 'daily', 'weekly', 'monthly', 'once')),
    next_run_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_run_at TIMESTAMPTZ,
    
    -- Control
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'completed', 'failed')),
    priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('critical', 'high', 'normal', 'low')),
    
    -- Limits
    max_runs INTEGER DEFAULT NULL, -- NULL = unlimited
    run_count INTEGER NOT NULL DEFAULT 0,
    
    -- Metadata
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================
-- TABLE: goal_runs
-- History of goal executions for auditing
-- ============================================
CREATE TABLE IF NOT EXISTS goal_runs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    goal_id UUID NOT NULL REFERENCES agent_goals(id) ON DELETE CASCADE,
    task_id TEXT, -- Links to the task in our orchestrator
    
    -- Result
    status TEXT NOT NULL CHECK (status IN ('pending', 'running', 'completed', 'failed')),
    result JSONB,
    error TEXT,
    
    -- Timing
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    duration_ms INTEGER
);

-- ============================================
-- INDEXES
-- ============================================
CREATE INDEX IF NOT EXISTS idx_agent_goals_user ON agent_goals(user_id);
CREATE INDEX IF NOT EXISTS idx_agent_goals_status ON agent_goals(status);
CREATE INDEX IF NOT EXISTS idx_agent_goals_next_run ON agent_goals(next_run_at) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS idx_goal_runs_goal ON goal_runs(goal_id);

-- ============================================
-- RLS POLICIES
-- ============================================
ALTER TABLE agent_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE goal_runs ENABLE ROW LEVEL SECURITY;

-- Users can only see their own goals
CREATE POLICY "Users can view own goals"
    ON agent_goals FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can create own goals"
    ON agent_goals FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own goals"
    ON agent_goals FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own goals"
    ON agent_goals FOR DELETE
    USING (auth.uid() = user_id);

-- Goal runs inherit from parent goal
CREATE POLICY "Users can view own goal runs"
    ON goal_runs FOR SELECT
    USING (EXISTS (
        SELECT 1 FROM agent_goals 
        WHERE agent_goals.id = goal_runs.goal_id 
        AND agent_goals.user_id = auth.uid()
    ));

-- ============================================
-- HELPER FUNCTION: Calculate next run time
-- ============================================
CREATE OR REPLACE FUNCTION calculate_next_run(frequency TEXT, run_time TIMESTAMPTZ)
RETURNS TIMESTAMPTZ AS $$
BEGIN
    CASE frequency
        WHEN 'hourly' THEN RETURN run_time + INTERVAL '1 hour';
        WHEN 'daily' THEN RETURN run_time + INTERVAL '1 day';
        WHEN 'weekly' THEN RETURN run_time + INTERVAL '1 week';
        WHEN 'monthly' THEN RETURN run_time + INTERVAL '1 month';
        WHEN 'once' THEN RETURN NULL;
        ELSE RETURN run_time + INTERVAL '1 day';
    END CASE;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- TRIGGER: Auto-update updated_at
-- ============================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_agent_goals_updated
    BEFORE UPDATE ON agent_goals
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at();
