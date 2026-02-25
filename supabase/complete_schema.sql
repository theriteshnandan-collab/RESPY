-- ============================================================================
-- AUTOCORP COMPLETE DATABASE SCHEMA
-- Run this FIRST to create all tables, then run security_migration.sql
-- ============================================================================

-- Enable the pgvector extension to work with embedding vectors
CREATE EXTENSION IF NOT EXISTS vector;

-- ============================================================================
-- 1. AGENTS
-- Stores the autonomous agents (Sales, Research, Marketing, Coder)
-- ============================================================================

CREATE TABLE IF NOT EXISTS agents (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id),
  name text NOT NULL,
  type text NOT NULL CHECK (type IN ('sales', 'research', 'marketing', 'coder', 'general', 'outreach', 'analyst')),
  status text NOT NULL DEFAULT 'idle' CHECK (status IN ('idle', 'running', 'completed', 'error')),
  current_task text,
  progress integer DEFAULT 0,
  tasks_completed integer DEFAULT 0,
  success_rate integer DEFAULT 0,
  avg_duration text DEFAULT '0m',
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  last_active_at timestamp with time zone
);

-- Turn on Row Level Security (RLS)
ALTER TABLE agents ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 2. MISSIONS
-- Stores the high-level goals assigned to agents
-- ============================================================================

CREATE TABLE IF NOT EXISTS missions (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id),
  name text NOT NULL,
  description text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'completed', 'failed')),
  assigned_agents text[], -- Array of agent types needed
  progress integer DEFAULT 0,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  completed_at timestamp with time zone
);

ALTER TABLE missions ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 3. AGENT LOGS
-- Stores the stream of thoughts and actions from each agent
-- ============================================================================

CREATE TABLE IF NOT EXISTS agent_logs (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id),
  agent_id uuid REFERENCES agents(id) ON DELETE CASCADE NOT NULL,
  mission_id uuid REFERENCES missions(id) ON DELETE SET NULL,
  type text NOT NULL CHECK (type IN ('thought', 'action', 'observation', 'error')),
  content text NOT NULL,
  tool_name text,
  tool_input jsonb,
  tool_output text,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE agent_logs ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 4. MEMORIES (Vector Store)
-- Stores long-term memories and embeddings for RAG properties
-- ============================================================================

CREATE TABLE IF NOT EXISTS memories (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id),
  agent_id uuid REFERENCES agents(id) ON DELETE CASCADE NOT NULL,
  content text NOT NULL,
  embedding vector(1536), -- OpenAI Ada-002 dimension
  metadata jsonb,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE memories ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 5. SKILLS (Marketplace)
-- Stores purchasable/installable agent skills
-- ============================================================================

CREATE TABLE IF NOT EXISTS skills (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL,
  description text,
  category text CHECK (category IN ('sales', 'automation', 'analytics', 'communication', 'coding')),
  price decimal(10,2) DEFAULT 0,
  rating decimal(2,1) DEFAULT 0,
  downloads integer DEFAULT 0,
  author_id uuid REFERENCES auth.users(id),
  icon text,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE skills ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 6. PROPOSALS (DAO Governance)
-- Stores governance proposals for voting
-- ============================================================================

CREATE TABLE IF NOT EXISTS proposals (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id),
  title text NOT NULL,
  description text,
  type text CHECK (type IN ('treasury', 'governance', 'feature', 'partnership')),
  status text DEFAULT 'active' CHECK (status IN ('active', 'passed', 'rejected', 'executed')),
  votes_for integer DEFAULT 0,
  votes_against integer DEFAULT 0,
  quorum integer DEFAULT 100,
  deadline timestamp with time zone,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE proposals ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 7. TREASURY
-- Stores treasury transactions
-- ============================================================================

CREATE TABLE IF NOT EXISTS treasury (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  type text CHECK (type IN ('revenue', 'expense', 'dividend', 'investment')),
  description text NOT NULL,
  amount decimal(12,2) NOT NULL,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE treasury ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- RLS POLICIES - User-scoped access
-- ============================================================================

-- AGENTS
CREATE POLICY "Users can view their own agents" ON agents FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own agents" ON agents FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own agents" ON agents FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own agents" ON agents FOR DELETE USING (auth.uid() = user_id);

-- MISSIONS
CREATE POLICY "Users can view their own missions" ON missions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own missions" ON missions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own missions" ON missions FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own missions" ON missions FOR DELETE USING (auth.uid() = user_id);

-- MEMORIES
CREATE POLICY "Users can view their own memories" ON memories FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own memories" ON memories FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete their own memories" ON memories FOR DELETE USING (auth.uid() = user_id);

-- AGENT_LOGS
CREATE POLICY "Users can view their own agent logs" ON agent_logs FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own agent logs" ON agent_logs FOR INSERT WITH CHECK (auth.uid() = user_id);

-- SKILLS (public read, owner write)
CREATE POLICY "Anyone can view skills" ON skills FOR SELECT USING (true);
CREATE POLICY "Authors can manage their skills" ON skills FOR ALL USING (auth.uid() = author_id);

-- PROPOSALS (public read for transparency)
CREATE POLICY "Anyone can view proposals" ON proposals FOR SELECT USING (true);
CREATE POLICY "Users can create proposals" ON proposals FOR INSERT WITH CHECK (auth.uid() = user_id);

-- TREASURY (public read for transparency)
CREATE POLICY "Anyone can view treasury" ON treasury FOR SELECT USING (true);

-- ============================================================================
-- INDEXES FOR PERFORMANCE
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_agents_user_id ON agents(user_id);
CREATE INDEX IF NOT EXISTS idx_missions_user_id ON missions(user_id);
CREATE INDEX IF NOT EXISTS idx_memories_user_id ON memories(user_id);
CREATE INDEX IF NOT EXISTS idx_agent_logs_user_id ON agent_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_skills_category ON skills(category);
CREATE INDEX IF NOT EXISTS idx_proposals_status ON proposals(status);

-- ============================================================================
-- VECTOR SIMILARITY SEARCH FUNCTION
-- ============================================================================

CREATE OR REPLACE FUNCTION match_memories (
  query_embedding vector(1536),
  match_threshold float,
  match_count int,
  filter_agent_id uuid DEFAULT NULL
)
RETURNS TABLE (
  id uuid,
  agent_id uuid,
  content text,
  similarity float
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    memories.id,
    memories.agent_id,
    memories.content,
    1 - (memories.embedding <=> query_embedding) AS similarity
  FROM memories
  WHERE 1 - (memories.embedding <=> query_embedding) > match_threshold
  AND (filter_agent_id IS NULL OR memories.agent_id = filter_agent_id)
  ORDER BY memories.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;
