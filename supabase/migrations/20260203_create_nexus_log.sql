-- Create the Nexus Log table for global state persistence
create table if not exists nexus_log (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default now(),
  total_wealth numeric default 0,
  active_agents int default 0,
  world_mood text default 'neutral',
  inflation_rate numeric default 0.02,
  tick_speed numeric default 1.0,
  metadata jsonb default '{}'::jsonb
);

-- Index for fast retrieval of the latest state
create index if not exists idx_nexus_log_created_at on nexus_log(created_at desc);

-- RLS Policies (Allow read/write for now, harden later)
alter table nexus_log enable row level security;

create policy "Allow public read access"
  on nexus_log for select
  using (true);

create policy "Allow service role write access"
  on nexus_log for insert
  with check (true);
