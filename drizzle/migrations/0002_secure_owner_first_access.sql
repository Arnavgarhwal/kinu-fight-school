CREATE TABLE IF NOT EXISTS public.owner_setup (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  invitation_sent boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.owner_setup TO service_role;
ALTER TABLE public.owner_setup ENABLE ROW LEVEL SECURITY;