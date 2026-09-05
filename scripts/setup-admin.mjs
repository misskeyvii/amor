import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_KEY;
if (!url || !serviceKey) {
  console.error('Set SUPABASE_URL and SUPABASE_SERVICE_KEY in your environment.');
  process.exit(1);
}

const supabase = createClient(url, serviceKey, { auth: { persistSession: false } });

async function run() {
  // First, check if user amor@ent.com exists
  const { data: { users }, error: listErr } = await supabase.auth.admin.listUsers();
  if (listErr) {
    console.error('Failed to list users', listErr);
    process.exit(1);
  }
  
  const adminUser = users?.find(u => u.email === 'amor@ent.com');
  
  if (!adminUser) {
    console.error('User amor@ent.com not found. Create the user first via Supabase dashboard or the app.');
    process.exit(1);
  }
  
  console.log('Found admin user id:', adminUser.id, 'email:', adminUser.email);
  
  // Upsert admin profile with correct UUID
  const { error: upsertErr } = await supabase
    .from('profiles')
    .upsert({
      id: adminUser.id,
      name: 'Amor Admin',
      role: 'admin',
      shop_id: null
    }, { onConflict: 'id' });
  
  if (upsertErr) {
    console.error('Failed to upsert profile', upsertErr);
    process.exit(1);
  }
  
  console.log('Admin profile created/updated successfully');
  
  // Verify
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', adminUser.id)
    .single();
  console.log('Profile:', profile);
}

run().catch(err => { console.error(err); process.exit(1); });