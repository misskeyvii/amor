import { createClient } from '@supabase/supabase-js';

// Usage: node scripts/create-employee.mjs email password "Display Name" shop_id
// Ensure environment variables SUPABASE_URL and SUPABASE_SERVICE_KEY are set.

const [,, email, password, name = '', shop_id = null] = process.argv;
if (!email || !password) {
  console.error('Usage: node scripts/create-employee.mjs email password "Display Name" shop_id');
  process.exit(1);
}

const url = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_KEY;
if (!url || !serviceKey) {
  console.error('Set SUPABASE_URL and SUPABASE_SERVICE_KEY in your environment.');
  process.exit(1);
}

const admin = createClient(url, serviceKey, { auth: { persistSession: false } });

async function run() {
  // Create auth user via Admin API
  const { data: user, error: createErr } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    email_confirm_redirect_to: url,
  });
  if (createErr) {
    console.error('Failed to create auth user', createErr);
    process.exit(1);
  }
  console.log('created user id', user.id);

  // Insert profile row
  const { data: profile, error: profileErr } = await admin
    .from('profiles')
    .insert({ id: user.id, name: name || email, role: 'employee', shop_id: shop_id || null });
  if (profileErr) {
    console.error('Failed to insert profile', profileErr);
    process.exit(1);
  }
  console.log('inserted profile', profile);
}

run().catch((err) => { console.error(err); process.exit(1); });
