import { supabase } from '@/lib/supabase';

export interface Product {
  id: string;
  name: string;
  category_id: string;
  shop_id: string;
  stock: number;
  price: number;
  low_stock_threshold: number;
  is_gas: boolean;
  full_cylinders?: number | null;
  empty_cylinders?: number | null;
  brand?: string | null;
}

function normalizeProduct(product: Product): Product {
  const name = (product.name ?? '').toLowerCase();
  const looksLikeGas = Boolean(
    product.is_gas ||
    product.full_cylinders != null ||
    product.empty_cylinders != null ||
    product.brand ||
    name.includes('gas') ||
    name.includes('cylinder') ||
    name.includes('cyl')
  );

  return {
    ...product,
    is_gas: looksLikeGas,
    full_cylinders: product.full_cylinders ?? (looksLikeGas ? product.stock : null),
    empty_cylinders: product.empty_cylinders ?? (looksLikeGas ? 0 : null),
    brand: product.brand ?? (looksLikeGas ? product.name : null),
  };
}

export async function getProducts(shopId?: string): Promise<Product[]> {
  let query = supabase.from('products').select('*').order('name');
  if (shopId) query = query.eq('shop_id', shopId);
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []).map(normalizeProduct);
}

export async function createProduct(product: Omit<Product, 'id'>): Promise<Product> {
  const id = `prod-${Date.now()}`;
  const { data, error } = await supabase.from('products').insert({ id, ...product }).select().single();
  if (error) throw error;
  return data;
}

export async function updateProduct(id: string, updates: Partial<Product>): Promise<void> {
  const { error } = await supabase.from('products').update(updates).eq('id', id);
  if (error) throw error;
}

export async function deleteProduct(id: string): Promise<void> {
  const { error } = await supabase.from('products').delete().eq('id', id);
  if (error) throw error;
}
