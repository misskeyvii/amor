import { supabase } from '@/lib/supabase';

export interface GasDelivery {
  id: string;
  shop_id: string;
  shop_name: string;
  cylinder_size: string;
  quantity: number;
  price_per_unit: number;
  total: number;
  employee_name: string;
  delivery_date: string;
  notes: string;
}

export async function getGasDeliveries(shopId?: string): Promise<GasDelivery[]> {
  let query = supabase.from('gas_deliveries').select('*').order('delivery_date', { ascending: false });
  if (shopId) query = query.eq('shop_id', shopId);
  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function createGasDelivery(entry: Omit<GasDelivery, 'id'>): Promise<GasDelivery> {
  const id = `gas-${Date.now()}`;
  const { data, error } = await supabase.from('gas_deliveries').insert({ id, ...entry }).select().single();
  if (error) throw error;
  return data;
}
