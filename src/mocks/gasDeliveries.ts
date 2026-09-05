export interface GasDelivery {
  id: string;
  shopId: string;
  shopName: string;
  cylinderSize: string;
  quantity: number;
  pricePerUnit: number;
  total: number;
  employeeName: string;
  deliveryDate: string;
  notes: string;
}

export const mockGasDeliveries: GasDelivery[] = [];
