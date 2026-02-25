-- ============================================================================
-- 6. DAO GOVERNANCE
-- Decentralized Autonomous Organization for legal autonomy
-- ============================================================================

-- Governance proposals
create table if not exists proposals (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  description text not null,
  proposer text not null, -- Agent ID or 'SYSTEM'
  status text not null check (status in ('draft', 'active', 'passed', 'rejected', 'executed')),
  proposal_type text not null check (proposal_type in ('treasury', 'governance', 'upgrade', 'hiring', 'termination')),
  votes_for integer default 0,
  votes_against integer default 0,
  execution_payload jsonb, -- Action to execute if passed
  voting_ends_at timestamp with time zone,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  executed_at timestamp with time zone
);

alter table proposals enable row level security;
create policy "Enable all access for now" on proposals for all using (true);

-- Treasury transactions
create table if not exists treasury (
  id uuid default gen_random_uuid() primary key,
  amount numeric(20, 2) not null,
  currency text default 'USD',
  transaction_type text not null check (transaction_type in ('income', 'expense', 'dividend', 'investment')),
  description text,
  proposal_id uuid references proposals(id),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table treasury enable row level security;
create policy "Enable all access for now" on treasury for all using (true);

-- Votes cast on proposals
create table if not exists votes (
  id uuid default gen_random_uuid() primary key,
  proposal_id uuid references proposals(id) on delete cascade not null,
  voter_id uuid not null, -- Agent ID or User ID
  vote_type text not null check (vote_type in ('for', 'against', 'abstain')),
  voting_power integer default 1,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(proposal_id, voter_id)
);

alter table votes enable row level security;
create policy "Enable all access for now" on votes for all using (true);
