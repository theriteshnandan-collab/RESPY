-- ============================================================================
-- 5. SKILLS MARKETPLACE
-- Stores third-party skills that agents can install and use
-- ============================================================================

create table if not exists skills (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  description text,
  category text not null check (category in ('automation', 'integration', 'analysis', 'communication', 'utility')),
  author text not null,
  version text not null default '1.0.0',
  price_credits integer default 0, -- 0 = free
  install_count integer default 0,
  rating numeric(2,1) default 5.0,
  schema jsonb not null, -- Tool definition schema
  is_active boolean default true,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table skills enable row level security;
create policy "Enable all access for now" on skills for all using (true);

-- Agent installed skills (many-to-many)
create table if not exists agent_skills (
  id uuid default gen_random_uuid() primary key,
  agent_id uuid references agents(id) on delete cascade not null,
  skill_id uuid references skills(id) on delete cascade not null,
  installed_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(agent_id, skill_id)
);

alter table agent_skills enable row level security;
create policy "Enable all access for now" on agent_skills for all using (true);
