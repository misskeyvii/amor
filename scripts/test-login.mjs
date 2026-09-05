import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://lrnmyfnyoluwaylhlzhc.supabase.co';
const anonKey = 'sb_publishable_q69dFdcd2bfvcRYyuiqBrQ_i57B6nxA';
const supabase = createClient(supabaseUrl, anonKey);

async function run(){
  const res = await supabase.auth.signInWithPassword({ email: 'amor@ent.com', password: '123456' });
  console.log(JSON.stringify(res, null, 2));
}
run().catch(err=>{ console.error(err); process.exit(1); });
