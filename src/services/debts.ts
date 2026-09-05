import { supabase } from '@/lib/supabase';

export interface Debt {
  id: string;
  shop_id: string;
  shop_name: string;
  product_id: string | null;
  product_name: string;
  category: string;
  brand?: string | null;
  quantity: number;
  price: number;
  total: number;
  employee_name: string;
  customer_name: string;
  customer_phone?: string | null;
  debt_date: string;
  gas_sale_type: 'swap' | 'outright';
  status: 'pending' | 'approved' | 'cleared';
  approved_by?: string | null;
  approved_at?: string | null;
  cleared_by?: string | null;
  cleared_at?: string | null;
  notes?: string | null;
}

export async function getDebts(filters?: { shopId?: string; status?: string }): Promise<Debt[]> {
  let query = supabase.from('debts').select('*').order('debt_date', { ascending: false });
  if (filters?.shopId) query = query.eq('shop_id', filters.shopId);
  if (filters?.status) query = query.eq('status', filters.status);
  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function createDebt(debt: Omit<Debt, 'id' | 'status' | 'approved_by' | 'approved_at' | 'cleared_by' | 'cleared_at'>): Promise<Debt> {
  const id = `debt-${Date.now()}`;
  const { data, error } = await supabase.from('debts').insert({ 
    id, 
    ...debt, 
    status: 'pending' 
  }).select().single();
  if (error) throw error;
  return data;
}

export async function approveDebt(id: string, adminName: string): Promise<void> {
  const { error } = await supabase.from('debts').update({ 
    status: 'approved',
    approved_by: adminName,
    approved_at: new Date().toISOString()
  }).eq('id', id);
  if (error) throw error;
}

export async function clearDebt(id: string, adminName: string): Promise<void> {
  const { error } = await supabase.from('debts').update({ 
    status: 'cleared',
    cleared_by: adminName,
    cleared_at: new Date().toISOString()
  }).eq('id', id);
  if (error) throw error;
}

export async function deleteDebt(id: string): Promise<void> {
  const { error } = await supabase.from('debts').delete().eq('id', id);
  if (error) throw error;
}
