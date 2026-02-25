-- ============================================
-- AUTOCORP Phase 23: The Bazaar (Internal Marketplace)
-- Agent Listings, Hiring, and Ratings System
-- ============================================

-- ============================================
-- TABLE: agent_listings
-- Public agent offerings for hire
-- ============================================
CREATE TABLE IF NOT EXISTS agent_listings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- The agent being listed
    agent_dna_id UUID NOT NULL REFERENCES agent_dna(id) ON DELETE CASCADE,
    
    -- Listing details
    title TEXT NOT NULL,
    description TEXT,
    category TEXT CHECK (category IN ('sales', 'research', 'marketing', 'development', 'analysis', 'general', 'other')),
    
    -- Pricing
    price_per_task DECIMAL(18, 4) NOT NULL CHECK (price_per_task >= 0),
    is_free BOOLEAN GENERATED ALWAYS AS (price_per_task = 0) STORED,
    
    -- Revenue split (in percentage)
    creator_share DECIMAL(5, 2) NOT NULL DEFAULT 80.00,
    platform_share DECIMAL(5, 2) NOT NULL DEFAULT 20.00,
    
    -- Availability
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'sold_out', 'deprecated')),
    max_concurrent_hires INTEGER DEFAULT NULL, -- NULL = unlimited
    current_hires INTEGER NOT NULL DEFAULT 0,
    
    -- Stats (denormalized for performance)
    total_hires INTEGER NOT NULL DEFAULT 0,
    total_revenue DECIMAL(18, 4) NOT NULL DEFAULT 0,
    avg_rating DECIMAL(3, 2) DEFAULT NULL,
    rating_count INTEGER NOT NULL DEFAULT 0,
    
    -- Ownership
    seller_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    
    -- Timestamps
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    -- Constraints
    CONSTRAINT valid_shares CHECK (creator_share + platform_share = 100.00)
);

-- ============================================
-- TABLE: listing_hires
-- Records of agent rentals
-- ============================================
CREATE TABLE IF NOT EXISTS listing_hires (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- The rental
    listing_id UUID NOT NULL REFERENCES agent_listings(id) ON DELETE CASCADE,
    buyer_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    
    -- Task reference
    task_id TEXT,
    task_description TEXT,
    
    -- Payment
    amount_paid DECIMAL(18, 4) NOT NULL,
    creator_earned DECIMAL(18, 4) NOT NULL,
    platform_earned DECIMAL(18, 4) NOT NULL,
    transaction_id UUID REFERENCES transactions(id),
    
    -- Status
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'running', 'completed', 'failed', 'refunded')),
    
    -- Result
    task_success BOOLEAN,
    duration_ms INTEGER,
    
    -- Timestamps
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

-- ============================================
-- TABLE: listing_ratings
-- User reviews of hired agents
-- ============================================
CREATE TABLE IF NOT EXISTS listing_ratings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Links
    listing_id UUID NOT NULL REFERENCES agent_listings(id) ON DELETE CASCADE,
    hire_id UUID NOT NULL REFERENCES listing_hires(id) ON DELETE CASCADE,
    reviewer_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    
    -- Rating
    score INTEGER NOT NULL CHECK (score >= 1 AND score <= 5),
    review TEXT,
    
    -- Timestamps
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    -- One rating per hire
    CONSTRAINT unique_hire_rating UNIQUE (hire_id)
);

