-- ============================================================================
-- AUTOCORP RLS SECURITY MIGRATION
-- Run this in Supabase SQL Editor to fix the critical security issues
-- ============================================================================

-- 1. Add user_id column to agents table
ALTER TABLE agents ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id);

-- 2. Add user_id column to missions table  
ALTER TABLE missions ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id);

-- 3. Add user_id column to memories table (if not already via agent relationship)
ALTER TABLE memories ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id);

-- 4. Add user_id column to agent_logs table
ALTER TABLE agent_logs ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id);

-- ============================================================================
-- DROP OLD INSECURE POLICIES
-- ============================================================================

DROP POLICY IF EXISTS "Enable all access for now" ON agents;
DROP POLICY IF EXISTS "Enable all access for now" ON missions;
DROP POLICY IF EXISTS "Enable all access for now" ON memories;
DROP POLICY IF EXISTS "Enable all access for now" ON agent_logs;

-- ============================================================================
-- CREATE SECURE USER-SCOPED POLICIES
-- ============================================================================

-- AGENTS: Users can only see and manage their own agents
CREATE POLICY "Users can view their own agents" 
ON agents FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own agents" 
ON agents FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own agents" 
ON agents FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own agents" 
ON agents FOR DELETE 
USING (auth.uid() = user_id);

-- MISSIONS: Users can only see and manage their own missions
CREATE POLICY "Users can view their own missions" 
ON missions FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own missions" 
ON missions FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own missions" 
ON missions FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own missions" 
ON missions FOR DELETE 
USING (auth.uid() = user_id);

-- MEMORIES: Users can only see and manage their own memories
CREATE POLICY "Users can view their own memories" 
ON memories FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own memories" 
ON memories FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own memories" 
ON memories FOR DELETE 
USING (auth.uid() = user_id);

-- AGENT_LOGS: Users can only see logs from their own agents
CREATE POLICY "Users can view their own agent logs" 
ON agent_logs FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own agent logs" 
ON agent_logs FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- ============================================================================
-- CREATE INDEXES FOR PERFORMANCE
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_agents_user_id ON agents(user_id);
CREATE INDEX IF NOT EXISTS idx_missions_user_id ON missions(user_id);
CREATE INDEX IF NOT EXISTS idx_memories_user_id ON memories(user_id);
CREATE INDEX IF NOT EXISTS idx_agent_logs_user_id ON agent_logs(user_id);

-- ============================================================================
-- NOTIFICATION: Security migration complete
-- ============================================================================

DO $$
BEGIN
  RAISE NOTICE 'RLS Security Migration Complete!';
  RAISE NOTICE '- Added user_id columns to all tables';
  RAISE NOTICE '- Dropped insecure "enable all" policies';
  RAISE NOTICE '- Created user-scoped RLS policies';
  RAISE NOTICE '- Added performance indexes';
END $$;
