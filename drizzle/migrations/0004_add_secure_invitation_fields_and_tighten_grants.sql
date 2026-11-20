ALTER TABLE public.invitations
  ADD COLUMN IF NOT EXISTS display_name text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS username text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS permissions jsonb NOT NULL DEFAULT '[]'::jsonb;

REVOKE ALL ON public.owner_setup FROM anon, authenticated;
GRANT ALL ON public.owner_setup TO service_role;
REVOKE ALL ON public.invitations FROM anon, authenticated;
GRANT ALL ON public.invitations TO service_role;
REVOKE INSERT, UPDATE, DELETE ON public.coaches FROM anon, authenticated;
GRANT SELECT ON public.coaches TO anon, authenticated;
GRANT ALL ON public.coaches TO service_role;

REVOKE ALL ON public.login_attempts FROM anon, authenticated;
GRANT ALL ON public.login_attempts TO service_role;
REVOKE ALL ON public.mfa_backup_codes FROM anon, authenticated;
GRANT ALL ON public.mfa_backup_codes TO service_role;
REVOKE ALL ON public.mfa_session_grants FROM anon, authenticated;
GRANT ALL ON public.mfa_session_grants TO service_role;
REVOKE ALL ON public.site_settings FROM anon;
GRANT SELECT ON public.site_settings TO authenticated;
GRANT ALL ON public.site_settings TO service_role;