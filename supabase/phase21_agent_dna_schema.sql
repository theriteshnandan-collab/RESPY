-- ============================================
-- AUTOCORP Phase 21: The Lab (Agent DNA)
-- Agent Evolution & Forking System
-- ============================================

-- ============================================
-- TABLE: agent_dna
-- The genetic blueprint of each agent
-- ============================================
CREATE TABLE IF NOT EXISTS agent_dna (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Identity
    name TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1,
    agent_type TEXT NOT NULL CHECK (agent_type IN ('sales', 'research', 'marketing', 'coder', 'general', 'outreach', 'analyst')),
    
    -- The DNA (what makes this agent unique)
    system_prompt TEXT NOT NULL,
    personality TEXT, -- e.g., "aggressive", "conservative", "creative"
    tools TEXT[] NOT NULL DEFAULT '{}', -- Array of tool names this agent can use
    
    -- Lineage (Evolution Tree)
    parent_id UUID REFERENCES agent_dna(id) ON DELETE SET NULL,
    generation INTEGER NOT NULL DEFAULT 1,
    
    -- Performance Metrics (Survival of the Fittest)
    tasks_completed INTEGER NOT NULL DEFAULT 0,
    tasks_failed INTEGER NOT NULL DEFAULT 0,
    success_rate DECIMAL(5,2) GENERATED ALWAYS AS (
        CASE WHEN tasks_completed + tasks_failed > 0 
        THEN (tasks_completed::DECIMAL / (tasks_completed + tasks_failed) * 100)
        ELSE 0 END
    ) STORED,
    avg_duration_ms INTEGER,
    total_tokens_used BIGINT DEFAULT 0,
    
    -- Status
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'deprecated', 'archived', 'testing')),
    is_template BOOLEAN NOT NULL DEFAULT false, -- Can be forked by users
    
    -- Ownership
    created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    
    -- Timestamps
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_active_at TIMESTAMPTZ
);

-- ============================================
-- TABLE: agent_mutations
-- Track changes/improvements to agent DNA
-- ============================================
CREATE TABLE IF NOT EXISTS agent_mutations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    agent_dna_id UUID NOT NULL REFERENCES agent_dna(id) ON DELETE CASCADE,
    
    -- What changed
    mutation_type TEXT NOT NULL CHECK (mutation_type IN ('prompt_update', 'tool_add', 'tool_remove', 'personality_shift', 'fork')),
    previous_value JSONB,
    new_value JSONB,
    reason TEXT,
    
    -- Who made the change
    mutated_by TEXT NOT NULL CHECK (mutated_by IN ('user', 'self', 'system')),
    
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================
-- TABLE: agent_leaderboard (Materialized View)
-- Rankings of top-performing agents
-- ============================================
CREATE MATERIALIZED VIEW IF NOT EXISTS agent_leaderboard AS
SELECT 
    id,
    name,
    agent_type,
    version,
    generation,
    tasks_completed,
    success_rate,
    avg_duration_ms,
    RANK() OVER (ORDER BY success_rate DESC, tasks_completed DESC) as rank
FROM agent_dna
WHERE status = 'active' AND tasks_completed >= 10
ORDER BY rank;

-- Refresh periodically
-- CREATE INDEX idx_leaderboard_rank ON agent_leaderboard(rank);

-- ============================================
-- INDEXES
-- ============================================
CREATE INDEX IF NOT EXISTS idx_agent_dna_type ON agent_dna(agent_type);
CREATE INDEX IF NOT EXISTS idx_agent_dna_parent ON agent_dna(parent_id);
CREATE INDEX IF NOT EXISTS idx_agent_dna_status ON agent_dna(status);
CREATE INDEX IF NOT EXISTS idx_agent_dna_template ON agent_dna(is_template) WHERE is_template = true;
CREATE INDEX IF NOT EXISTS idx_agent_mutations_dna ON agent_mutations(agent_dna_id);

-- ============================================
-- RLS POLICIES
-- ============================================
ALTER TABLE agent_dna ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_mutations ENABLE ROW LEVEL SECURITY;

-- Everyone can view template agents
CREATE POLICY "Public can view templates"
    ON agent_dna FOR SELECT
    USING (is_template = true);

-- Users can view their own agents
CREATE POLICY "Users can view own agents"
    ON agent_dna FOR SELECT
    USING (created_by = auth.uid());

-- Users can create agents
CREATE POLICY "Users can create agents"
    ON agent_dna FOR INSERT
    WITH CHECK (created_by = auth.uid());

-- Users can update their own agents
CREATE POLICY "Users can update own agents"
    ON agent_dna FOR UPDATE
    USING (created_by = auth.uid());

-- Mutations follow parent DNA ownership
CREATE POLICY "Users can view own mutations"
    ON agent_mutations FOR SELECT
    USING (EXISTS (
        SELECT 1 FROM agent_dna 
        WHERE agent_dna.id = agent_mutations.agent_dna_id 
        AND agent_dna.created_by = auth.uid()
    ));

-- ============================================
-- TRIGGER: Auto-update updated_at
-- ============================================
CREATE TRIGGER trigger_agent_dna_updated
    BEFORE UPDATE ON agent_dna
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at();

-- ============================================
-- FUNCTION: Fork an agent
-- ============================================
CREATE OR REPLACE FUNCTION fork_agent(
    source_agent_id UUID,
    new_owner_id UUID,
    new_name TEXT DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
    new_agent_id UUID;
    source_agent agent_dna%ROWTYPE;
BEGIN
    -- Get source agent
    SELECT * INTO source_agent FROM agent_dna WHERE id = source_agent_id;
    
    IF source_agent IS NULL THEN
        RAISE EXCEPTION 'Source agent not found';
    END IF;
    
    -- Create the fork
    INSERT INTO agent_dna (
        name,
        version,
        agent_type,
        system_prompt,
        personality,
        tools,
        parent_id,
        generation,
        created_by,
        is_template
    ) VALUES (
        COALESCE(new_name, source_agent.name || ' (Fork)'),
        1,
        source_agent.agent_type,
        source_agent.system_prompt,
        source_agent.personality,
        source_agent.tools,
        source_agent_id,
        source_agent.generation + 1,
        new_owner_id,
        false
    ) RETURNING id INTO new_agent_id;
    
    -- Record the mutation
    INSERT INTO agent_mutations (agent_dna_id, mutation_type, new_value, mutated_by)
    VALUES (new_agent_id, 'fork', jsonb_build_object('parent_id', source_agent_id), 'user');
    
    RETURN new_agent_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
