-- Phase 33: The Architect (Schema)

-- 1. Enable UUID extension if not exists
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Code Proposals Status Enum
DO $$ BEGIN
    CREATE TYPE proposal_status AS ENUM ('draft', 'pending', 'approved', 'rejected', 'merged');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 3. Code Proposals Table
CREATE TABLE IF NOT EXISTS code_proposals (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    agent_id UUID REFERENCES agents(id) ON DELETE SET NULL, -- Keep proposal if agent dies
    title TEXT NOT NULL,
    description TEXT,
    target_file TEXT NOT NULL,
    diff TEXT NOT NULL,
    status proposal_status DEFAULT 'draft',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Audit Logs Table
CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    proposal_id UUID REFERENCES code_proposals(id) ON DELETE CASCADE,
    check_type TEXT NOT NULL, -- e.g. 'lint', 'typecheck'
    status TEXT NOT NULL, -- 'pass', 'fail'
    output TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. RLS
ALTER TABLE code_proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "Public read proposals" ON code_proposals FOR SELECT USING (true);
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE POLICY "Service write proposals" ON code_proposals FOR ALL USING (true) WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE POLICY "Public read audit_logs" ON audit_logs FOR SELECT USING (true);
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE POLICY "Service write audit_logs" ON audit_logs FOR ALL USING (true) WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN null; END $$;
