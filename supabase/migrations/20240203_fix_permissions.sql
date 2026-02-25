-- FIX PERMISSIONS (Idempotent)
-- Run this to insure all policies are correctly applied, even if they already exist.

-- 1. Portfolios
ALTER TABLE portfolios ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read portfolios" ON portfolios;
CREATE POLICY "Public read portfolios" ON portfolios FOR SELECT USING (true);

DROP POLICY IF EXISTS "Service write portfolios" ON portfolios;
CREATE POLICY "Service write portfolios" ON portfolios FOR ALL USING (true) WITH CHECK (true);

-- 2. Transactions
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read transactions" ON transactions;
CREATE POLICY "Public read transactions" ON transactions FOR SELECT USING (true);

DROP POLICY IF EXISTS "Service write transactions" ON transactions;
CREATE POLICY "Service write transactions" ON transactions FOR ALL USING (true) WITH CHECK (true);
