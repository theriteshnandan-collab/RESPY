-- ============================================================================
-- STEP 2: Create missing tables (missions, skills, proposals, treasury)
-- Run this SECOND
-- ============================================================================

-- MISSIONS TABLE
CREATE TABLE IF NOT EXISTS missions (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id),
  name text NOT NULL,
  description text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'completed', 'failed')),
  assigned_agents text[],
  progress integer DEFAULT 0,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  completed_at timestamp with time zone
);
ALTER TABLE missions ENABLE ROW LEVEL SECURITY;

-- SKILLS TABLE (Marketplace)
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

-- PROPOSALS TABLE (DAO)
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

-- TREASURY TABLE
CREATE TABLE IF NOT EXISTS treasury (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  type text CHECK (type IN ('revenue', 'expense', 'dividend', 'investment')),
  description text NOT NULL,
  amount decimal(12,2) NOT NULL,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);
ALTER TABLE treasury ENABLE ROW LEVEL SECURITY;
