-- ============================================================================
-- STEP 3: Drop old policies and create secure ones
-- Run this THIRD (after Step 1 and Step 2)
-- ============================================================================

-- Drop old insecure policies
DROP POLICY IF EXISTS "Enable all access for now" ON agents;
DROP POLICY IF EXISTS "Enable all access for now" ON missions;
DROP POLICY IF EXISTS "Enable all access for now" ON memories;
DROP POLICY IF EXISTS "Enable all access for now" ON agent_logs;

-- AGENTS POLICIES
DROP POLICY IF EXISTS "Users can view their own agents" ON agents;
DROP POLICY IF EXISTS "Users can create their own agents" ON agents;
DROP POLICY IF EXISTS "Users can update their own agents" ON agents;
DROP POLICY IF EXISTS "Users can delete their own agents" ON agents;

CREATE POLICY "Users can view their own agents" ON agents FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own agents" ON agents FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own agents" ON agents FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own agents" ON agents FOR DELETE USING (auth.uid() = user_id);

-- MISSIONS POLICIES
DROP POLICY IF EXISTS "Users can view their own missions" ON missions;
DROP POLICY IF EXISTS "Users can create their own missions" ON missions;
DROP POLICY IF EXISTS "Users can update their own missions" ON missions;
DROP POLICY IF EXISTS "Users can delete their own missions" ON missions;

CREATE POLICY "Users can view their own missions" ON missions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own missions" ON missions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own missions" ON missions FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own missions" ON missions FOR DELETE USING (auth.uid() = user_id);

-- MEMORIES POLICIES
DROP POLICY IF EXISTS "Users can view their own memories" ON memories;
DROP POLICY IF EXISTS "Users can create their own memories" ON memories;
DROP POLICY IF EXISTS "Users can delete their own memories" ON memories;

CREATE POLICY "Users can view their own memories" ON memories FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own memories" ON memories FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete their own memories" ON memories FOR DELETE USING (auth.uid() = user_id);

-- AGENT_LOGS POLICIES
DROP POLICY IF EXISTS "Users can view their own agent logs" ON agent_logs;
DROP POLICY IF EXISTS "Users can create their own agent logs" ON agent_logs;

CREATE POLICY "Users can view their own agent logs" ON agent_logs FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own agent logs" ON agent_logs FOR INSERT WITH CHECK (auth.uid() = user_id);

-- SKILLS POLICIES
DROP POLICY IF EXISTS "Anyone can view skills" ON skills;
DROP POLICY IF EXISTS "Authors can manage their skills" ON skills;

CREATE POLICY "Anyone can view skills" ON skills FOR SELECT USING (true);
CREATE POLICY "Authors can manage their skills" ON skills FOR ALL USING (auth.uid() = author_id);

-- PROPOSALS POLICIES
DROP POLICY IF EXISTS "Anyone can view proposals" ON proposals;
DROP POLICY IF EXISTS "Users can create proposals" ON proposals;

CREATE POLICY "Anyone can view proposals" ON proposals FOR SELECT USING (true);
CREATE POLICY "Users can create proposals" ON proposals FOR INSERT WITH CHECK (auth.uid() = user_id);

-- TREASURY POLICIES
DROP POLICY IF EXISTS "Anyone can view treasury" ON treasury;

CREATE POLICY "Anyone can view treasury" ON treasury FOR SELECT USING (true);

-- INDEXES
CREATE INDEX IF NOT EXISTS idx_agents_user_id ON agents(user_id);
CREATE INDEX IF NOT EXISTS idx_missions_user_id ON missions(user_id);
CREATE INDEX IF NOT EXISTS idx_memories_user_id ON memories(user_id);
CREATE INDEX IF NOT EXISTS idx_agent_logs_user_id ON agent_logs(user_id);
