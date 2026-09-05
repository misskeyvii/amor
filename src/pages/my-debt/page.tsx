import { useEffect, useMemo, useState } from 'react';
import { useAuthState } from '@/hooks/useAuth';
import { getDebts, type Debt } from '@/services/debts';

function formatDateTime(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleString('en-KE', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true });
}

export default function MyDebtsPage() {
  const { user } = useAuthState();
  const shopId = user?.shopId ?? '';

  const [debts, setDebts] = useState<Debt[]>([]);
  const [filterStatus, setFilterStatus] = useState<'pending' | 'approved' | 'cleared' | ''>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadDebts = () => {
    if (!shopId || !user?.name) return;
    setLoading(true);
    setLoadError(null);
    getDebts({ shopId })
      .then((data) => {
        // Only show debts this employee personally recorded
        const mine = data.filter(
          (d) => d.employee_name.trim().toLowerCase() === user.name.trim().toLowerCase()
        );
        setDebts(mine);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Failed to load my debts:', err);
        setLoadError(err?.message ?? 'Failed to load debts. Check console for details.');
        setLoading(false);
      });
  };

  useEffect(() => {
    loadDebts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shopId, user?.name]);

  const filtered = useMemo(() => debts.filter((d) => {
    if (filterStatus && d.status !== filterStatus) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return d.product_name.toLowerCase().includes(q)
        || d.customer_name.toLowerCase().includes(q)
        || (d.customer_phone ?? '').toLowerCase().includes(q);
    }
    return true;
  }), [debts, filterStatus, searchQuery]);

  const pendingCount = debts.filter((d) => d.status === 'pending').length;
  const approvedCount = debts.filter((d) => d.status === 'approved').length;
  const clearedCount = debts.filter((d) => d.status === 'cleared').length;
  const totalOutstanding = debts.filter((d) => d.status !== 'cleared').reduce((sum, d) => sum + d.total, 0);

  if (loading) {
    return <div className="flex items-center justify-center py-20 text-gray-400 text-sm">Loading your debts...</div>;
  }

  if (loadError) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3">
        <div className="w-12 h-12 flex items-center justify-center bg-red-50 rounded-full">
          <i className="ri-error-warning-line text-red-500 text-xl"></i>
        </div>
        <p className="text-sm font-semibold text-red-600">Failed to load debts</p>
        <p className="text-xs text-gray-400 max-w-sm text-center">{loadError}</p>
        <button
          onClick={loadDebts}
          className="mt-2 bg-gray-900 text-white text-sm font-semibold px-4 py-2 rounded-xl cursor-pointer hover:opacity-90"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-24 lg:pb-6">
      <div>
        <h1 className="text-lg font-bold text-gray-900">My Debts</h1>
        <p className="text-xs text-gray-400 mt-0.5">Debts you've recorded &bull; {user?.shopName}</p>
      </div>

      {/* Mini stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-xl border border-gray-100 p-3 text-center">
          <p className="text-xs text-gray-400">Pending</p>
          <p className="text-base font-bold text-orange-600 mt-0.5">{pendingCount}</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 p-3 text-center">
          <p className="text-xs text-gray-400">Approved</p>
          <p className="text-base font-bold text-emerald-600 mt-0.5">{approvedCount}</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 p-3 text-center">
          <p className="text-xs text-gray-400">Cleared</p>
          <p className="text-base font-bold text-indigo-600 mt-0.5">{clearedCount}</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 p-3 text-center">
          <p className="text-xs text-gray-400">Outstanding</p>
          <p className="text-base font-bold text-gray-900 mt-0.5">KSh {totalOutstanding.toLocaleString()}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[180px]">
          <i className="ri-search-line absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm"></i>
          <input
            type="text"
            placeholder="Search customer or product..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full border border-gray-200 rounded-xl pl-9 pr-4 py-2.5 text-sm text-gray-700 focus:outline-none focus:border-emerald-400 bg-white"
          />
        </div>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value as any)}
          className="border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-700 focus:outline-none focus:border-emerald-400 bg-white cursor-pointer"
        >
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="cleared">Cleared</option>
        </select>
        {(filterStatus || searchQuery) && (
          <button
            onClick={() => { setFilterStatus(''); setSearchQuery(''); }}
            className="flex items-center gap-1.5 border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-500 hover:text-gray-700 hover:bg-gray-50 bg-white cursor-pointer whitespace-nowrap transition-colors"
          >
            <i className="ri-close-circle-line"></i>
            Clear
          </button>
        )}
      </div>

      {/* List */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-100">
          <h3 className="text-sm font-bold text-gray-900">Debt Records</h3>
          <p className="text-xs text-gray-400 mt-0.5">{filtered.length} records</p>
        </div>
        <div className="divide-y divide-gray-50">
          {filtered.length === 0 ? (
            <div className="px-4 py-10 text-center">
              <div className="w-10 h-10 flex items-center justify-center bg-gray-100 rounded-full mx-auto mb-2">
                <i className="ri-file-list-3-line text-gray-400 text-lg"></i>
              </div>
              <p className="text-sm text-gray-400">No debts recorded yet</p>
            </div>
          ) : filtered.map((d) => (
            <div key={d.id} className="px-4 py-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-sm font-semibold text-gray-800">{d.customer_name}</span>
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                      d.status === 'pending' ? 'bg-orange-100 text-orange-600' :
                      d.status === 'approved' ? 'bg-emerald-100 text-emerald-600' :
                      'bg-indigo-100 text-indigo-600'
                    }`}>
                      {d.status === 'pending' ? 'Pending' : d.status === 'approved' ? 'Approved' : 'Cleared'}
                    </span>
                  </div>
                  {d.customer_phone && <p className="text-xs text-gray-400 mt-0.5">{d.customer_phone}</p>}
                  <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                    <span className="text-xs font-medium text-gray-700">{d.product_name}</span>
                    <span className="text-gray-300 text-xs">·</span>
                    <span className="text-xs font-bold text-emerald-600">x{d.quantity}</span>
                    <span className="text-gray-300 text-xs">·</span>
                    <span className={`text-xs font-bold px-1.5 py-0.5 rounded-md ${d.gas_sale_type === 'outright' ? 'bg-gray-100 text-gray-700' : 'bg-orange-100 text-orange-700'}`}>
                      {d.gas_sale_type === 'outright' ? 'Outright' : 'Exchange'}
                    </span>
                  </div>
                  <p className="text-xs text-gray-400 font-mono mt-1">{formatDateTime(d.debt_date)}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-bold text-gray-900">KSh {d.total.toLocaleString()}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}