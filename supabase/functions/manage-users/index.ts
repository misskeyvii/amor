import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function respond(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (request: Request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (request.method !== 'POST') return respond(405, { error: 'Method not allowed' });

  const authorization = request.headers.get('Authorization');
  if (!authorization) return respond(401, { error: 'Authentication required' });

  const projectUrl = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!projectUrl || !anonKey || !serviceRoleKey) {
    console.error('Supabase function environment is incomplete.');
    return respond(500, { error: 'User management is not configured' });
  }

  const userClient = createClient(projectUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
  });
  const { data: userData, error: userError } = await userClient.auth.getUser();
  if (userError || !userData.user) return respond(401, { error: 'Invalid authentication' });

  const { data: profile, error: profileError } = await userClient
    .from('profiles')
    .select('role')
    .eq('id', userData.user.id)
    .maybeSingle();
  if (profileError) {
    console.error('Failed to verify administrator profile:', profileError.message);
    return respond(500, { error: 'Could not verify administrator access' });
  }
  if (profile?.role !== 'admin') return respond(403, { error: 'Administrator access required' });

  const adminClient = createClient(projectUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return respond(400, { error: 'Request body must be valid JSON' });
  }

  if (body.action === 'create') {
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const role = body.role === 'admin' ? 'admin' : body.role === 'employee' ? 'employee' : null;
    const shopId = typeof body.shop_id === 'string' && body.shop_id ? body.shop_id : null;
    if (!email || password.length < 6 || !name || !role) {
      return respond(400, { error: 'A valid email, name, role, and password of at least 6 characters are required' });
    }

    const { data: created, error: createError } = await adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (createError) return respond(400, { error: createError.message });

    const { error: insertError } = await adminClient.from('profiles').insert({
      id: created.user.id,
      name,
      role,
      shop_id: shopId,
    });
    if (insertError) {
      const { error: rollbackError } = await adminClient.auth.admin.deleteUser(created.user.id);
      if (rollbackError) {
        console.error('Failed to roll back user after profile creation failed:', rollbackError.message);
      }
      return respond(500, { error: 'User was created but the profile could not be saved' });
    }
    return respond(201, { id: created.user.id });
  }

  if (body.action === 'delete') {
    const userId = typeof body.user_id === 'string' ? body.user_id : '';
    if (!userId) return respond(400, { error: 'A user id is required' });
    if (userId === userData.user.id) return respond(400, { error: 'You cannot delete your own account' });

    const { error: deleteUserError } = await adminClient.auth.admin.deleteUser(userId);
    if (deleteUserError) return respond(400, { error: deleteUserError.message });
    const { error: deleteProfileError } = await adminClient.from('profiles').delete().eq('id', userId);
    if (deleteProfileError) {
      console.error('Account was deleted, but profile cleanup failed:', deleteProfileError.message);
      return respond(500, { error: 'The account was deleted, but its profile could not be removed' });
    }
    return respond(200, { id: userId });
  }

  return respond(400, { error: 'Unsupported user management action' });
});
