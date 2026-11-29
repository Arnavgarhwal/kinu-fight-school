ALTER TABLE public.owner_setup
  ADD COLUMN IF NOT EXISTS password_set_at timestamp with time zone;

CREATE OR REPLACE FUNCTION public.mark_owner_password_setup(_user_id uuid, _email text, _token_hash text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  setup_row public.owner_setup%ROWTYPE;
BEGIN
  SELECT * INTO setup_row
  FROM public.owner_setup
  WHERE singleton = true
  FOR UPDATE;

  IF NOT FOUND
    OR setup_row.invitation_sent IS DISTINCT FROM true
    OR setup_row.completed_at IS NOT NULL
    OR setup_row.setup_token_hash IS DISTINCT FROM _token_hash
    OR setup_row.owner_email IS NULL
    OR lower(setup_row.owner_email) <> lower(coalesce(_email, ''))
    OR setup_row.owner_username IS NULL
  THEN
    RETURN false;
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE role = 'super_admin'::public.app_role
  ) THEN
    RETURN false;
  END IF;

  UPDATE public.owner_setup
  SET password_set_at = COALESCE(password_set_at, now()),
      updated_at = now()
  WHERE singleton = true;

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.mark_owner_password_setup(uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.mark_owner_password_setup(uuid, text, text) TO service_role;

CREATE OR REPLACE FUNCTION public.complete_initial_owner_setup(_user_id uuid, _email text, _token_hash text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  setup_row public.owner_setup%ROWTYPE;
BEGIN
  SELECT * INTO setup_row
  FROM public.owner_setup
  WHERE singleton = true
  FOR UPDATE;

  IF NOT FOUND
    OR setup_row.invitation_sent IS DISTINCT FROM true
    OR setup_row.password_set_at IS NULL
    OR setup_row.completed_at IS NOT NULL
    OR setup_row.setup_token_hash IS DISTINCT FROM _token_hash
    OR setup_row.owner_email IS NULL
    OR setup_row.owner_username IS NULL
    OR lower(setup_row.owner_email) <> lower(coalesce(_email, ''))
  THEN
    RETURN false;
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE role = 'super_admin'::public.app_role
  ) THEN
    RETURN false;
  END IF;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (_user_id, 'super_admin'::public.app_role);

  INSERT INTO public.profiles (
    user_id, display_name, username, contact_email,
    is_disabled, must_set_password, created_by
  ) VALUES (
    _user_id, 'Arnav Garhwal', setup_row.owner_username, setup_row.owner_email,
    false, false, _user_id
  )
  ON CONFLICT (user_id) DO UPDATE SET
    display_name = EXCLUDED.display_name,
    username = EXCLUDED.username,
    contact_email = EXCLUDED.contact_email,
    is_disabled = false,
    must_set_password = false,
    created_by = EXCLUDED.created_by;

  UPDATE public.owner_setup
  SET completed_at = now(),
      owner_user_id = _user_id,
      setup_token_hash = NULL,
      updated_at = now()
  WHERE singleton = true;

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.complete_initial_owner_setup(uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.complete_initial_owner_setup(uuid, text, text) TO service_role;