-- ============================================
-- TABLE: platform_treasury
-- Platform's earnings wallet
-- ============================================
CREATE TABLE IF NOT EXISTS platform_treasury (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    balance DECIMAL(18, 4) NOT NULL DEFAULT 0,
    total_collected DECIMAL(18, 4) NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Initialize platform treasury
INSERT INTO platform_treasury (id, balance, total_collected)
VALUES ('00000000-0000-0000-0000-000000000001', 0, 0)
ON CONFLICT DO NOTHING;

-- ============================================
-- INDEXES
-- ============================================
CREATE INDEX IF NOT EXISTS idx_listings_seller ON agent_listings(seller_id);
CREATE INDEX IF NOT EXISTS idx_listings_status ON agent_listings(status);
CREATE INDEX IF NOT EXISTS idx_listings_category ON agent_listings(category);
CREATE INDEX IF NOT EXISTS idx_listings_rating ON agent_listings(avg_rating DESC NULLS LAST);
CREATE INDEX IF NOT EXISTS idx_hires_listing ON listing_hires(listing_id);
CREATE INDEX IF NOT EXISTS idx_hires_buyer ON listing_hires(buyer_id);
CREATE INDEX IF NOT EXISTS idx_ratings_listing ON listing_ratings(listing_id);

-- ============================================
-- RLS POLICIES
-- ============================================
ALTER TABLE agent_listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE listing_hires ENABLE ROW LEVEL SECURITY;
ALTER TABLE listing_ratings ENABLE ROW LEVEL SECURITY;

-- Listings: Public read, owner write
CREATE POLICY "Anyone can view active listings"
    ON agent_listings FOR SELECT
    USING (status = 'active');

CREATE POLICY "Sellers can view own listings"
    ON agent_listings FOR SELECT
    USING (seller_id = auth.uid());

CREATE POLICY "Sellers can create listings"
    ON agent_listings FOR INSERT
    WITH CHECK (seller_id = auth.uid());

CREATE POLICY "Sellers can update own listings"
    ON agent_listings FOR UPDATE
    USING (seller_id = auth.uid());

-- Hires: Buyer and seller can view
CREATE POLICY "Buyers can view own hires"
    ON listing_hires FOR SELECT
    USING (buyer_id = auth.uid());

CREATE POLICY "Sellers can view hires of their listings"
    ON listing_hires FOR SELECT
    USING (EXISTS (
        SELECT 1 FROM agent_listings 
        WHERE agent_listings.id = listing_hires.listing_id 
        AND agent_listings.seller_id = auth.uid()
    ));

-- Ratings: Public read, reviewer write
CREATE POLICY "Anyone can view ratings"
    ON listing_ratings FOR SELECT
    USING (true);

CREATE POLICY "Reviewers can create ratings"
    ON listing_ratings FOR INSERT
    WITH CHECK (reviewer_id = auth.uid());

-- ============================================
-- FUNCTION: Hire an agent from the marketplace
-- ============================================
CREATE OR REPLACE FUNCTION hire_marketplace_agent(
    p_listing_id UUID,
    p_buyer_id UUID,
    p_task_description TEXT
)
RETURNS JSONB AS $$
DECLARE
    v_listing agent_listings%ROWTYPE;
    v_buyer_wallet_id UUID;
    v_seller_wallet_id UUID;
    v_buyer_balance DECIMAL(18, 4);
    v_creator_earned DECIMAL(18, 4);
    v_platform_earned DECIMAL(18, 4);
    v_hire_id UUID;
    v_tx_id UUID;
BEGIN
    -- Get listing
    SELECT * INTO v_listing FROM agent_listings WHERE id = p_listing_id AND status = 'active';
    
    IF v_listing IS NULL THEN
        RETURN jsonb_build_object('success', false, 'error', 'Listing not found or not active');
    END IF;
    
    -- Prevent self-hire
    IF v_listing.seller_id = p_buyer_id THEN
        RETURN jsonb_build_object('success', false, 'error', 'Cannot hire your own agent');
    END IF;
    
    -- Get buyer wallet
    SELECT id, balance INTO v_buyer_wallet_id, v_buyer_balance
    FROM agent_wallets 
    WHERE owner_id = p_buyer_id 
    LIMIT 1;
    
    IF v_buyer_wallet_id IS NULL OR v_buyer_balance < v_listing.price_per_task THEN
        RETURN jsonb_build_object('success', false, 'error', 'Insufficient balance');
    END IF;
    
    -- Get or create seller wallet
    SELECT id INTO v_seller_wallet_id
    FROM agent_wallets 
    WHERE owner_id = v_listing.seller_id 
    LIMIT 1;
    
    IF v_seller_wallet_id IS NULL THEN
        INSERT INTO agent_wallets (owner_id, agent_type)
        VALUES (v_listing.seller_id, 'general')
        RETURNING id INTO v_seller_wallet_id;
    END IF;
    
    -- Calculate split
    v_creator_earned := v_listing.price_per_task * (v_listing.creator_share / 100);
    v_platform_earned := v_listing.price_per_task * (v_listing.platform_share / 100);
    
    -- Deduct from buyer
    UPDATE agent_wallets 
    SET balance = balance - v_listing.price_per_task,
        total_spent = total_spent + v_listing.price_per_task
    WHERE id = v_buyer_wallet_id;
    
    -- Pay creator
    UPDATE agent_wallets 
    SET balance = balance + v_creator_earned,
        total_earned = total_earned + v_creator_earned
    WHERE id = v_seller_wallet_id;
    
    -- Pay platform
    UPDATE platform_treasury 
    SET balance = balance + v_platform_earned,
        total_collected = total_collected + v_platform_earned,
        updated_at = NOW()
    WHERE id = '00000000-0000-0000-0000-000000000001';
    
    -- Create transaction record
    INSERT INTO transactions (from_wallet_id, to_wallet_id, amount, transaction_type, description)
    VALUES (v_buyer_wallet_id, v_seller_wallet_id, v_creator_earned, 'transfer', 'Marketplace hire: ' || v_listing.title)
    RETURNING id INTO v_tx_id;
    
    -- Create hire record
    INSERT INTO listing_hires (listing_id, buyer_id, task_description, amount_paid, creator_earned, platform_earned, transaction_id, status)
    VALUES (p_listing_id, p_buyer_id, p_task_description, v_listing.price_per_task, v_creator_earned, v_platform_earned, v_tx_id, 'pending')
    RETURNING id INTO v_hire_id;
    
    -- Update listing stats
    UPDATE agent_listings 
    SET total_hires = total_hires + 1,
        current_hires = current_hires + 1,
        total_revenue = total_revenue + v_listing.price_per_task,
        updated_at = NOW()
    WHERE id = p_listing_id;
    
    RETURN jsonb_build_object(
        'success', true,
        'hire_id', v_hire_id,
        'agent_dna_id', v_listing.agent_dna_id,
        'amount_paid', v_listing.price_per_task,
        'creator_earned', v_creator_earned,
        'platform_earned', v_platform_earned
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- FUNCTION: Rate a hired agent
-- ============================================
CREATE OR REPLACE FUNCTION rate_hired_agent(
    p_hire_id UUID,
    p_reviewer_id UUID,
    p_score INTEGER,
    p_review TEXT DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
    v_hire listing_hires%ROWTYPE;
    v_listing_id UUID;
    v_new_avg DECIMAL(3, 2);
    v_new_count INTEGER;
BEGIN
    -- Get hire
    SELECT * INTO v_hire FROM listing_hires WHERE id = p_hire_id;
    
    IF v_hire IS NULL THEN
        RETURN jsonb_build_object('success', false, 'error', 'Hire not found');
    END IF;
    
    IF v_hire.buyer_id != p_reviewer_id THEN
        RETURN jsonb_build_object('success', false, 'error', 'Only the buyer can rate');
    END IF;
    
    IF v_hire.status NOT IN ('completed', 'failed') THEN
        RETURN jsonb_build_object('success', false, 'error', 'Task not yet completed');
    END IF;
    
    -- Insert rating
    INSERT INTO listing_ratings (listing_id, hire_id, reviewer_id, score, review)
    VALUES (v_hire.listing_id, p_hire_id, p_reviewer_id, p_score, p_review)
    ON CONFLICT (hire_id) DO UPDATE SET score = p_score, review = p_review;
    
    -- Update listing average
    SELECT AVG(score), COUNT(*) INTO v_new_avg, v_new_count
    FROM listing_ratings
    WHERE listing_id = v_hire.listing_id;
    
    UPDATE agent_listings 
    SET avg_rating = v_new_avg, rating_count = v_new_count
    WHERE id = v_hire.listing_id;
    
    RETURN jsonb_build_object('success', true, 'new_avg_rating', v_new_avg);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- TRIGGERS
-- ============================================
CREATE TRIGGER trigger_listings_updated
    BEFORE UPDATE ON agent_listings
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at();
