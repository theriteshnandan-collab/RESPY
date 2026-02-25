-- ============================================================================
-- STEP 1: Add user_id columns to existing tables
-- Run this FIRST
-- ============================================================================

-- Add user_id to agents (if table exists)
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'agents') THEN
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'agents' AND column_name = 'user_id') THEN
            ALTER TABLE agents ADD COLUMN user_id uuid REFERENCES auth.users(id);
        END IF;
    END IF;
END $$;

-- Add user_id to memories (if table exists)
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'memories') THEN
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'memories' AND column_name = 'user_id') THEN
            ALTER TABLE memories ADD COLUMN user_id uuid REFERENCES auth.users(id);
        END IF;
    END IF;
END $$;

-- Add user_id to agent_logs (if table exists)
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'agent_logs') THEN
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'agent_logs' AND column_name = 'user_id') THEN
            ALTER TABLE agent_logs ADD COLUMN user_id uuid REFERENCES auth.users(id);
        END IF;
    END IF;
END $$;
