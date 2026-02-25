-- HEDGE FUND MIGRATION
-- Enables agents to hold stocks, track portfolios, and record transactions.

-- 1. Add Risk Profile to Agents
ALTER TABLE agents ADD COLUMN IF NOT EXISTS risk_profile TEXT DEFAULT 'balanced' 
CHECK (risk_profile IN ('conservative', 'balanced', 'aggressive', 'degen'));

-- 2. Create Portfolios Table (Current Holdings)
CREATE TABLE IF NOT EXISTS portfolios (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    agent_id UUID REFERENCES agents(id) ON DELETE CASCADE NOT NULL,
    symbol TEXT NOT NULL, -- e.g. 'NEWS', 'SALES', 'DEV'
    quantity INTEGER DEFAULT 0 CHECK (quantity >= 0),
    average_buy_price DECIMAL DEFAULT 0,
    curr_value DECIMAL DEFAULT 0, -- Cached current value for quick sorting
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(agent_id, symbol)
);

-- 3. Create Transactions Table (History)
CREATE TABLE IF NOT EXISTS transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    agent_id UUID REFERENCES agents(id) ON DELETE CASCADE NOT NULL,
    symbol TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('buy', 'sell')),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    price_per_share DECIMAL NOT NULL,
    total_amount DECIMAL NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Indexes for Performance
CREATE INDEX ON portfolios (agent_id);
CREATE INDEX ON transactions (agent_id);
CREATE INDEX ON transactions (created_at DESC);

-- 5. RLS Policies
ALTER TABLE portfolios ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

-- Public Read
CREATE POLICY "Public read portfolios" ON portfolios FOR SELECT USING (true);
CREATE POLICY "Public read transactions" ON transactions FOR SELECT USING (true);

-- Service Role Write (for InvestmentService)
CREATE POLICY "Service write portfolios" ON portfolios FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Service write transactions" ON transactions FOR ALL USING (true) WITH CHECK (true);
