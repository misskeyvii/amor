import { createClient } from '@supabase/supabase-js';

function getRequiredEnv(name: string): string {
  const value = import.meta.env[name];
  if (!value) {
    throw new Error(`Environment variable ${name} is required. Add it to your .env file.`);
  }
  return value as string;
}

const supabaseUrl = getRequiredEnv('VITE_SUPABASE_URL');
const supabaseAnonKey = getRequiredEnv('VITE_SUPABASE_ANON_KEY');
const supabaseServiceKey = getRequiredEnv('VITE_SUPABASE_SERVICE_KEY');

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Admin client with service role - only used for user management.
export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});
