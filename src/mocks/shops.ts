export const mockShops = [
  { id: 'shop-1', name: 'Amor Enterprise', hasGasDelivery: true, color: '#10b981' },
  { id: 'shop-2', name: 'All Stuff Thrift', hasGasDelivery: true, color: '#f59e0b' },
  { id: 'shop-3', name: 'Phone Accessories Shop', hasGasDelivery: false, color: '#6366f1' },
];

export const mockCategories = [
  // Amor Enterprise (shop-1): Gas, Phone Accessories, Drinks, Phone Charging
  { id: 'cat-1', name: 'Gas', shopId: 'shop-1' },
  { id: 'cat-2', name: 'Phone Accessories', shopId: 'shop-1' },
  { id: 'cat-3', name: 'Drinks', shopId: 'shop-1' },
  { id: 'cat-4', name: 'Phone Charging', shopId: 'shop-1' },

  // All Stuff Thrift (shop-2): Clothing, Gas
  { id: 'cat-5', name: 'Clothing', shopId: 'shop-2' },
  { id: 'cat-6', name: 'Gas', shopId: 'shop-2' },

  // Phone Accessories Shop (shop-3): Phone Cases, Chargers & Cables, Audio, Screen Protection
  { id: 'cat-7', name: 'Phone Cases', shopId: 'shop-3' },
  { id: 'cat-8', name: 'Chargers & Cables', shopId: 'shop-3' },
  { id: 'cat-9', name: 'Audio & Earphones', shopId: 'shop-3' },
  { id: 'cat-10', name: 'Screen Protection', shopId: 'shop-3' },
];
