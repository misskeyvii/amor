import { useEffect, useMemo, useState } from 'react';
import GasForm from './components/GasForm';
import { createGasDelivery, getGasDeliveries, type GasDelivery } from '@/services/gasDeliveries';
import { getShops, type Shop } from '@/services/shops';
import { useAuthState } from '@/hooks/useAuth';

const TODAY = new Date().toISOString().split('T')[0];

const shopDots: Record<string, string> = {
  'shop-1': 'bg-emerald-400',
  'shop-2': 'bg-amber-400',
};

function formatDateTime(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleString('en-KE', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true });
}

export default function GasDeliveryPage() {
  const { user } = useAuthState();
  const [deliveries, setDeliveries] = useState<GasDelivery[]>([]);
  const [shops, setShops] = useState<Shop[]>([]);
  const [filterShop, setFilterShop] = useState(user?.role === 'employee' ? (user.shopId ?? '') : '');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const shopId = user?.role === 'employee' ? (user.shopId ?? undefined) : undefined;
    setFilterShop(shopId ?? '');
    Promise.all([getGasDeliveries(shopId), getShops()]).then(([deliveryData, shopData]) => {
      setDeliveries(deliveryData);
      setShops(shopData.filter((s) => user?.role === 'admin' || s.id === user?.shopId));
      setLoading(false);
    });
  }, [user]);

  const handleNewDelivery = async (entry: Omit<GasDelivery, 'id'>) => {
    const saved = await createGasDelivery(entry);
    setDeliveries((prev) => [saved, ...prev]);
  };

  const filtered = useMemo(() => deliveries.filter((g) => !filterShop || g.shop_id === filterShop), [deliveries, filterShop]);
  const todayFiltered = filtered.filter((g) => g.delivery_date.startsWith(TODAY));
  const totalToday = todayFiltered.reduce((s, g) => s + g.total, 0);
  const totalAll = filtered.reduce((s, g) => s + g.total, 0);
  const totalCylinders = todayFiltered.reduce((s, g) => s + g.quantity, 0);

  if (loading) return <div className="flex items-center justify-center py-20 text-gray-400 text-sm">Loading gas deliveries...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Gas Delivery Log</h1>
        <p className="text-sm text-gray-400 mt-0.5">{user?.role === 'admin' ? 'All gas shops' : user?.shopName}</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Today's Gas Revenue", value: `KSh ${totalToday.toLocaleString()}`, icon: 'ri-money-dollar-circle-line', color: 'text-orange-600', bg: 'bg-orange-50' },
          { label: 'Cylinders Today', value: String(totalCylinders), icon: 'ri-fire-line', color: 'text-red-600', bg: 'bg-red-50' },
          { label: 'Deliveries Today', value: String(todayFiltered.length), icon: 'ri-truck-line', color: 'text-amber-600', bg: 'bg-amber-50' },
          { label: 'All-time Total', value: `KSh ${totalAll.toLocaleString()}`, icon: 'ri-bar-chart-2-line', color: 'text-emerald-600', bg: 'bg-emerald-50' },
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div>
          <GasForm shops={shops} onSubmit={handleNewDelivery} />
        </div>

        <div className="lg:col-span-2 space-y-4">
          {user?.role === 'admin' && (
            <div className="flex items-center gap-1 bg-white border border-gray-200 rounded-xl p-1 w-fit">
              <button onClick={() => setFilterShop('')} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer whitespace-nowrap ${filterShop === '' ? 'bg-gray-900 text-white' : 'text-gray-500 hover:text-gray-700'}`}>All Shops</button>
              {shops.map((shop) => (
                <button key={shop.id} onClick={() => setFilterShop(shop.id)} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer whitespace-nowrap ${filterShop === shop.id ? 'bg-gray-900 text-white' : 'text-gray-500 hover:text-gray-700'}`}>
                  {shop.name}
                </button>
              ))}
            </div>
          )}

          <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100">
              <h2 className="text-base font-semibold text-gray-900">Delivery History</h2>
              <p className="text-xs text-gray-400 mt-0.5">{filtered.length} records</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-50 bg-gray-50/50">
                    <th className="text-left text-xs text-gray-400 font-medium uppercase tracking-wider px-5 py-3">Date & Time</th>
                    <th className="text-left text-xs text-gray-400 font-medium uppercase tracking-wider px-5 py-3">Shop</th>
                    <th className="text-left text-xs text-gray-400 font-medium uppercase tracking-wider px-5 py-3">Size</th>
                    <th className="text-center text-xs text-gray-400 font-medium uppercase tracking-wider px-5 py-3">Qty</th>
                    <th className="text-right text-xs text-gray-400 font-medium uppercase tracking-wider px-5 py-3">Price/Unit</th>
                    <th className="text-right text-xs text-gray-400 font-medium uppercase tracking-wider px-5 py-3">Total</th>
                    <th className="text-left text-xs text-gray-400 font-medium uppercase tracking-wider px-5 py-3">Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr><td colSpan={7} className="text-center py-12 text-gray-400 text-sm">No deliveries found</td></tr>
                  ) : filtered.map((g) => (
                    <tr key={g.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                      <td className="px-5 py-3.5"><span className="text-xs text-gray-500 font-mono">{formatDateTime(g.delivery_date)}</span></td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${shopDots[g.shop_id] ?? 'bg-gray-400'}`}></span>
                          <span className="text-xs text-gray-700 whitespace-nowrap">{g.shop_name}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5"><span className="bg-orange-100 text-orange-700 text-xs font-semibold px-2.5 py-1 rounded-full">{g.cylinder_size}</span></td>
                      <td className="px-5 py-3.5 text-center"><span className="text-sm font-medium text-gray-700">{g.quantity}</span></td>
                      <td className="px-5 py-3.5 text-right"><span className="text-sm text-gray-600">KSh {g.price_per_unit.toLocaleString()}</span></td>
                      <td className="px-5 py-3.5 text-right"><span className="text-sm font-bold text-gray-900">KSh {g.total.toLocaleString()}</span></td>
                      <td className="px-5 py-3.5"><span className="text-xs text-gray-400">{g.notes || '-'}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
