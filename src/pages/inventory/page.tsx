import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getProducts, updateProduct, type Product } from '@/services/products';
import { getCategories, getShops, type Category, type Shop } from '@/services/shops';
import { useAuthState } from '@/hooks/useAuth';

const shopDots: Record<string, string> = {
  'shop-1': 'bg-emerald-400',
  'shop-2': 'bg-amber-400',
  'shop-3': 'bg-indigo-400',
};

export default function InventoryPage() {
  const { user } = useAuthState();
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [shops, setShops] = useState<Shop[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [filterShop, setFilterShop] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [editId, setEditId] = useState<string | null>(null);
  const [editStock, setEditStock] = useState('');
  const [editFull, setEditFull] = useState('');
  const [editEmpty, setEditEmpty] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'gas'>('all');
  const [loading, setLoading] = useState(true);

  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    // Redirect employees to home page
    if (user?.role === 'employee') {
      navigate('/');
      return;
    }

    Promise.all([getProducts(), getShops(), getCategories()]).then(([p, s, c]) => {
      setProducts(p);
      setShops(s);
      setCategories(c);
      setLoading(false);
    });
  }, [user, navigate]);

  const getStatus = (p: Product) => {
    if (p.stock === 0) return 'out';
    if (p.low_stock_threshold > 0 && p.stock <= p.low_stock_threshold) return 'low';
    return 'ok';
  };

  const filtered = useMemo(() => products.filter((p) => {
    if (activeTab === 'gas' && !p.is_gas) return false;
    if (filterShop && p.shop_id !== filterShop) return false;
    if (filterCategory && p.category_id !== filterCategory) return false;
    if (filterStatus && getStatus(p) !== filterStatus) return false;
    if (searchQuery && !p.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  }), [products, activeTab, filterShop, filterCategory, filterStatus, searchQuery]);

  const shopName = (id: string) => shops.find((s) => s.id === id)?.name ?? id;
  const catName = (id: string) => categories.find((c) => c.id === id)?.name ?? '';

  const startEdit = (p: Product) => {
    setEditId(p.id);
    setEditStock(String(p.stock));
    setEditFull(String(p.full_cylinders ?? p.stock));
    setEditEmpty(String(p.empty_cylinders ?? 0));
  };

  const handleSaveStock = async (product: Product) => {
    if (!isAdmin) return;
    const updates = product.is_gas
      ? { full_cylinders: Number(editFull), empty_cylinders: Number(editEmpty), stock: Number(editFull) }
      : { stock: Number(editStock) };
    await updateProduct(product.id, updates);
    setProducts((prev) => prev.map((p) => p.id === product.id ? { ...p, ...updates } : p));
    setEditId(null);
  };

  const gasProducts = products.filter((p) => p.is_gas);
  const lowCount = products.filter((p) => getStatus(p) === 'low').length;
  const outCount = products.filter((p) => getStatus(p) === 'out').length;
  const totalValue = products.reduce((s, p) => s + p.stock * p.price, 0);
  const totalFullCylinders = gasProducts.reduce((s, p) => s + (p.full_cylinders ?? p.stock), 0);
  const totalEmptyCylinders = gasProducts.reduce((s, p) => s + (p.empty_cylinders ?? 0), 0);

  if (loading) return <div className="flex items-center justify-center py-20 text-gray-400 text-sm">Loading inventory...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Inventory Management</h1>
        <p className="text-sm text-gray-400 mt-0.5">{isAdmin ? 'All shops' : user?.shopName}</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Products', value: String(products.length), icon: 'ri-stack-line', color: 'text-gray-600', bg: 'bg-gray-100' },
          { label: 'Low Stock', value: String(lowCount), icon: 'ri-alert-line', color: 'text-orange-600', bg: 'bg-orange-50' },
          { label: 'Out of Stock', value: String(outCount), icon: 'ri-close-circle-line', color: 'text-red-600', bg: 'bg-red-50' },
          { label: 'Inventory Value', value: `KSh ${totalValue.toLocaleString()}`, icon: 'ri-money-dollar-circle-line', color: 'text-emerald-600', bg: 'bg-emerald-50' },
        ].map((card) => (
          <div key={card.label} className="bg-white rounded-2xl p-4 border border-gray-100">
            <div className={`w-10 h-10 ${card.bg} rounded-xl flex items-center justify-center mb-3`}>
              <i className={`${card.icon} ${card.color} text-lg`}></i>
            </div>
            <p className="text-xl font-bold text-gray-900">{card.value}</p>
            <p className="text-xs text-gray-400 mt-0.5">{card.label}</p>
          </div>
        ))}
      </div>

      {gasProducts.length > 0 && (
        <div className="bg-white rounded-2xl border border-orange-100 p-5">
          <div className="flex items-center gap-2 mb-4">
            <i className="ri-fire-line text-orange-500 text-base"></i>
            <h2 className="text-sm font-bold text-gray-800">Gas Cylinder Overview</h2>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-orange-50 rounded-xl p-3 border border-orange-100">
              <p className="text-xs text-gray-500 font-medium">Full Cylinders</p>
              <p className="text-2xl font-bold text-emerald-600">{totalFullCylinders}</p>
            </div>
            <div className="bg-gray-50 rounded-xl p-3 border border-gray-100">
              <p className="text-xs text-gray-500 font-medium">Empty Cylinders</p>
              <p className="text-2xl font-bold text-gray-600">{totalEmptyCylinders}</p>
            </div>
            {shops.filter((s) => gasProducts.some((p) => p.shop_id === s.id)).map((shop) => {
              const shopGas = gasProducts.filter((p) => p.shop_id === shop.id);
              const full = shopGas.reduce((s, p) => s + (p.full_cylinders ?? p.stock), 0);
              const empty = shopGas.reduce((s, p) => s + (p.empty_cylinders ?? 0), 0);
              return (
                <div key={shop.id} className="bg-gray-50 rounded-xl p-3 border border-gray-100">
                  <p className="text-xs text-gray-500 font-medium truncate">{shop.name}</p>
                  <p className="text-sm font-bold text-emerald-600 mt-1">{full} full</p>
                  <p className="text-sm font-bold text-gray-500">{empty} empty</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="flex items-center gap-1 bg-gray-100 rounded-xl p-1 w-fit">
        {[
          { key: 'all', label: 'All Products', icon: 'ri-stack-line' },
          { key: 'gas', label: 'Gas Cylinders', icon: 'ri-fire-line' },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key as 'all' | 'gas')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-all cursor-pointer whitespace-nowrap ${activeTab === tab.key ? 'bg-white text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}
          >
            <i className={tab.icon}></i>
            {tab.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[180px]">
          <i className="ri-search-line absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm"></i>
          <input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search products..." className="w-full border border-gray-200 rounded-xl pl-9 pr-4 py-2.5 text-sm text-gray-700 focus:outline-none focus:border-gray-400 bg-white" />
        </div>
        {isAdmin && (
          <select value={filterShop} onChange={(e) => setFilterShop(e.target.value)} className="border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-700 focus:outline-none bg-white cursor-pointer">
            <option value="">All Shops</option>
            {shops.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        )}
        <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)} className="border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-700 focus:outline-none bg-white cursor-pointer">
          <option value="">All Categories</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-700 focus:outline-none bg-white cursor-pointer">
          <option value="">All Status</option>
          <option value="ok">In Stock</option>
          <option value="low">Low Stock</option>
          <option value="out">Out of Stock</option>
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100">
          <h2 className="text-base font-semibold text-gray-900">Stock Levels</h2>
          <p className="text-xs text-gray-400 mt-0.5">{filtered.length} products</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-50 bg-gray-50/50">
                <th className="text-left text-xs text-gray-400 font-medium uppercase tracking-wider px-5 py-3">Product</th>
                <th className="text-left text-xs text-gray-400 font-medium uppercase tracking-wider px-5 py-3">Shop</th>
                <th className="text-left text-xs text-gray-400 font-medium uppercase tracking-wider px-5 py-3">Category</th>
                <th className="text-center text-xs text-gray-400 font-medium uppercase tracking-wider px-5 py-3">Stock</th>
                <th className="text-right text-xs text-gray-400 font-medium uppercase tracking-wider px-5 py-3">Price</th>
                <th className="text-center text-xs text-gray-400 font-medium uppercase tracking-wider px-5 py-3">Status</th>
                {isAdmin && <th className="text-center text-xs text-gray-400 font-medium uppercase tracking-wider px-5 py-3">Action</th>}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={isAdmin ? 7 : 6} className="text-center py-12 text-gray-400 text-sm">No products found</td></tr>
              ) : filtered.map((p) => {
                const status = getStatus(p);
                const full = p.full_cylinders ?? p.stock;
                const empty = p.empty_cylinders ?? 0;
                return (
                  <tr key={p.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        {p.is_gas && <i className="ri-fire-line text-orange-400 text-sm"></i>}
                        <p className="text-sm font-medium text-gray-800">{p.name}</p>
                      </div>
                      {p.is_gas && (
                        <p className="text-xs mt-1">
                          <span className="text-emerald-600 font-semibold">Full: {full}</span>
                          <span className="text-gray-400"> • </span>
                          <span className="text-gray-600 font-medium">Empty: {empty}</span>
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${shopDots[p.shop_id] ?? 'bg-gray-400'}`}></span>
                        <span className="text-xs text-gray-700 whitespace-nowrap">{shopName(p.shop_id)}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5"><span className="text-sm text-gray-600">{catName(p.category_id)}</span></td>
                    <td className="px-5 py-3.5 text-center">
                      {editId === p.id && isAdmin ? (
                        p.is_gas ? (
                          <div className="flex items-center justify-center gap-2">
                            <input type="number" min={0} value={editFull} onChange={(e) => setEditFull(e.target.value)} className="w-16 border border-gray-300 rounded-lg px-2 py-1 text-sm text-center focus:outline-none" />
                            <input type="number" min={0} value={editEmpty} onChange={(e) => setEditEmpty(e.target.value)} className="w-16 border border-gray-300 rounded-lg px-2 py-1 text-sm text-center focus:outline-none" />
                          </div>
                        ) : (
                          <input type="number" min={0} value={editStock} onChange={(e) => setEditStock(e.target.value)} className="w-20 border border-gray-300 rounded-lg px-2 py-1 text-sm text-center focus:outline-none" />
                        )
                      ) : p.is_gas ? (
                        <div className="flex flex-col items-center gap-0.5">
                          <span className="text-sm font-bold text-emerald-600">Full: {full}</span>
                          <span className="text-xs font-medium text-gray-500">Empty: {empty}</span>
                        </div>
                      ) : (
                        <span className={`text-sm font-bold ${status === 'out' ? 'text-red-500' : status === 'low' ? 'text-orange-500' : 'text-gray-700'}`}>{p.stock}</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right"><span className="text-sm text-gray-600">KSh {p.price.toLocaleString()}</span></td>
                    <td className="px-5 py-3.5 text-center">
                      <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${status === 'out' ? 'bg-red-100 text-red-600' : status === 'low' ? 'bg-orange-100 text-orange-600' : 'bg-emerald-100 text-emerald-600'}`}>
                        {status === 'out' ? 'Out of Stock' : status === 'low' ? 'Low Stock' : 'In Stock'}
                      </span>
                    </td>
                    {isAdmin && (
                      <td className="px-5 py-3.5 text-center">
                        {editId === p.id ? (
                          <div className="flex items-center justify-center gap-2">
                            <button onClick={() => handleSaveStock(p)} className="text-emerald-600 hover:text-emerald-700 cursor-pointer"><i className="ri-check-line text-base"></i></button>
                            <button onClick={() => setEditId(null)} className="text-red-400 hover:text-red-500 cursor-pointer"><i className="ri-close-line text-base"></i></button>
                          </div>
                        ) : (
                          <button onClick={() => startEdit(p)} className="text-gray-500 hover:text-gray-700 text-xs font-medium flex items-center gap-1 mx-auto cursor-pointer whitespace-nowrap">
                            <i className="ri-edit-line"></i> Edit
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
