import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_KEY;
if (!url || !serviceKey) {
  console.error('Set SUPABASE_URL and SUPABASE_SERVICE_KEY in your environment.');
  process.exit(1);
}

const supabase = createClient(url, serviceKey, { auth: { persistSession: false } });

const sql = `
BEGIN;
DROP POLICY IF EXISTS select_own_profile ON public.profiles;
DROP POLICY IF EXISTS update_own_profile ON public.profiles;
DROP POLICY IF EXISTS admin_manage_profiles ON public.profiles;

CREATE POLICY select_own_profile ON public.profiles
  FOR SELECT
  USING ( auth.uid() = id::text );

CREATE POLICY update_own_profile ON public.profiles
  FOR UPDATE
  USING ( auth.uid() = id::text )
  WITH CHECK ( auth.uid() = id::text );

CREATE POLICY admin_manage_profiles ON public.profiles
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'admin'
    )
  );
COMMIT;
`;

async function run() {
  const { data, error } = await supabase.rpc('sql', { query: sql });
  if (error) console.error('RPC error:', error);
  else console.log('Success:', data);
}

run().catch(e => console.error(e));