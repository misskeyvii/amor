import { supabaseAdmin } from '@/lib/supabase';

export interface RefillLog {
  id: string;
  product_id: string;
  product_name: string;
  shop_id: string;
  shop_name: string;
  quantity: number;
  type: 'gas_refill' | 'stock_restock';
  notes: string;
  created_at: string;
}

export async function getRefillLogs(): Promise<RefillLog[]> {
  const { data, error } = await supabaseAdmin
    .from('refill_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw error;
  return data ?? [];
}

export async function createRefillLog(log: Omit<RefillLog, 'id' | 'created_at'>): Promise<void> {
  const id = `refill-${Date.now()}`;
  const { error } = await supabaseAdmin.from('refill_logs').insert({ id, ...log });
  if (error) throw error;
}
