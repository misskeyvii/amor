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

const CACHE_KEY = 'auth_user';

function saveCache(u: AuthUser) {
  localStorage.setItem(CACHE_KEY, JSON.stringify(u));
}

function loadCache(): AuthUser | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function clearCache() {
  localStorage.removeItem(CACHE_KEY);
}

async function fetchAuthUser(userId: string, email: string): Promise<AuthUser | null> {
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (!profile) return null;

  let shopName: string | null = null;
  if (profile.shop_id) {
    const { data: shop } = await supabase
      .from('shops')
      .select('name')
      .eq('id', profile.shop_id)
      .maybeSingle();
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
  const [user, setUser] = useState<AuthUser | null>(loadCache);
  const [loading, setLoading] = useState(!loadCache());

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session?.user) {
        clearCache();
        setUser(null);
        setLoading(false);
        return;
      }

      const cached = loadCache();
      if (cached && cached.id === session.user.id) {
        setUser(cached);
        setLoading(false);
        return;
      }

      const u = await fetchAuthUser(session.user.id, session.user.email ?? '');
      if (u) {
        saveCache(u);
        setUser(u);
      } else {
        clearCache();
        setUser(null);
      }
      setLoading(false);
    });
  }, []);

  const login = useCallback(async (email: string, password: string): Promise<boolean> => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    // Debug: log auth response to help trace client-side failures
    // eslint-disable-next-line no-console
    console.debug('auth.signInWithPassword response', { data, error });
    if (error || !data.session) return false;

    // Log session object
    // eslint-disable-next-line no-console
    console.debug('auth session', data.session);

    const u = await fetchAuthUser(data.session.user.id, email);
    // eslint-disable-next-line no-console
    console.debug('fetched profile', u);
    if (u) {
      saveCache(u);
      setUser(u);
      return true;
    }

    // If profile is missing or restricted by RLS, check if this is the super admin email
    // eslint-disable-next-line no-console
    console.debug('profile missing or inaccessible, checking for super admin');
    const isAdminEmail = email === 'amor@ent.com';
    const fallback = {
      id: data.session.user.id,
      email,
      name: isAdminEmail ? 'Amor Admin' : email,
      role: isAdminEmail ? 'admin' : 'employee',
      shopId: null,
      shopName: null,
    } as AuthUser;
    saveCache(fallback);
    setUser(fallback);
    return true;
  }, []);

  const logout = useCallback(async () => {
    await supabase.auth.signOut();
    clearCache();
    setUser(null);
  }, []);

  return { user, login, logout, loading };
}
