import { supabase } from '@/lib/supabase';

export interface Shop {
  id: string;
  name: string;
  has_gas_delivery: boolean;
  color: string;
}

export interface Category {
  id: string;
  name: string;
  shop_id: string;
}

export async function getShops(): Promise<Shop[]> {
  const { data, error } = await supabase.from('shops').select('*').order('name');
  if (error) throw error;
  return data ?? [];
}

export async function getShop(id: string): Promise<Shop | null> {
  const { data, error } = await supabase.from('shops').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return data;
}

export async function createShop(shop: Omit<Shop, 'id'>): Promise<Shop> {
  const id = `shop-${Date.now()}`;
  const { data, error } = await supabase.from('shops').insert({ id, ...shop }).select().single();
  if (error) throw error;
  return data;
}

export async function getCategories(shopId?: string): Promise<Category[]> {
  let query = supabase.from('categories').select('*').order('name');
  if (shopId) query = query.eq('shop_id', shopId);
  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function getCategory(id: string): Promise<Category | null> {
  const { data, error } = await supabase.from('categories').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return data;
}

export async function createCategory(cat: { name: string; shop_id: string }): Promise<Category> {
  const id = `cat-${Date.now()}`;
  const { data, error } = await supabase.from('categories').insert({ id, ...cat }).select().single();
  if (error) throw error;
  return data;
}

export async function deleteCategory(id: string): Promise<void> {
  const { error } = await supabase.from('categories').delete().eq('id', id);
  if (error) throw error;
}
