import { supabaseAdmin } from '@/lib/supabase';

export interface Profile {
  id: string;
  name: string;
  role: 'admin' | 'employee';
  shop_id: string | null;
}

export async function getProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabaseAdmin
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();
  if (error) return null;
  return data;
}

export async function getProfiles(): Promise<Profile[]> {
  const { data, error } = await supabaseAdmin.from('profiles').select('*').order('name');
  if (error) throw error;
  return data ?? [];
}

export async function createProfile(profile: Profile): Promise<void> {
  const { error } = await supabaseAdmin.from('profiles').upsert(profile);
  if (error) throw error;
}

export async function updateProfile(id: string, updates: Partial<Profile>): Promise<void> {
  const { error } = await supabaseAdmin.from('profiles').update(updates).eq('id', id);
  if (error) throw error;
}

export async function deleteProfile(id: string): Promise<void> {
  const { error } = await supabaseAdmin.from('profiles').delete().eq('id', id);
  if (error) throw error;
}
