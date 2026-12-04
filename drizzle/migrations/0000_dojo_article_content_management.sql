CREATE TABLE public.dojo_testimonials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dojo_id uuid NOT NULL REFERENCES public.dojos(id) ON DELETE CASCADE,
  student_name text NOT NULL,
  quote text NOT NULL,
  display_order integer NOT NULL DEFAULT 0,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.dojo_testimonials TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.dojo_testimonials TO authenticated;
GRANT ALL ON public.dojo_testimonials TO service_role;
ALTER TABLE public.dojo_testimonials ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public can view published dojo testimonials"
  ON public.dojo_testimonials FOR SELECT TO anon, authenticated
  USING (is_published AND public.is_public_dojo(dojo_id));
CREATE POLICY "Verified super-admins manage dojo testimonials"
  ON public.dojo_testimonials FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'super_admin'::public.app_role) AND public.mfa_verified())
  WITH CHECK (public.has_role(auth.uid(), 'super_admin'::public.app_role) AND public.mfa_verified());

CREATE TABLE public.articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  excerpt text NOT NULL DEFAULT '',
  body text NOT NULL,
  cover_image_path text,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.articles TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.articles TO authenticated;
GRANT ALL ON public.articles TO service_role;
ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public can view published articles"
  ON public.articles FOR SELECT TO anon, authenticated
  USING (status = 'published');
CREATE POLICY "Verified super-admins manage articles"
  ON public.articles FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'super_admin'::public.app_role) AND public.mfa_verified())
  WITH CHECK (public.has_role(auth.uid(), 'super_admin'::public.app_role) AND public.mfa_verified());

GRANT SELECT, INSERT, UPDATE ON public.dojos TO authenticated;
GRANT ALL ON public.dojos TO service_role;
CREATE POLICY "Verified super-admins manage dojo locations"
  ON public.dojos FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'super_admin'::public.app_role) AND public.mfa_verified())
  WITH CHECK (public.has_role(auth.uid(), 'super_admin'::public.app_role) AND public.mfa_verified());

GRANT SELECT, INSERT, UPDATE, DELETE ON public.dojo_class_slots TO authenticated;
GRANT ALL ON public.dojo_class_slots TO service_role;
CREATE POLICY "Verified super-admins manage dojo class slots"
  ON public.dojo_class_slots FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'super_admin'::public.app_role) AND public.mfa_verified())
  WITH CHECK (public.has_role(auth.uid(), 'super_admin'::public.app_role) AND public.mfa_verified());

CREATE POLICY "Verified super-admins manage academy article images"
  ON storage.objects FOR ALL TO authenticated
  USING (
    bucket_id = 'academy-article-images'
    AND public.has_role(auth.uid(), 'super_admin'::public.app_role)
    AND public.mfa_verified()
  )
  WITH CHECK (
    bucket_id = 'academy-article-images'
    AND public.has_role(auth.uid(), 'super_admin'::public.app_role)
    AND public.mfa_verified()
  );