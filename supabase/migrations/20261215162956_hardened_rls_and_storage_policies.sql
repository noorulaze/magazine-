-- ============================================================================
-- Migration 000002: Explicit RLS Deny Policies & Public-Write Lockdown
-- Resolves Supabase advisor lint 0008_rls_enabled_no_policy by making default-deny
-- access explicit for all private server-only tables while retaining strict revokes.
-- ============================================================================

DO $$
DECLARE
  private_tbl TEXT;
BEGIN
  FOREACH private_tbl IN ARRAY ARRAY[
    'app_settings',
    'rate_limits',
    'users',
    'subscribers',
    'notification_campaigns',
    'notification_deliveries',
    'audit_logs'
  ] LOOP
    IF NOT EXISTS (
      SELECT 1
      FROM pg_policies
      WHERE schemaname = 'public'
        AND tablename = private_tbl
        AND policyname = 'deny_client_access'
    ) THEN
      EXECUTE format(
        'CREATE POLICY deny_client_access ON public.%I FOR ALL TO anon, authenticated USING (FALSE) WITH CHECK (FALSE);',
        private_tbl
      );
    END IF;
  END LOOP;
END $$;
