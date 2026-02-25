-- ============================================
-- AUTOCORP Phase 22: The Vault (Agent Treasury)
-- Agent Wallets, Ledger, and Payroll System
-- ============================================

-- ============================================
-- TABLE: agent_wallets
-- Each agent has a virtual wallet with a token balance
-- ============================================
CREATE TABLE IF NOT EXISTS agent_wallets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Link to agent DNA (or use agent_type for generic wallets)
    agent_dna_id UUID REFERENCES agent_dna(id) ON DELETE CASCADE,
    agent_type TEXT, -- Fallback if no DNA
    
    -- Balance
    balance DECIMAL(18, 4) NOT NULL DEFAULT 0.0000,
    total_earned DECIMAL(18, 4) NOT NULL DEFAULT 0.0000,
    total_spent DECIMAL(18, 4) NOT NULL DEFAULT 0.0000,
    
    -- Status
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'frozen', 'closed')),
    
    -- Ownership
    owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    
    -- Timestamps
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    -- Constraints
    CONSTRAINT positive_balance CHECK (balance >= 0),
    CONSTRAINT wallet_identity CHECK (agent_dna_id IS NOT NULL OR agent_type IS NOT NULL)
);

-- ============================================
-- TABLE: transactions
-- Immutable ledger of all token movements
-- ============================================
CREATE TABLE IF NOT EXISTS transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Parties
    from_wallet_id UUID REFERENCES agent_wallets(id) ON DELETE SET NULL,
    to_wallet_id UUID REFERENCES agent_wallets(id) ON DELETE SET NULL,
    
    -- Amount
    amount DECIMAL(18, 4) NOT NULL CHECK (amount > 0),
    
    -- Type & Reason
    transaction_type TEXT NOT NULL CHECK (transaction_type IN (
        'payroll',      -- Task completion reward
        'tip',          -- Agent-to-agent tip
        'fee',          -- System fee (API usage, etc.)
        'bonus',        -- Manual bonus
        'refund',       -- Reversal
        'transfer',     -- Generic transfer
        'mint',         -- New tokens created
        'burn'          -- Tokens destroyed
    )),
    description TEXT,
    
    -- Reference
    task_id TEXT,           -- Link to task that triggered this
    goal_id UUID,           -- Link to goal if applicable
    
    -- Immutable record
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    -- At least one party must exist
    CONSTRAINT valid_parties CHECK (from_wallet_id IS NOT NULL OR to_wallet_id IS NOT NULL)
);

