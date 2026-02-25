-- CULTURE Migration: The Memory of a Civilization
-- This table stores the shared history and "Lore" of the agents.

CREATE TABLE IF NOT EXISTS civilization_lore (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    content TEXT NOT NULL,
    embedding VECTOR(1536), -- For Google Gemini/OpenAI embeddings
    origin_agent_id UUID REFERENCES agents(id),
    category TEXT DEFAULT 'general', -- 'market', 'dev', 'social'
    sentiment FLOAT DEFAULT 0, -- -1.0 to 1.0 (Crisis vs Golden Age)
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for vector search
CREATE INDEX ON civilization_lore USING ivfflat (embedding vector_cosine_ops)
WITH (lists = 100);

-- Enable RLS
ALTER TABLE civilization_lore ENABLE ROW LEVEL SECURITY;

-- Allow public read access (for the World View)
CREATE POLICY "Public read civilization_lore" ON civilization_lore
    FOR SELECT USING (true);

-- Allow authenticated service role (Heartbeat) to insert
CREATE POLICY "Service insert civilization_lore" ON civilization_lore
    FOR INSERT WITH CHECK (true);

-- RPC for matching lore
CREATE OR REPLACE FUNCTION match_lore(
  query_embedding vector(1536),
  match_threshold float,
  match_count int
)
RETURNS TABLE (
  id uuid,
  content text,
  category text,
  sentiment float,
  created_at timestamptz,
  similarity float
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    civilization_lore.id,
    civilization_lore.content,
    civilization_lore.category,
    civilization_lore.sentiment,
    civilization_lore.created_at,
    1 - (civilization_lore.embedding <=> query_embedding) AS similarity
  FROM civilization_lore
  WHERE 1 - (civilization_lore.embedding <=> query_embedding) > match_threshold
  ORDER BY civilization_lore.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;
