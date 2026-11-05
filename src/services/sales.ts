import { supabase } from '@/lib/supabase';

export interface Sale {
  id: string;
  employee_id?: string | null;
  shop_id: string;
  shop_name: string;
  product_id: string | null;
  product_name: string;
  category: string;
  brand?: string | null;
  quantity: number;
  original_price: number;
  price: number;
  total: number;
  employee_name: string;
  sale_date: string;
  payment_method: 'cash' | 'mpesa';
  is_bargained: boolean;
  gas_sale_type?: 'swap' | 'outright' | null;
}

export async function getSales(filters?: { shopId?: string; date?: string }): Promise<Sale[]> {
  const buildQuery = () => {
    let query = supabase.from('sales').select('*').order('sale_date', { ascending: false });
    if (filters?.shopId) query = query.eq('shop_id', filters.shopId);
    if (filters?.date) {
      const endDate = new Date(`${filters.date}T00:00:00.000Z`);
      endDate.setUTCDate(endDate.getUTCDate() + 1);
      query = query.gte('sale_date', `${filters.date}T00:00:00.000Z`).lt('sale_date', endDate.toISOString());
    }
    return query;
  };

  const sales: Sale[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await buildQuery().range(from, from + 999);
    if (error) throw error;
    const page = data ?? [];
    sales.push(...page);
    if (page.length < 1000) return sales;
  }
}

export async function createSale(sale: Omit<Sale, 'id'>): Promise<Sale> {
  const id = `sale-${Date.now()}`;
  const { data, error } = await supabase.from('sales').insert({ id, ...sale }).select().single();
  if (error) throw error;
  return data;
}

export async function recordSale(sale: Omit<Sale, 'id'> & { gas_sale_type?: 'swap' | 'outright' }): Promise<Sale> {
  const { data, error } = await supabase.rpc('record_sale', {
    p_shop_id: sale.shop_id,
    p_shop_name: sale.shop_name,
    p_product_id: sale.product_id,
    p_product_name: sale.product_name,
    p_category: sale.category,
    p_brand: sale.brand ?? null,
    p_quantity: sale.quantity,
    p_original_price: sale.original_price,
    p_price: sale.price,
    p_total: sale.total,
    p_employee_name: sale.employee_name,
    p_payment_method: sale.payment_method,
    p_is_bargained: sale.is_bargained,
    p_gas_sale_type: sale.gas_sale_type ?? 'swap',
  });

  if (error) throw error;
  return data as Sale;
}

export async function deleteSale(id: string): Promise<void> {
  const { error } = await supabase.from('sales').delete().eq('id', id);
  if (error) throw error;
}

export async function returnSale(id: string): Promise<void> {
  const { error } = await supabase.rpc('return_sale', { p_sale_id: id });
  if (error) throw error;
}
