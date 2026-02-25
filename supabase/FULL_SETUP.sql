-- ============================================================================
-- AUTOCORP SINGLE MIGRATION - RUN THIS ONE FILE ONLY
-- Creates all tables + RLS policies in correct order
-- ============================================================================

-- Enable vector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- ============================================================================
-- DROP OLD POLICIES FIRST (if they exist)
-- ============================================================================
DO $$ BEGIN DROP POLICY IF EXISTS "Enable all access for now" ON agents; EXCEPTION WHEN undefined_table THEN NULL; END $$;
DO $$ BEGIN DROP POLICY IF EXISTS "Enable all access for now" ON missions; EXCEPTION WHEN undefined_table THEN NULL; END $$;
DO $$ BEGIN DROP POLICY IF EXISTS "Enable all access for now" ON memories; EXCEPTION WHEN undefined_table THEN NULL; END $$;
DO $$ BEGIN DROP POLICY IF EXISTS "Enable all access for now" ON agent_logs; EXCEPTION WHEN undefined_table THEN NULL; END $$;

-- ============================================================================
-- 1. AGENTS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS agents (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id),
  name text NOT NULL,
  type text NOT NULL,
  status text NOT NULL DEFAULT 'idle',
  current_task text,
  progress integer DEFAULT 0,
  tasks_completed integer DEFAULT 0,
  success_rate integer DEFAULT 0,
  avg_duration text DEFAULT '0m',
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  last_active_at timestamp with time zone
);

-- Add user_id if missing
DO $$ BEGIN
  ALTER TABLE agents ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id);
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

ALTER TABLE agents ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 2. MISSIONS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS missions (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id),
  name text NOT NULL,
  description text,
  status text NOT NULL DEFAULT 'pending',
  assigned_agents text[],
  progress integer DEFAULT 0,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  completed_at timestamp with time zone
);
ALTER TABLE missions ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 3. MEMORIES TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS memories (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id),
  agent_id uuid,
  content text NOT NULL,
  embedding vector(1536),
  metadata jsonb,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE memories ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 4. AGENT_LOGS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS agent_logs (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id),
  agent_id uuid,
  mission_id uuid,
  type text NOT NULL,
  content text NOT NULL,
  tool_name text,
  tool_input jsonb,
  tool_output text,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE agent_logs ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 5. SKILLS TABLE (Marketplace)
-- ============================================================================
CREATE TABLE IF NOT EXISTS skills (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL,
  description text,
  category text,
  price decimal(10,2) DEFAULT 0,
  rating decimal(2,1) DEFAULT 0,
  downloads integer DEFAULT 0,
  author_id uuid REFERENCES auth.users(id),
  icon text,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE skills ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 6. PROPOSALS TABLE (DAO)
-- ============================================================================
CREATE TABLE IF NOT EXISTS proposals (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id),
  title text NOT NULL,
  description text,
  type text,
  status text DEFAULT 'active',
  votes_for integer DEFAULT 0,
  votes_against integer DEFAULT 0,
  quorum integer DEFAULT 100,
  deadline timestamp with time zone,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE proposals ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 7. TREASURY TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS treasury (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  type text,
  description text NOT NULL,
  amount decimal(12,2) NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE treasury ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- RLS POLICIES
-- ============================================================================

-- Agents
DO $$ BEGIN CREATE POLICY "agents_select" ON agents FOR SELECT USING (auth.uid() = user_id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "agents_insert" ON agents FOR INSERT WITH CHECK (auth.uid() = user_id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "agents_update" ON agents FOR UPDATE USING (auth.uid() = user_id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "agents_delete" ON agents FOR DELETE USING (auth.uid() = user_id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Missions
DO $$ BEGIN CREATE POLICY "missions_select" ON missions FOR SELECT USING (auth.uid() = user_id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "missions_insert" ON missions FOR INSERT WITH CHECK (auth.uid() = user_id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "missions_update" ON missions FOR UPDATE USING (auth.uid() = user_id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "missions_delete" ON missions FOR DELETE USING (auth.uid() = user_id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Memories
DO $$ BEGIN CREATE POLICY "memories_select" ON memories FOR SELECT USING (auth.uid() = user_id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "memories_insert" ON memories FOR INSERT WITH CHECK (auth.uid() = user_id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "memories_delete" ON memories FOR DELETE USING (auth.uid() = user_id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Agent Logs
DO $$ BEGIN CREATE POLICY "logs_select" ON agent_logs FOR SELECT USING (auth.uid() = user_id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "logs_insert" ON agent_logs FOR INSERT WITH CHECK (auth.uid() = user_id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Skills (public read)
DO $$ BEGIN CREATE POLICY "skills_select" ON skills FOR SELECT USING (true); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "skills_manage" ON skills FOR ALL USING (auth.uid() = author_id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Proposals (public read)
DO $$ BEGIN CREATE POLICY "proposals_select" ON proposals FOR SELECT USING (true); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "proposals_insert" ON proposals FOR INSERT WITH CHECK (auth.uid() = user_id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Treasury (public read)
DO $$ BEGIN CREATE POLICY "treasury_select" ON treasury FOR SELECT USING (true); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ============================================================================
-- INDEXES
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_agents_user ON agents(user_id);
CREATE INDEX IF NOT EXISTS idx_missions_user ON missions(user_id);
CREATE INDEX IF NOT EXISTS idx_memories_user ON memories(user_id);
CREATE INDEX IF NOT EXISTS idx_logs_user ON agent_logs(user_id);
