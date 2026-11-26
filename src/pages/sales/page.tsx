import { useEffect, useMemo, useState } from 'react';
import SalesTable from './components/SalesTable';
import { getSales, type Sale } from '@/services/sales';
import { getCategories, getShops, type Category, type Shop } from '@/services/shops';
import { useAuthState } from '@/hooks/useAuth';

function getLocalDateKey(value: string | Date): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

const TODAY = getLocalDateKey(new Date());

export default function SalesPage() {
  const { user } = useAuthState();
  const [sales, setSales] = useState<Sale[]>([]);
  const [shops, setShops] = useState<Shop[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [filterShop, setFilterShop] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterDate, setFilterDate] = useState(TODAY);
  const [filterPayment, setFilterPayment] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    const assignedShopId = user?.role === 'employee' ? (user.shopId ?? undefined) : undefined;
    setFilterShop('');
    if (user?.role === 'employee') setFilterDate('');
    setLoading(true);
    setLoadError('');
    Promise.all([getSales(), getShops(), getCategories(assignedShopId)])
      .then(([salesData, shopsData, categoriesData]) => {
        setSales(salesData);
        setShops(user?.role === 'employee' ? shopsData.filter((s) => s.id === assignedShopId) : shopsData);
        setCategories(categoriesData);
      })
      .catch((err: unknown) => {
        console.error('Failed to load sales history:', err);
        setLoadError('Sales history could not be loaded. Please try again.');
      })
      .finally(() => {
        setLoading(false);
      });
  }, [user]);

  const visibleSales = useMemo(() => sales.filter((s) => {
    if (filterShop && s.shop_id !== filterShop) return false;
    if (filterCategory && s.category !== filterCategory) return false;
    if (filterDate && getLocalDateKey(s.sale_date) !== filterDate) return false;
    if (filterPayment && s.payment_method !== filterPayment) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return s.product_name.toLowerCase().includes(q)
        || s.employee_name.toLowerCase().includes(q)
        || s.shop_name.toLowerCase().includes(q)
        || s.category.toLowerCase().includes(q);
    }
    return true;
  }), [sales, filterShop, filterCategory, filterDate, filterPayment, searchQuery]);

  const todaySales = sales.filter((s) => getLocalDateKey(s.sale_date) === TODAY);
  const todayTotal = todaySales.reduce((sum, s) => sum + s.total, 0);
  const todayQty = todaySales.reduce((sum, s) => sum + s.quantity, 0);
  const todayCash = todaySales.filter((s) => s.payment_method === 'cash').reduce((sum, s) => sum + s.total, 0);
  const todayMpesa = todaySales.filter((s) => s.payment_method === 'mpesa').reduce((sum, s) => sum + s.total, 0);
  const isEmployee = user?.role === 'employee';

  if (loading) return <div className="flex items-center justify-center py-20 text-gray-400 text-sm">Loading sales...</div>;

  return (
    <div className="space-y-6">
      {loadError && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{loadError}</div>}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Sales</h1>
          <p className="text-sm text-gray-400 mt-0.5">
            {isEmployee ? user?.shopName : 'All shops'} &bull; {new Date().toLocaleDateString('en-KE', { weekday: 'short', month: 'long', day: 'numeric', year: 'numeric' })}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 p-4">
          <p className="text-xs text-gray-400">Today's Total</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">KSh {todayTotal.toLocaleString()}</p>
          <p className="text-xs text-gray-400 mt-1">{todaySales.length} sales &middot; {todayQty} items</p>
        </div>
        {shops.slice(0, 3).map((shop) => {
          const total = todaySales.filter((s) => s.shop_id === shop.id).reduce((sum, s) => sum + s.total, 0);
          return (
            <div key={shop.id} className="bg-white rounded-2xl border border-gray-100 p-4">
              <p className="text-xs text-gray-500 font-medium mb-1">{shop.name}</p>
              <p className="text-lg font-bold text-gray-900">KSh {total.toLocaleString()}</p>
            </div>
          );
        })}
        <div className="bg-white rounded-2xl border border-gray-100 p-4">
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs text-emerald-600 flex items-center gap-1 font-medium"><i className="ri-money-dollar-circle-line"></i> Cash</span>
              <span className="text-sm font-bold text-gray-800">KSh {todayCash.toLocaleString()}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-green-600 flex items-center gap-1 font-medium"><i className="ri-smartphone-line"></i> M-Pesa</span>
              <span className="text-sm font-bold text-gray-800">KSh {todayMpesa.toLocaleString()}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <i className="ri-search-line absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm"></i>
          <input
            type="text"
            placeholder="Search product, shop, employee..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full border border-gray-200 rounded-xl pl-9 pr-4 py-2.5 text-sm text-gray-700 focus:outline-none focus:border-emerald-400 bg-white"
          />
        </div>
        <input
          type="date"
          value={filterDate}
          onChange={(e) => setFilterDate(e.target.value)}
          className="border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-700 focus:outline-none focus:border-emerald-400 bg-white cursor-pointer"
        />
        {user?.role === 'admin' && (
          <select value={filterShop} onChange={(e) => setFilterShop(e.target.value)} className="border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-700 focus:outline-none focus:border-emerald-400 bg-white cursor-pointer">
            <option value="">All Shops</option>
            {shops.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        )}
        <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)} className="border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-700 focus:outline-none focus:border-emerald-400 bg-white cursor-pointer">
          <option value="">All Categories</option>
          {categories.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
        </select>
        <select value={filterPayment} onChange={(e) => setFilterPayment(e.target.value)} className="border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-700 focus:outline-none focus:border-emerald-400 bg-white cursor-pointer">
          <option value="">All Payments</option>
          <option value="cash">Cash only</option>
          <option value="mpesa">M-Pesa only</option>
        </select>
        {(filterDate || filterShop || filterCategory || searchQuery || filterPayment) && (
          <button
            onClick={() => { setFilterDate(''); setFilterShop(''); setFilterCategory(''); setSearchQuery(''); setFilterPayment(''); }}
            className="flex items-center gap-1.5 border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-500 hover:text-gray-700 hover:bg-gray-50 bg-white cursor-pointer whitespace-nowrap transition-colors"
          >
            <i className="ri-close-circle-line"></i>
            Clear
          </button>
        )}
      </div>

      <SalesTable sales={visibleSales} filterShop="" filterCategory="" searchQuery="" filterDate="" filterPayment="" isAdmin={user?.role === 'admin'} />
    </div>
  );
}
