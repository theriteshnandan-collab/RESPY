-- FIX VECTOR DIMENSIONS: Aligning with Google Gemini (768)
-- Both memories and civilization_lore were using 1536 (OpenAI default)

-- 1. DROP EXISTING CONSTRAINTS/COLUMNS (Note: This will clear existing vectors, but content is preserved)
ALTER TABLE memories ALTER COLUMN embedding TYPE vector(768);
ALTER TABLE civilization_lore ALTER COLUMN embedding TYPE vector(768);

-- 2. RE-CREATE RPC FUNCTIONS WITH NEW DIMENSIONS

-- Match Memories RPC
CREATE OR REPLACE FUNCTION match_memories (
  query_embedding vector(768),
  match_threshold float,
  match_count int,
  filter_agent_id uuid default null
)
returns table (
  id uuid,
  agent_id uuid,
  content text,
  similarity float
)
language plpgsql
as $$
begin
  return query
  select
    memories.id,
    memories.agent_id,
    memories.content,
    1 - (memories.embedding <=> query_embedding) as similarity
  from memories
  where 1 - (memories.embedding <=> query_embedding) > match_threshold
    and (filter_agent_id is null or memories.agent_id = filter_agent_id)
  order by memories.embedding <=> query_embedding
  limit match_count;
end;
$$;

-- Match Lore RPC
CREATE OR REPLACE FUNCTION match_lore(
  query_embedding vector(768),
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
