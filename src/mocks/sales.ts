export type PaymentMethod = 'cash' | 'mpesa';

export interface SaleEntry {
  id: string;
  shopId: string;
  shopName: string;
  productId: string;
  productName: string;
  category: string;
  quantity: number;
  originalPrice: number;
  price: number;
  total: number;
  employeeName: string;
  saleDate: string;
  paymentMethod: PaymentMethod;
  isBargained: boolean;
}

export const mockSales: SaleEntry[] = [];
