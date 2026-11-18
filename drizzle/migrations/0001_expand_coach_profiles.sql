ALTER TABLE public.coaches
  ADD COLUMN IF NOT EXISTS experience text,
  ADD COLUMN IF NOT EXISTS contact_email text,
  ADD COLUMN IF NOT EXISTS contact_phone text;

GRANT SELECT ON public.coaches TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.coaches TO service_role;

CREATE UNIQUE INDEX IF NOT EXISTS coaches_single_head_coach_idx
  ON public.coaches (role)
  WHERE role = 'Head Coach';