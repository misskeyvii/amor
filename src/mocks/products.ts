export interface Product {
  id: string;
  name: string;
  categoryId: string;
  shopId: string;
  stock: number;
  price: number;
  lowStockThreshold: number;
  isGas?: boolean;
  fullCylinders?: number;
  emptyCylinders?: number;
}

export const mockProducts: Product[] = [];
