-- ============================================================================
-- AUTOMATIC STORAGE PROTECTION
-- Run this in your Supabase SQL Editor to enable auto-cleanup
-- ============================================================================

-- 1. Create a function to delete old logs
create or replace function delete_old_logs()
returns void as $$
begin
  -- Delete logs older than 7 days
  delete from agent_logs where created_at < now() - interval '7 days';
end;
$$ language plpgsql;

-- 2. Optional: If you enabled the pg_cron extension, you can schedule this:
-- select cron.schedule('0 0 * * *', $$select delete_old_logs()$$);

-- ============================================================================
-- MANUAL CLEANUP QUERY
-- If your DB gets full, just run this line manually:
-- ============================================================================

-- DELETE FROM agent_logs WHERE created_at < now() - interval '3 days';
