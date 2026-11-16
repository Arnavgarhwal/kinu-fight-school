DROP POLICY IF EXISTS "complaints: public can submit" ON public.complaints;
CREATE POLICY "complaints: public can submit"
ON public.complaints
FOR INSERT
TO anon
WITH CHECK (
  length(btrim(name)) BETWEEN 1 AND 120
  AND length(btrim(kind)) BETWEEN 1 AND 40
  AND length(btrim(message)) BETWEEN 1 AND 5000
  AND (email IS NULL OR length(btrim(email)) BETWEEN 3 AND 254)
  AND (phone IS NULL OR length(btrim(phone)) BETWEEN 3 AND 32)
  AND status = 'new'
  AND resolved_at IS NULL
);