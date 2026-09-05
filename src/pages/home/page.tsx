import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import StatsCards from './components/StatsCards';
import RecentTransactions from './components/RecentTransaction';
import GasDeliveryWidget from './components/GasDeliveriesWidget';
import InventoryAlerts from './components/InventoryAlerts';
import ShopSalesBreakdown from './components/ShopSalesBreakdown';
import { getSales, type Sale } from '@/services/sales';
import { getGasDeliveries, type GasDelivery } from '@/services/gasDeliveries';
import { getProducts, type Product } from '@/services/products';
import { useAuthState } from '@/hooks/useAuth';

const TODAY = new Date().toISOString().split('T')[0];

export default function DashboardPage() {
  const { user } = useAuthState();
  const navigate = useNavigate();
  const [dateFilter, setDateFilter] = useState<'today' | 'week' | 'month'>('today');
  const [sales, setSales] = useState<Sale[]>([]);
  const [gasDeliveries, setGasDeliveries] = useState<GasDelivery[]>([]);
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    const shopId = user?.role === 'employee' ? (user.shopId ?? undefined) : undefined;
    getSales({ date: TODAY, shopId }).then(setSales);
    getGasDeliveries(shopId).then((data) =>
      setGasDeliveries(data.filter((g) => g.delivery_date.startsWith(TODAY)))
    );
    getProducts(shopId).then(setProducts);
  }, [user]);

  const lowStockCount = products.filter((p) => p.stock <= p.low_stock_threshold).length;
  const totalSales = sales.reduce((s, sale) => s + sale.total, 0);
  const totalGas = gasDeliveries.reduce((s, g) => s + g.total, 0);
  const totalRevenue = totalSales + totalGas;
  const totalQtySold = sales.reduce((s, sale) => s + sale.quantity, 0);

  const statCards = [
    {
      label: "Today's Total Revenue",
      value: `KSh ${totalRevenue.toLocaleString()}`,
      icon: 'ri-money-dollar-circle-line',
      color: 'text-emerald-600',
      bg: 'bg-emerald-50',
      trend: '+12%',
      trendUp: true,
    },
    {
      label: 'Sales Transactions',
      value: String(sales.length),
      icon: 'ri-shopping-cart-line',
      color: 'text-indigo-600',
      bg: 'bg-indigo-50',
      trend: `+${sales.length}`,
      trendUp: true,
    },
    {
      label: 'Total Items Sold Today',
      value: String(totalQtySold),
      icon: 'ri-archive-line',
      color: 'text-violet-600',
      bg: 'bg-violet-50',
      trend: `${totalQtySold} units`,
      trendUp: true,
    },
    {
      label: 'Low Stock Alerts',
      value: String(lowStockCount),
      icon: 'ri-alert-line',
      color: 'text-red-500',
      bg: 'bg-red-50',
      trend: `${lowStockCount} items`,
      trendUp: false,
    },
  ];

  const isEmployee = user?.role === 'employee';
  const shopToday = sales.reduce((s, sale) => s + sale.total, 0);
  const shopTodayCount = sales.length;

  return (
    <div className="space-y-6">
      {isEmployee && (
        <div className="bg-gray-900 rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <p className="text-white/60 text-xs font-semibold uppercase tracking-wide mb-1">
              {user?.shopName}
            </p>
            <h2 className="text-white text-lg font-bold">Ready to record a sale?</h2>
            <p className="text-white/50 text-xs mt-1">
              Today: KSh {shopToday.toLocaleString()} &bull; {shopTodayCount} transactions
            </p>
          </div>
          <button
            onClick={() => navigate('/sell')}
            className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-white font-bold px-5 py-3 rounded-xl text-sm transition-all cursor-pointer whitespace-nowrap shrink-0"
          >
            <i className="ri-add-circle-line text-lg"></i>
            Record a Sale
          </button>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-sm text-gray-400 mt-0.5">
            {user?.role === 'admin' ? 'All Shops Overview' : user?.shopName} &bull; {new Date().toLocaleDateString('en-KE', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-white border border-gray-200 rounded-xl p-1">
            {(['today', 'week', 'month'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setDateFilter(f)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer whitespace-nowrap capitalize ${dateFilter === f ? 'bg-gray-900 text-white' : 'text-gray-500 hover:text-gray-700'}`}
              >
                {f === 'today' ? 'Today' : f === 'week' ? 'This Week' : 'This Month'}
              </button>
            ))}
          </div>
        </div>
      </div>

      <StatsCards cards={statCards} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <ShopSalesBreakdown />
          <RecentTransactions />
        </div>
        <div className="space-y-6">
          <InventoryAlerts />
          <GasDeliveryWidget />
        </div>
      </div>
    </div>
  );
}
