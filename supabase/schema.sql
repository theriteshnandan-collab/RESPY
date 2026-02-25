-- Enable the pgvector extension to work with embedding vectors
create extension if not exists vector;

-- ============================================================================
-- 1. AGENTS
-- Stores the autonomous agents (Sales, Research, Marketing, Coder)
-- ============================================================================

create table agents (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  type text not null check (type in ('sales', 'research', 'marketing', 'coder', 'general', 'outreach', 'analyst')),
  status text not null default 'idle' check (status in ('idle', 'running', 'completed', 'error', 'archived')),
  current_task text,
  progress integer default 0,
  tasks_completed integer default 0,
  success_rate integer default 0,
  avg_duration text default '0m',
  
  -- ECONOMY (Phase 28)
  credits decimal default 100.0,
  wallet_address uuid default gen_random_uuid(),
  
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  last_active_at timestamp with time zone
);

alter table agents enable row level security;
create policy "Enable all access for now" on agents for all using (true);

-- ============================================================================
-- 2. MISSIONS
-- Stores the high-level goals assigned to agents
-- ============================================================================

create table missions (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  description text,
  status text not null default 'pending' check (status in ('pending', 'active', 'completed', 'failed')),
  assigned_agents text[],
  progress integer default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  completed_at timestamp with time zone
);

alter table missions enable row level security;
create policy "Enable all access for now" on missions for all using (true);

-- ============================================================================
-- 3. AGENT LOGS
-- Stores the stream of thoughts and actions from each agent
-- ============================================================================

create table agent_logs (
  id uuid default gen_random_uuid() primary key,
  agent_id uuid references agents(id) on delete cascade not null,
  mission_id uuid references missions(id) on delete set null,
  type text not null check (type in ('thought', 'action', 'observation', 'error')),
  content text not null,
  tool_name text,
  tool_input jsonb,
  tool_output text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table agent_logs enable row level security;
create policy "Enable all access for now" on agent_logs for all using (true);

-- ============================================================================
-- 4. MEMORIES (Vector Store)
-- Stores long-term memories and embeddings for RAG properties
-- ============================================================================

create table memories (
  id uuid default gen_random_uuid() primary key,
  agent_id uuid references agents(id) on delete cascade not null,
  content text not null,
  embedding vector(1536),
  metadata jsonb,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table memories enable row level security;
create policy "Enable all access for now" on memories for all using (true);

create or replace function match_memories (
  query_embedding vector(1536),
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


-- ============================================================================
-- 5. TRANSACTIONS (Phase 28: Economy)
-- Logs every credit transfer between agents, humans, and system
-- ============================================================================

create table transactions (
  id uuid default gen_random_uuid() primary key,
  from_agent_id uuid references agents(id),
  to_agent_id uuid references agents(id),
  amount decimal not null,
  description text,
  type text not null check (type in ('payment', 'grant', 'cost', 'trade')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table transactions enable row level security;
create policy "Enable all access for now" on transactions for all using (true);

-- ============================================================================
-- 6. STOCKS (Phase 29: The Market)
-- Tradeable assets representing agent equity
-- ============================================================================

create table stocks (
  id uuid default gen_random_uuid() primary key,
  agent_id uuid references agents(id) on delete cascade,
  ticker text not null unique, -- e.g. $ATLS
  price decimal default 10.0,
  volatility decimal default 0.1,
  last_payout timestamp with time zone,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table stocks enable row level security;
create policy "Enable all access for now" on stocks for all using (true);

-- ============================================================================
-- 7. HOLDINGS (Phase 29: The Portfolio)
-- Who owns what
-- ============================================================================

create table holdings (
  id uuid default gen_random_uuid() primary key,
  owner_id uuid references agents(id), -- Agent acting as investor
  stock_id uuid references stocks(id),
  quantity integer default 0,
  avg_buy_price decimal default 0.0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table holdings enable row level security;
create policy "Enable all access for now" on holdings for all using (true);
