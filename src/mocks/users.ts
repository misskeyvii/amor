// Mock users for demo authentication
export const mockUsers = [
  { id: 'user-1', name: 'Admin Owner', email: 'admin@multishop.com', role: 'admin', shopId: null, shopName: null },

  // Amor Enterprise employees
  { id: 'user-2', name: 'Wanjiku Kamau', email: 'wanjiku@amorenterprise.com', role: 'employee', shopId: 'shop-1', shopName: 'Amor Enterprise' },
  { id: 'user-3', name: 'Brian Omondi', email: 'brian@amorenterprise.com', role: 'employee', shopId: 'shop-1', shopName: 'Amor Enterprise' },

  // All Stuff Thrift employees
  { id: 'user-4', name: 'Aisha Mwangi', email: 'aisha@allstuffthrift.com', role: 'employee', shopId: 'shop-2', shopName: 'All Stuff Thrift' },

  // Phone Accessories Shop employees
  { id: 'user-5', name: 'Kevin Otieno', email: 'kevin@phoneaccessories.com', role: 'employee', shopId: 'shop-3', shopName: 'Phone Accessories Shop' },
];

export type MockUser = typeof mockUsers[0];
