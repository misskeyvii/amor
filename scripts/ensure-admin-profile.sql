BEGIN;

-- 1) Ensure amor@ent.com is an admin profile
INSERT INTO public.profiles (id, name, role, shop_id)
VALUES ('295dbf24-1ca4-458e-b5f4-2d039c25f60a', 'Amor Admin', 'admin', NULL)
ON CONFLICT (id) DO UPDATE
  SET name = EXCLUDED.name,
      role = EXCLUDED.role,
      shop_id = EXCLUDED.shop_id;

-- 2) Enable RLS on profiles and apply safe policies
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS select_own_profile ON public.profiles;
DROP POLICY IF EXISTS update_own_profile ON public.profiles;
DROP POLICY IF EXISTS admin_manage_profiles ON public.profiles;

CREATE POLICY select_own_profile ON public.profiles
  FOR SELECT
  USING ( auth.uid()::uuid = id );

CREATE POLICY update_own_profile ON public.profiles
  FOR UPDATE
  USING ( auth.uid()::uuid = id )
  WITH CHECK ( auth.uid()::uuid = id );

CREATE POLICY admin_manage_profiles ON public.profiles
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p WHERE p.id = auth.uid()::uuid AND p.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p WHERE p.id = auth.uid()::uuid AND p.role = 'admin'
    )
  );

COMMIT;
