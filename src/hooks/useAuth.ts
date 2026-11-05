import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'employee';
  shopId: string | null;
  shopName: string | null;
}

async function fetchAuthUser(userId: string, email: string): Promise<AuthUser | null> {
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('name,role,shop_id')
    .eq('id', userId)
    .maybeSingle();

  if (profileError) throw profileError;
  if (!profile) return null;

  let shopName: string | null = null;
  if (profile.shop_id) {
    const { data: shop, error: shopError } = await supabase
      .from('shops')
      .select('name')
      .eq('id', profile.shop_id)
      .maybeSingle();
    if (shopError) throw shopError;
    shopName = shop?.name ?? null;
  }

  return {
    id: userId,
    email,
    name: profile.name ?? email,
    role: profile.role ?? 'employee',
    shopId: profile.shop_id ?? null,
    shopName,
  };
}

export function useAuthState() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession()
      .then(async ({ data: { session }, error }) => {
        if (error) throw error;
        if (!session?.user) return;
        const authUser = await fetchAuthUser(session.user.id, session.user.email ?? '');
        if (!authUser) {
          await supabase.auth.signOut();
          throw new Error('The signed-in account does not have a profile.');
        }
        if (active) setUser(authUser);
      })
      .catch((error: unknown) => {
        console.error('Failed to restore the signed-in user profile:', error);
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const login = useCallback(async (email: string, password: string): Promise<void> => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    if (!data.session) throw new Error('Sign-in did not return an authenticated session.');

    const u = await fetchAuthUser(data.session.user.id, email);
    if (!u) {
      await supabase.auth.signOut();
      throw new Error('Your account does not have a profile. Ask an administrator to set it up.');
    }
    setUser(u);
  }, []);

  const logout = useCallback(async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    setUser(null);
  }, []);

  return { user, login, logout, loading };
}
