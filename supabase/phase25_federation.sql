-- Phase 25: The Federation (External Connectivity)
-- Security Protocol: "The Air Gap"

-- Enum for Service Types (if not using text)
-- We will use text for simplicity and flexibility

create table if not exists external_proposals (
    id uuid default gen_random_uuid() primary key,
    agent_id uuid references agents(id) not null,
    service_type text not null check (service_type in ('EMAIL', 'TWITTER', 'STRIPE')),
    payload jsonb not null, -- The email body, tweet text, etc.
    status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'executed', 'failed')),
    
    -- Metadata
    description text, -- "Sending email to potential client"
    created_at timestamptz default now(),
    updated_at timestamptz default now(),
    
    -- Execution Results
    external_resource_id text, -- Tweet ID, Email ID
    error_log text
);

-- Enable RLS
alter table external_proposals enable row level security;

-- Policies
create policy "Enable read access for all users" on external_proposals for select using (true);
create policy "Enable insert for authenticated users only" on external_proposals for insert with check (auth.role() = 'authenticated');
create policy "Enable update for authenticated users only" on external_proposals for update using (auth.role() = 'authenticated');

-- Indexes
create index idx_proposals_status on external_proposals(status);
create index idx_proposals_agent on external_proposals(agent_id);