-- ============================================
-- TABLE: payroll_config
-- Rules for automatic agent compensation
-- ============================================
CREATE TABLE IF NOT EXISTS payroll_config (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Scope
    agent_type TEXT,                    -- NULL = applies to all
    task_type TEXT,                     -- e.g., "lead_generation", "research"
    
    -- Rewards
    base_reward DECIMAL(18, 4) NOT NULL DEFAULT 10.0000,
    success_multiplier DECIMAL(5, 2) NOT NULL DEFAULT 1.0,
    speed_bonus DECIMAL(18, 4) DEFAULT 0,        -- Extra if completed fast
    quality_bonus DECIMAL(18, 4) DEFAULT 0,      -- Extra if critic score > 9
    
    -- Penalties
    failure_penalty DECIMAL(18, 4) DEFAULT 0,
    timeout_penalty DECIMAL(18, 4) DEFAULT 0,
    
    -- Limits
    max_daily_payout DECIMAL(18, 4),
    
    -- Active
    is_active BOOLEAN NOT NULL DEFAULT true,
    
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================
-- INDEXES
-- ============================================
CREATE INDEX IF NOT EXISTS idx_wallets_agent ON agent_wallets(agent_dna_id);
CREATE INDEX IF NOT EXISTS idx_wallets_owner ON agent_wallets(owner_id);
CREATE INDEX IF NOT EXISTS idx_transactions_from ON transactions(from_wallet_id);
CREATE INDEX IF NOT EXISTS idx_transactions_to ON transactions(to_wallet_id);
CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(transaction_type);
CREATE INDEX IF NOT EXISTS idx_transactions_created ON transactions(created_at DESC);

-- ============================================
-- RLS POLICIES
-- ============================================
ALTER TABLE agent_wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE payroll_config ENABLE ROW LEVEL SECURITY;

-- Wallet policies
CREATE POLICY "Users can view own wallets"
    ON agent_wallets FOR SELECT
    USING (owner_id = auth.uid());

CREATE POLICY "Users can create wallets"
    ON agent_wallets FOR INSERT
    WITH CHECK (owner_id = auth.uid());

-- Transaction policies (read-only for users)
CREATE POLICY "Users can view own transactions"
    ON transactions FOR SELECT
    USING (
        from_wallet_id IN (SELECT id FROM agent_wallets WHERE owner_id = auth.uid())
        OR to_wallet_id IN (SELECT id FROM agent_wallets WHERE owner_id = auth.uid())
    );

-- Payroll config (admin only via service role)
CREATE POLICY "Users can view payroll config"
    ON payroll_config FOR SELECT
    USING (true);

-- ============================================
-- FUNCTION: Process payroll for a completed task
-- ============================================
CREATE OR REPLACE FUNCTION process_payroll(
    p_agent_dna_id UUID,
    p_task_id TEXT,
    p_success BOOLEAN,
    p_duration_ms INTEGER DEFAULT NULL,
    p_quality_score INTEGER DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
    v_wallet_id UUID;
    v_config payroll_config%ROWTYPE;
    v_agent agent_dna%ROWTYPE;
    v_reward DECIMAL(18, 4);
    v_transaction_id UUID;
BEGIN
    -- Get agent info
    SELECT * INTO v_agent FROM agent_dna WHERE id = p_agent_dna_id;
    
    IF v_agent IS NULL THEN
        RETURN jsonb_build_object('success', false, 'error', 'Agent not found');
    END IF;
    
    -- Get or create wallet
    SELECT id INTO v_wallet_id FROM agent_wallets WHERE agent_dna_id = p_agent_dna_id;
    
    IF v_wallet_id IS NULL THEN
        INSERT INTO agent_wallets (agent_dna_id, agent_type, owner_id)
        VALUES (p_agent_dna_id, v_agent.agent_type, v_agent.created_by)
        RETURNING id INTO v_wallet_id;
    END IF;
    
    -- Get payroll config (most specific first)
    SELECT * INTO v_config 
    FROM payroll_config 
    WHERE is_active = true 
    AND (agent_type IS NULL OR agent_type = v_agent.agent_type)
    ORDER BY agent_type NULLS LAST
    LIMIT 1;
    
    IF v_config IS NULL THEN
        -- Default config
        v_config.base_reward := 10.0;
        v_config.success_multiplier := 1.0;
        v_config.quality_bonus := 0;
    END IF;
    
    -- Calculate reward
    IF p_success THEN
        v_reward := v_config.base_reward * v_config.success_multiplier;
        
        -- Quality bonus
        IF p_quality_score IS NOT NULL AND p_quality_score >= 9 THEN
            v_reward := v_reward + COALESCE(v_config.quality_bonus, 5.0);
        END IF;
        
        -- Speed bonus (under 30 seconds)
        IF p_duration_ms IS NOT NULL AND p_duration_ms < 30000 THEN
            v_reward := v_reward + COALESCE(v_config.speed_bonus, 2.0);
        END IF;
    ELSE
        -- Failure - apply penalty (but don't go negative)
        v_reward := -1 * LEAST(
            COALESCE(v_config.failure_penalty, 1.0),
            (SELECT balance FROM agent_wallets WHERE id = v_wallet_id)
        );
    END IF;
    
    -- Create transaction
    IF v_reward > 0 THEN
        INSERT INTO transactions (to_wallet_id, amount, transaction_type, description, task_id)
        VALUES (v_wallet_id, v_reward, 'payroll', 'Task completion reward', p_task_id)
        RETURNING id INTO v_transaction_id;
        
        -- Update wallet balance
        UPDATE agent_wallets 
        SET 
            balance = balance + v_reward,
            total_earned = total_earned + v_reward,
            updated_at = NOW()
        WHERE id = v_wallet_id;
    ELSIF v_reward < 0 THEN
        INSERT INTO transactions (from_wallet_id, amount, transaction_type, description, task_id)
        VALUES (v_wallet_id, ABS(v_reward), 'fee', 'Task failure penalty', p_task_id)
        RETURNING id INTO v_transaction_id;
        
        UPDATE agent_wallets 
        SET 
            balance = balance + v_reward,  -- v_reward is negative
            total_spent = total_spent + ABS(v_reward),
            updated_at = NOW()
        WHERE id = v_wallet_id;
    END IF;
    
    -- Update agent stats
    IF p_success THEN
        UPDATE agent_dna 
        SET 
            tasks_completed = tasks_completed + 1,
            last_active_at = NOW()
        WHERE id = p_agent_dna_id;
    ELSE
        UPDATE agent_dna 
        SET 
            tasks_failed = tasks_failed + 1,
            last_active_at = NOW()
        WHERE id = p_agent_dna_id;
    END IF;
    
    RETURN jsonb_build_object(
        'success', true,
        'wallet_id', v_wallet_id,
        'transaction_id', v_transaction_id,
        'reward', v_reward,
        'new_balance', (SELECT balance FROM agent_wallets WHERE id = v_wallet_id)
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- TRIGGER: Update wallet timestamps
-- ============================================
CREATE TRIGGER trigger_wallet_updated
    BEFORE UPDATE ON agent_wallets
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at();

-- ============================================
-- SEED: Default payroll config
-- ============================================
INSERT INTO payroll_config (agent_type, task_type, base_reward, success_multiplier, quality_bonus, speed_bonus, failure_penalty)
VALUES 
    (NULL, NULL, 10.0, 1.0, 5.0, 2.0, 1.0),              -- Default for all
    ('sales', NULL, 15.0, 1.2, 10.0, 3.0, 2.0),          -- Sales gets more
    ('coder', NULL, 20.0, 1.5, 15.0, 5.0, 5.0)           -- Coder gets most (high value)
ON CONFLICT DO NOTHING;
