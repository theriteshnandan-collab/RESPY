-- ============================================
-- AUTOCORP GENESIS SEED
-- Populating the world with standard agents and economy
-- ============================================

-- 1. Create a "System User" (Virtual owner for initial agents)
-- NOTE: In production, these would be real users. 
-- For simulation, we'll assume the current user owns them or we insert a placeholder if needed.
-- We will use the executing user's ID in the API, but here we setup global configs.

-- 2. Payroll Config (Fair Pay for Honest Work)
DELETE FROM payroll_config;
INSERT INTO payroll_config (agent_type, base_reward, success_multiplier, quality_bonus, speed_bonus, failure_penalty) VALUES
('sales', 15.00, 1.5, 10.00, 5.00, 2.00),     -- High risk, high reward
('coder', 20.00, 1.2, 15.00, 5.00, 5.00),     -- High skill
('research', 12.00, 1.1, 5.00, 3.00, 1.00),   -- Steady work
('general', 10.00, 1.0, 5.00, 2.00, 1.00);    -- Baseline

-- 3. Initial Platform Treasury
INSERT INTO platform_treasury (id, balance, total_collected)
VALUES ('00000000-0000-0000-0000-000000000001', 1000.00, 0)
ON CONFLICT (id) DO NOTHING;

-- 4. Sample Agent DNA (Templates)
-- We insert these without an owner so they can be public templates? 
-- Actually, we'll let the user create them via the simulation script to ensure valid owner_id.
