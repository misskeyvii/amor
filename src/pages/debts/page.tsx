import { useEffect, useMemo, useState } from 'react';
import { useAuthState } from '@/hooks/useAuth';
import { getDebts, approveDebt, clearDebt, deleteDebt, type Debt } from '@/services/debts';
import { getShops, type Shop } from '@/services/shops';

const shopDots: Record<string, string> = {
  'shop-1': 'bg-emerald-400',
  'shop-2': 'bg-amber-400',
  'shop-3': 'bg-indigo-400',
};

function formatDateTime(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleString('en-KE', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true });
}

export default function DebtsPage() {
  const { user } = useAuthState();
  const [debts, setDebts] = useState<Debt[]>([]);
  const [shops, setShops] = useState<Shop[]>([]);
  const [filterShop, setFilterShop] = useState('');
  const [filterStatus, setFilterStatus] = useState<'pending' | 'approved' | 'cleared' | ''>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  useEffect(() => {
    if (user?.role !== 'admin') return;
    Promise.all([getDebts(), getShops()]).then(([debtsData, shopsData]) => {
      setDebts(debtsData);
      setShops(shopsData);
      setLoading(false);
    });
  }, [user]);

  const filtered = useMemo(() => debts.filter((d) => {
    if (filterShop && d.shop_id !== filterShop) return false;
    if (filterStatus && d.status !== filterStatus) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return d.product_name.toLowerCase().includes(q)
        || d.customer_name.toLowerCase().includes(q)
        || d.employee_name.toLowerCase().includes(q)
        || d.shop_name.toLowerCase().includes(q);
    }
    return true;
  }), [debts, filterShop, filterStatus, searchQuery]);

  const pendingCount = debts.filter((d) => d.status === 'pending').length;
  const approvedCount = debts.filter((d) => d.status === 'approved').length;
  const clearedCount = debts.filter((d) => d.status === 'cleared').length;
  const totalPendingAmount = debts.filter((d) => d.status === 'pending').reduce((sum, d) => sum + d.total, 0);

  const handleApprove = async (debt: Debt) => {
    setActionLoading(debt.id);
    await approveDebt(debt.id, user?.name ?? 'Admin');
    setDebts((prev) => prev.map((d) => d.id === debt.id ? { ...d, status: 'approved', approved_by: user?.name, approved_at: new Date().toISOString() } : d));
    setActionLoading(null);
  };

  const handleClear = async (debt: Debt) => {
    setActionLoading(debt.id);
    await clearDebt(debt.id, user?.name ?? 'Admin');
    setDebts((prev) => prev.map((d) => d.id === debt.id ? { ...d, status: 'cleared', cleared_by: user?.name, cleared_at: new Date().toISOString() } : d));
    setActionLoading(null);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this debt record?')) return;
    setActionLoading(id);
    await deleteDebt(id);
    setDebts((prev) => prev.filter((d) => d.id !== id));
    setActionLoading(null);
  };

  if (user?.role !== 'admin') return null;
  if (loading) return <div className="flex items-center justify-center py-20 text-gray-400 text-sm">Loading debts...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Debts Management</h1>
        <p className="text-sm text-gray-400 mt-0.5">Track and manage customer debts across all shops</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Pending Debts', value: String(pendingCount), icon: 'ri-time-line', color: 'text-orange-600', bg: 'bg-orange-50', amount: `KSh ${totalPendingAmount.toLocaleString()}` },
          { label: 'Approved', value: String(approvedCount), icon: 'ri-check-double-line', color: 'text-emerald-600', bg: 'bg-emerald-50', amount: '' },
          { label: 'Cleared', value: String(clearedCount), icon: 'ri-checkbox-circle-line', color: 'text-indigo-600', bg: 'bg-indigo-50', amount: '' },
          { label: 'Total Records', value: String(debts.length), icon: 'ri-file-list-3-line', color: 'text-gray-600', bg: 'bg-gray-100', amount: '' },
        ].map((card) => (
          <div key={card.label} className="bg-white rounded-2xl p-4 border border-gray-100">
            <div className={`w-10 h-10 ${card.bg} rounded-xl flex items-center justify-center mb-3`}>
              <i className={`${card.icon} ${card.color} text-lg`}></i>
            </div>
            <p className="text-xl font-bold text-gray-900">{card.value}</p>
            <p className="text-xs text-gray-400 mt-0.5">{card.label}</p>
            {card.amount && <p className="text-xs font-semibold text-orange-600 mt-1">{card.amount}</p>}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <i className="ri-search-line absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm"></i>
          <input
            type="text"
            placeholder="Search customer, product, employee..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full border border-gray-200 rounded-xl pl-9 pr-4 py-2.5 text-sm text-gray-700 focus:outline-none focus:border-emerald-400 bg-white"
          />
        </div>
        <select value={filterShop} onChange={(e) => setFilterShop(e.target.value)} className="border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-700 focus:outline-none focus:border-emerald-400 bg-white cursor-pointer">
          <option value="">All Shops</option>
          {shops.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value as any)} className="border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-700 focus:outline-none focus:border-emerald-400 bg-white cursor-pointer">
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="cleared">Cleared</option>
        </select>
        {(filterShop || filterStatus || searchQuery) && (
          <button
            onClick={() => { setFilterShop(''); setFilterStatus(''); setSearchQuery(''); }}
            className="flex items-center gap-1.5 border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-500 hover:text-gray-700 hover:bg-gray-50 bg-white cursor-pointer whitespace-nowrap transition-colors"
          >
            <i className="ri-close-circle-line"></i>
            Clear
          </button>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100">
          <h2 className="text-base font-semibold text-gray-900">Debt Records</h2>
          <p className="text-xs text-gray-400 mt-0.5">{filtered.length} records</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-50 bg-gray-50/50">
                <th className="text-left text-xs text-gray-400 font-medium uppercase tracking-wider px-5 py-3">Date</th>
                <th className="text-left text-xs text-gray-400 font-medium uppercase tracking-wider px-5 py-3">Customer</th>
                <th className="text-left text-xs text-gray-400 font-medium uppercase tracking-wider px-5 py-3">Shop</th>
                <th className="text-left text-xs text-gray-400 font-medium uppercase tracking-wider px-5 py-3">Product</th>
                <th className="text-center text-xs text-gray-400 font-medium uppercase tracking-wider px-5 py-3">Qty</th>
                <th className="text-right text-xs text-gray-400 font-medium uppercase tracking-wider px-5 py-3">Amount</th>
                <th className="text-left text-xs text-gray-400 font-medium uppercase tracking-wider px-5 py-3">Type</th>
                <th className="text-center text-xs text-gray-400 font-medium uppercase tracking-wider px-5 py-3">Status</th>
                <th className="text-center text-xs text-gray-400 font-medium uppercase tracking-wider px-5 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={9} className="text-center py-12 text-gray-400 text-sm">No debts found</td></tr>
              ) : filtered.map((d) => (
                <tr key={d.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                  <td className="px-5 py-3.5"><span className="text-xs text-gray-500 font-mono">{formatDateTime(d.debt_date)}</span></td>
                  <td className="px-5 py-3.5">
                    <div>
                      <p className="text-sm font-medium text-gray-800">{d.customer_name}</p>
                      {d.customer_phone && <p className="text-xs text-gray-400">{d.customer_phone}</p>}
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${shopDots[d.shop_id] ?? 'bg-gray-400'}`}></span>
                      <span className="text-xs text-gray-700 whitespace-nowrap">{d.shop_name}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <div>
                      <p className="text-sm font-medium text-gray-800">{d.product_name}</p>
                      <p className="text-xs text-gray-400">{d.employee_name}</p>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-center"><span className="text-sm font-medium text-gray-700">{d.quantity}</span></td>
                  <td className="px-5 py-3.5 text-right"><span className="text-sm font-bold text-gray-900">KSh {d.total.toLocaleString()}</span></td>
                  <td className="px-5 py-3.5">
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${d.gas_sale_type === 'swap' ? 'bg-orange-100 text-orange-700' : 'bg-gray-100 text-gray-700'}`}>
                      {d.gas_sale_type === 'swap' ? 'Swap' : 'Outright'}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-center">
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                      d.status === 'pending' ? 'bg-orange-100 text-orange-600' :
                      d.status === 'approved' ? 'bg-emerald-100 text-emerald-600' :
                      'bg-indigo-100 text-indigo-600'
                    }`}>
                      {d.status === 'pending' ? 'Pending' : d.status === 'approved' ? 'Approved' : 'Cleared'}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-center">
                    <div className="flex items-center justify-center gap-1">
                      {d.status === 'pending' && (
                        <button
                          onClick={() => handleApprove(d)}
                          disabled={actionLoading === d.id}
                          className="w-7 h-7 flex items-center justify-center text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all cursor-pointer"
                          title="Approve"
                        >
                          <i className="ri-check-line text-sm"></i>
                        </button>
                      )}
                      {d.status === 'approved' && (
                        <button
                          onClick={() => handleClear(d)}
                          disabled={actionLoading === d.id}
                          className="w-7 h-7 flex items-center justify-center text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all cursor-pointer"
                          title="Clear Debt"
                        >
                          <i className="ri-checkbox-circle-line text-sm"></i>
                        </button>
                      )}
                      <button
                        onClick={() => handleDelete(d.id)}
                        disabled={actionLoading === d.id}
                        className="w-7 h-7 flex items-center justify-center text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all cursor-pointer"
                        title="Delete"
                      >
                        <i className="ri-delete-bin-line text-sm"></i>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
