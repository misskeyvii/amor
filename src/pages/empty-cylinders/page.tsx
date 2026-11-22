import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthState } from '@/hooks/useAuth';
import { getProducts, updateProduct, type Product } from '@/services/products';
import { getShops, type Shop } from '@/services/shops';
import { getRefillLogs, createRefillLog, type RefillLog } from '@/services/refillLogs';

const GAS_PALETTES = [
  { ring: '#6366f1', track: '#e0e7ff', bg: 'from-indigo-50/60 to-white', badge: 'bg-indigo-100 text-indigo-700', dot: 'bg-indigo-500' },
  { ring: '#f59e0b', track: '#fef3c7', bg: 'from-amber-50/60 to-white', badge: 'bg-amber-100 text-amber-700', dot: 'bg-amber-500' },
  { ring: '#10b981', track: '#d1fae5', bg: 'from-emerald-50/60 to-white', badge: 'bg-emerald-100 text-emerald-700', dot: 'bg-emerald-500' },
  { ring: '#ec4899', track: '#fce7f3', bg: 'from-pink-50/60 to-white', badge: 'bg-pink-100 text-pink-700', dot: 'bg-pink-500' },
  { ring: '#3b82f6', track: '#dbeafe', bg: 'from-blue-50/60 to-white', badge: 'bg-blue-100 text-blue-700', dot: 'bg-blue-500' },
  { ring: '#f97316', track: '#ffedd5', bg: 'from-orange-50/60 to-white', badge: 'bg-orange-100 text-orange-700', dot: 'bg-orange-500' },
];

function CircleProgress({ pct, color, track, size = 60 }: { pct: number; color: string; track: string; size?: number }) {
  const r = (size - 8) / 2;
  const circ = 2 * Math.PI * r;
  const dash = (pct / 100) * circ;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: 'rotate(-90deg)' }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={6} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={6}
        strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
        style={{ transition: 'stroke-dasharray 0.6s cubic-bezier(.4,0,.2,1)' }} />
    </svg>
  );
}

function formatDateTime(dateStr: string) {
  return new Date(dateStr).toLocaleString('en-KE', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true,
  });
}

export default function EmptyCylindersPage() {
  const { user, loading: authLoading } = useAuthState();
  const navigate = useNavigate();

  const [products, setProducts] = useState<Product[]>([]);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [shops, setShops] = useState<Shop[]>([]);
  const [logs, setLogs] = useState<RefillLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [drafts, setDrafts] = useState<Record<string, { full: string; empty: string }>>({});
  const [addValues, setAddValues] = useState<Record<string, string>>({});
  const [refillValues, setRefillValues] = useState<Record<string, string>>({});
  const [restockValues, setRestockValues] = useState<Record<string, string>>({});
  const [refillErrors, setRefillErrors] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'gas' | 'products'>('gas');
  const [confirm, setConfirm] = useState<{ product: Product; type: 'refill' | 'restock' } | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [expandedShops, setExpandedShops] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (authLoading) return;
    if (user?.role !== 'admin') { navigate('/'); return; }
    Promise.all([getProducts(), getShops(), getRefillLogs()]).then(([p, s, l]) => {
      const gas = p.filter((x) => x.is_gas);
      const nonGas = p.filter((x) => !x.is_gas);
      setProducts(gas);
      setAllProducts(nonGas);
      setShops(s);
      setLogs(l);
      setDrafts(Object.fromEntries(gas.map((x) => [x.id, { full: String(x.full_cylinders ?? x.stock), empty: String(x.empty_cylinders ?? 0) }])));
      setAddValues(Object.fromEntries(gas.map((x) => [x.id, '1'])));
      setRefillValues(Object.fromEntries(gas.map((x) => [x.id, '1'])));
      setRestockValues(Object.fromEntries(nonGas.map((x) => [x.id, '1'])));
      setLoading(false);
    });
  }, [user, authLoading, navigate]);

  const gasProducts = useMemo(() => products.filter((x) => x.is_gas), [products]);
  const totalFull = gasProducts.reduce((s, x) => s + (x.full_cylinders ?? x.stock), 0);
  const totalEmpty = gasProducts.reduce((s, x) => s + (x.empty_cylinders ?? 0), 0);

  const shopGroups = useMemo(() => {
    const grouped = new Map<string, Product[]>();
    gasProducts.forEach((x) => {
      grouped.set(x.shop_id, [...(grouped.get(x.shop_id) ?? []), x]);
    });
    return Array.from(grouped.entries()).map(([shopId, items]) => ({
      shopId,
      items,
      full: items.reduce((s, x) => s + (x.full_cylinders ?? x.stock), 0),
      empty: items.reduce((s, x) => s + (x.empty_cylinders ?? 0), 0),
    }));
  }, [gasProducts]);

  const closeEditor = () => setEditingId(null);
  const toggleShop = (shopId: string) => {
    setExpandedShops((prev) => {
      const next = new Set(prev);
      next.has(shopId) ? next.delete(shopId) : next.add(shopId);
      return next;
    });
  };

  const handleSave = async (product: Product) => {
    const d = drafts[product.id];
    if (!d) return;
    const full = Math.max(0, Number(d.full) || 0);
    const empty = Math.max(0, Number(d.empty) || 0);
    setSavingId(product.id);
    await updateProduct(product.id, { full_cylinders: full, empty_cylinders: empty, stock: full });
    setProducts((prev) => prev.map((x) => x.id === product.id ? { ...x, full_cylinders: full, empty_cylinders: empty, stock: full } : x));
    setSavingId(null);
    closeEditor();
  };

  const handleAddEmpty = async (product: Product) => {
    const add = Number(addValues[product.id] || 0);
    if (Number.isNaN(add)) return;
    const nextEmpty = Math.max(0, (product.empty_cylinders ?? 0) + add);
    const nextFull = product.full_cylinders ?? product.stock;
    setSavingId(product.id);
    await updateProduct(product.id, { full_cylinders: nextFull, empty_cylinders: nextEmpty, stock: nextFull });
    setProducts((prev) => prev.map((x) => x.id === product.id ? { ...x, empty_cylinders: nextEmpty } : x));
    setDrafts((prev) => ({ ...prev, [product.id]: { full: String(nextFull), empty: String(nextEmpty) } }));
    setSavingId(null);
  };

  const handleRefillConfirmed = async (product: Product) => {
    setConfirm(null);
    await handleRefill(product);
  };

  const handleRestockConfirmed = async (product: Product) => {
    setConfirm(null);
    await handleRestock(product);
  };

  const handleRefill = async (product: Product) => {
    const qty = Number(refillValues[product.id] || 0);
    const currentEmpty = product.empty_cylinders ?? 0;
    if (qty <= 0 || qty > currentEmpty) {
      setRefillErrors((prev) => ({ ...prev, [product.id]: `Only ${currentEmpty} empty available.` }));
      return;
    }
    setRefillErrors((prev) => { const n = { ...prev }; delete n[product.id]; return n; });
    const nextEmpty = currentEmpty - qty;
    const nextFull = (product.full_cylinders ?? product.stock) + qty;
    const shop = shops.find((s) => s.id === product.shop_id);
    setSavingId(product.id);
    await updateProduct(product.id, { full_cylinders: nextFull, empty_cylinders: nextEmpty, stock: nextFull });
    await createRefillLog({ product_id: product.id, product_name: product.name, shop_id: product.shop_id, shop_name: shop?.name ?? '', quantity: qty, type: 'gas_refill', notes: '' });
    const updatedLogs = await getRefillLogs();
    setLogs(updatedLogs);
    setProducts((prev) => prev.map((x) => x.id === product.id ? { ...x, full_cylinders: nextFull, empty_cylinders: nextEmpty, stock: nextFull } : x));
    setDrafts((prev) => ({ ...prev, [product.id]: { full: String(nextFull), empty: String(nextEmpty) } }));
    setRefillValues((prev) => ({ ...prev, [product.id]: '1' }));
    setSavingId(null);
  };

  const handleRestock = async (product: Product) => {
    const qty = Number(restockValues[product.id] || 0);
    if (qty <= 0) return;
    const nextStock = product.stock + qty;
    const shop = shops.find((s) => s.id === product.shop_id);
    setSavingId(product.id);
    await updateProduct(product.id, { stock: nextStock });
    await createRefillLog({ product_id: product.id, product_name: product.name, shop_id: product.shop_id, shop_name: shop?.name ?? '', quantity: qty, type: 'stock_restock', notes: '' });
    const updatedLogs = await getRefillLogs();
    setLogs(updatedLogs);
    setAllProducts((prev) => prev.map((x) => x.id === product.id ? { ...x, stock: nextStock } : x));
    setRestockValues((prev) => ({ ...prev, [product.id]: '1' }));
    setSavingId(null);
  };

  if (user?.role !== 'admin') return null;
  if (loading) return <div className="flex items-center justify-center py-20 text-gray-400 text-sm">Loading...</div>;

  return (
    <div className="space-y-6 pb-24 lg:pb-6">

      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-gray-900">Stock & Cylinders</h1>
        <p className="text-sm text-gray-400 mt-0.5">Manage gas cylinders and restock products</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Full Cylinders', value: totalFull, icon: 'ri-checkbox-circle-line', color: 'text-emerald-600', bg: 'bg-emerald-50' },
          { label: 'Empty Cylinders', value: totalEmpty, icon: 'ri-circle-line', color: 'text-gray-500', bg: 'bg-gray-100' },
          { label: 'Refill Logs', value: logs.length, icon: 'ri-history-line', color: 'text-violet-600', bg: 'bg-violet-50' },
        ].map((c) => (
          <div key={c.label} className="bg-white rounded-2xl border border-gray-100 p-4">
            <div className={`w-9 h-9 ${c.bg} rounded-xl flex items-center justify-center mb-2`}>
              <i className={`${c.icon} ${c.color} text-base`}></i>
            </div>
            <p className="text-xl font-bold text-gray-900">{c.value}</p>
            <p className="text-xs text-gray-400 mt-0.5">{c.label}</p>
          </div>
        ))}
      </div>

      {/* Refill History */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-gray-900">Refill & Restock History</h2>
            <p className="text-xs text-gray-400 mt-0.5">{logs.length} records</p>
          </div>
          <button
            onClick={() => navigate('/refill-history')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet-50 text-violet-700 hover:bg-violet-100 transition-colors cursor-pointer text-xs font-semibold"
          >
            <i className="ri-calendar-check-line"></i>
            View All by Date
          </button>
        </div>
        {logs.length === 0 ? (
          <div className="py-10 text-center text-sm text-gray-400">No refill records yet</div>
        ) : (
          <div className="divide-y divide-gray-50">
            {logs.slice(0, 20).map((log) => (
              <div key={log.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${log.type === 'gas_refill' ? 'bg-orange-50' : 'bg-blue-50'}`}>
                    <i className={`text-sm ${log.type === 'gas_refill' ? 'ri-fire-line text-orange-500' : 'ri-archive-line text-blue-500'}`}></i>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-900">{log.product_name}</p>
                    <p className="text-xs text-gray-400">{log.shop_name}</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${log.type === 'gas_refill' ? 'bg-orange-100 text-orange-700' : 'bg-blue-100 text-blue-700'}`}>
                    +{log.quantity} {log.type === 'gas_refill' ? 'cylinders' : 'units'}
                  </span>
                  <p className="text-xs text-gray-400 mt-1">{formatDateTime(log.created_at)}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 bg-gray-100 rounded-xl p-1 w-fit">
        <button onClick={() => setActiveTab('gas')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all cursor-pointer whitespace-nowrap ${activeTab === 'gas' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
          <i className="ri-fire-line mr-1.5"></i>Gas Cylinders
        </button>
        <button onClick={() => setActiveTab('products')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all cursor-pointer whitespace-nowrap ${activeTab === 'products' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
          <i className="ri-archive-line mr-1.5"></i>Other Products
        </button>
      </div>

      {/* Gas Cylinders Tab */}
      {activeTab === 'gas' && (
        <div className="space-y-3">
          {shopGroups.map((group, gi) => {
            const shop = shops.find((s) => s.id === group.shopId);
            const isOpen = expandedShops.has(group.shopId);
            const shopTotal = group.full + group.empty;
            const shopFullPct = shopTotal > 0 ? Math.round((group.full / shopTotal) * 100) : 0;
            return (
              <div key={group.shopId} className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
                {/* Shop accordion header */}
                <button
                  type="button"
                  onClick={() => toggleShop(group.shopId)}
                  className="w-full px-4 py-4 flex items-center gap-3 hover:bg-gray-50 transition-colors cursor-pointer"
                >
                  <div className="w-9 h-9 rounded-xl bg-gray-100 flex items-center justify-center shrink-0">
                    <i className="ri-store-2-line text-gray-500 text-base"></i>
                  </div>
                  <div className="flex-1 min-w-0 text-left">
                    <p className="text-sm font-bold text-gray-900 truncate">{shop?.name ?? group.shopId}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{group.items.length} gas type{group.items.length !== 1 ? 's' : ''} · {shopTotal} cylinders</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">{group.full} full</span>
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-500">{group.empty} empty</span>
                    <i className={`ri-arrow-down-s-line text-gray-400 text-lg transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}></i>
                  </div>
                </button>

                {/* Shop summary bar */}
                {!isOpen && shopTotal > 0 && (
                  <div className="px-4 pb-3">
                    <div className="h-1.5 w-full rounded-full bg-gray-100 overflow-hidden">
                      <div className="h-full rounded-full bg-emerald-500 transition-all duration-500" style={{ width: `${shopFullPct}%` }} />
                    </div>
                  </div>
                )}

                {/* Expanded products */}
                {isOpen && (
                  <div className="border-t border-gray-100 divide-y divide-gray-50">
                    {group.items.map((product, pi) => {
                      const palette = GAS_PALETTES[(gi * 3 + pi) % GAS_PALETTES.length];
                      const draft = drafts[product.id];
                      const full = product.full_cylinders ?? product.stock;
                      const empty = product.empty_cylinders ?? 0;
                      const total = full + empty;
                      const fullPct = total > 0 ? Math.round((full / total) * 100) : 0;
                      const refillError = refillErrors[product.id];
                      const refillVal = Number(refillValues[product.id] ?? '1');
                      const refillInvalid = refillVal <= 0 || refillVal > empty || empty === 0;
                      const isEditing = editingId === product.id;

                      return (
                        <div key={product.id}>
                          {/* Collapsed product row */}
                          {!isEditing && (
                            <button
                              type="button"
                              onClick={() => setEditingId(product.id)}
                              className={`w-full text-left px-4 py-4 group bg-gradient-to-r ${palette.bg} hover:brightness-95 transition-all cursor-pointer`}
                            >
                              <div className="flex items-center gap-4">
                                <div className="relative shrink-0">
                                  <CircleProgress pct={fullPct} color={palette.ring} track={palette.track} size={60} />
                                  <div className="absolute inset-0 flex items-center justify-center">
                                    <span className="text-[11px] font-bold" style={{ color: palette.ring }}>
                                      {total > 0 ? `${fullPct}%` : '—'}
                                    </span>
                                  </div>
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-bold text-gray-900 truncate">{product.name}</p>
                                  <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                                    <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full flex items-center gap-1 ${palette.badge}`}>
                                      <span className={`w-1.5 h-1.5 rounded-full ${palette.dot}`}></span>{full} full
                                    </span>
                                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-500 flex items-center gap-1">
                                      <span className="w-1.5 h-1.5 rounded-full bg-gray-400"></span>{empty} empty
                                    </span>
                                  </div>
                                  <div className="mt-2.5 h-1.5 w-full rounded-full overflow-hidden" style={{ background: palette.track }}>
                                    {total > 0
                                      ? <div className="h-full rounded-full transition-all duration-500" style={{ width: `${fullPct}%`, background: palette.ring }} />
                                      : <div className="h-full w-1/3 rounded-full animate-pulse" style={{ background: palette.ring, opacity: 0.3 }} />
                                    }
                                  </div>
                                </div>
                                <i className="ri-pencil-line text-gray-300 group-hover:text-gray-500 text-base shrink-0 transition-colors"></i>
                              </div>
                            </button>
                          )}

                          {/* Expanded edit panel */}
                          {isEditing && (
                            <div className={`bg-gradient-to-b ${palette.bg} border-t border-gray-100`}>
                              <div className="px-4 pt-4 pb-3 flex items-center gap-4">
                                <div className="relative shrink-0">
                                  <CircleProgress pct={fullPct} color={palette.ring} track={palette.track} size={64} />
                                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                                    <span className="text-[11px] font-bold leading-none" style={{ color: palette.ring }}>{total > 0 ? `${fullPct}%` : '—'}</span>
                                    <span className="text-[9px] text-gray-400 mt-0.5">full</span>
                                  </div>
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-bold text-gray-900">{product.name}</p>
                                  <div className="flex gap-1.5 mt-1">
                                    <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${palette.badge}`}>{full} full</span>
                                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-500">{empty} empty</span>
                                  </div>
                                </div>
                                <button onClick={closeEditor} className="w-7 h-7 flex items-center justify-center rounded-lg text-gray-400 hover:bg-white/80 hover:text-gray-700 cursor-pointer transition-colors shrink-0">
                                  <i className="ri-close-line text-base"></i>
                                </button>
                              </div>

                              <div className="px-4 pb-4 space-y-3">
                                <div className="bg-white/80 rounded-xl border border-white shadow-sm p-3 space-y-2">
                                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Set Stock</p>
                                  <div className="grid grid-cols-[1fr_1fr_auto] gap-2">
                                    <div>
                                      <label className="block text-[10px] text-gray-400 mb-1">Full</label>
                                      <input type="number" min={0} value={draft?.full ?? '0'} onChange={(e) => setDrafts((p) => ({ ...p, [product.id]: { ...(p[product.id] ?? { full: '0', empty: '0' }), full: e.target.value } }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none bg-white" />
                                    </div>
                                    <div>
                                      <label className="block text-[10px] text-gray-400 mb-1">Empty</label>
                                      <input type="number" min={0} value={draft?.empty ?? '0'} onChange={(e) => setDrafts((p) => ({ ...p, [product.id]: { ...(p[product.id] ?? { full: '0', empty: '0' }), empty: e.target.value } }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none bg-white" />
                                    </div>
                                    <button onClick={() => handleSave(product)} disabled={savingId === product.id} className="self-end h-[38px] px-4 rounded-lg text-white text-sm font-semibold disabled:opacity-50 cursor-pointer whitespace-nowrap" style={{ background: palette.ring }}>
                                      {savingId === product.id ? '…' : 'Save'}
                                    </button>
                                  </div>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                  <div className="bg-white/80 rounded-xl p-3 space-y-2 border border-white shadow-sm">
                                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Add Empty</p>
                                    <div className="flex gap-2">
                                      <input type="number" min={0} value={addValues[product.id] ?? '1'} onChange={(e) => setAddValues((p) => ({ ...p, [product.id]: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-2 py-1.5 text-sm focus:outline-none bg-white" />
                                      <button onClick={() => handleAddEmpty(product)} disabled={savingId === product.id} className="px-3 py-1.5 rounded-lg bg-gray-200 text-gray-700 text-sm font-semibold hover:bg-gray-300 disabled:opacity-50 cursor-pointer">+</button>
                                    </div>
                                  </div>
                                  <div className={`rounded-xl p-3 space-y-2 border ${empty === 0 ? 'bg-gray-50 border-gray-200' : refillVal > empty ? 'bg-red-50 border-red-300' : 'bg-emerald-50 border-emerald-200'}`}>
                                    <div className="flex items-center justify-between">
                                      <p className={`text-[10px] font-bold uppercase tracking-wider ${empty === 0 ? 'text-gray-400' : refillVal > empty ? 'text-red-600' : 'text-emerald-700'}`}>Refill</p>
                                      {empty > 0 && <span className="text-[10px] text-gray-400 font-medium">{empty} available</span>}
                                    </div>
                                    <div className="flex gap-2">
                                      <input
                                        type="number" min={1} max={empty}
                                        value={refillValues[product.id] ?? '1'}
                                        onChange={(e) => { setRefillValues((p) => ({ ...p, [product.id]: e.target.value })); setRefillErrors((p) => { const n = { ...p }; delete n[product.id]; return n; }); }}
                                        className={`w-full border rounded-lg px-2 py-1.5 text-sm focus:outline-none bg-white text-gray-900 ${refillVal > empty && empty > 0 ? 'border-red-300' : 'border-emerald-300'}`}
                                      />
                                      <button onClick={() => { if (!refillInvalid) setConfirm({ product, type: 'refill' }); }} disabled={savingId === product.id || refillInvalid} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-sm font-bold disabled:opacity-40 cursor-pointer hover:bg-emerald-700 transition-colors">Go</button>
                                    </div>
                                    {empty === 0 && (
                                      <div className="flex items-center gap-1.5">
                                        <i className="ri-information-line text-gray-400 text-xs"></i>
                                        <p className="text-[11px] text-gray-500">No empty cylinders to refill</p>
                                      </div>
                                    )}
                                    {refillVal > empty && empty > 0 && (
                                      <div className="flex items-center gap-1.5 bg-red-100 rounded-lg px-2 py-1.5">
                                        <i className="ri-error-warning-line text-red-500 text-xs shrink-0"></i>
                                        <p className="text-[11px] text-red-600 font-semibold">Only {empty} empty cylinder{empty !== 1 ? 's' : ''} available</p>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
          {shopGroups.length === 0 && <div className="bg-white rounded-2xl border border-gray-100 py-12 text-center text-sm text-gray-400">No gas products found</div>}
        </div>
      )}

      {/* Other Products Tab */}
      {activeTab === 'products' && (
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100">
            <h2 className="text-base font-semibold text-gray-900">Restock Products</h2>
            <p className="text-xs text-gray-400 mt-0.5">Add stock to non-gas products</p>
          </div>
          <div className="divide-y divide-gray-50">
            {allProducts.length === 0 && <div className="py-12 text-center text-sm text-gray-400">No products found</div>}
            {allProducts.map((product) => {
              const shop = shops.find((s) => s.id === product.shop_id);
              return (
                <div key={product.id} className="px-5 py-4 flex items-center justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">{product.name}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{shop?.name ?? product.shop_id}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${product.stock <= (product.low_stock_threshold ?? 5) ? 'bg-red-100 text-red-600' : 'bg-gray-100 text-gray-600'}`}>
                      {product.stock} in stock
                    </span>
                    <input type="number" min={1} value={restockValues[product.id] ?? '1'} onChange={(e) => setRestockValues((p) => ({ ...p, [product.id]: e.target.value }))} className="w-16 border border-gray-200 rounded-lg px-2 py-1.5 text-sm text-center focus:outline-none focus:border-gray-400" />
                    <button onClick={() => setConfirm({ product, type: 'restock' })} disabled={savingId === product.id} className="px-3 py-1.5 rounded-lg bg-gray-900 text-white text-xs font-semibold hover:bg-gray-800 disabled:opacity-50 cursor-pointer whitespace-nowrap">
                      {savingId === product.id ? '...' : 'Restock'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
      {/* Confirmation Modal */}
      {confirm && (() => {
        const isRefill = confirm.type === 'refill';
        const qty = isRefill ? (refillValues[confirm.product.id] ?? '1') : (restockValues[confirm.product.id] ?? '1');
        const shop = shops.find((s) => s.id === confirm.product.shop_id);
        return (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-4">
            <div className="bg-emerald-600 rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden">
              {/* Coloured top band */}
              <div className="px-6 pt-6 pb-5">
                <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center mb-3">
                  <i className={`text-2xl text-white ${isRefill ? 'ri-recycle-line' : 'ri-archive-line'}`}></i>
                </div>
                <h3 className="text-lg font-bold text-white">
                  {isRefill ? 'Confirm Refill' : 'Confirm Restock'}
                </h3>
                <p className="text-sm text-white mt-0.5 opacity-90">
                  {isRefill ? 'This will move cylinders from empty → full' : 'This will add units to current stock'}
                </p>
              </div>

              {/* Details */}
              <div className="px-6 py-4 space-y-3">
                <div className="bg-white/20 rounded-xl p-3 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-white/70">Product</span>
                    <span className="text-sm font-bold text-white">{confirm.product.name}</span>
                  </div>
                  <div className="w-full h-px bg-white/20" />
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-white/70">Shop</span>
                    <span className="text-sm font-bold text-white">{shop?.name ?? confirm.product.shop_id}</span>
                  </div>
                  <div className="w-full h-px bg-white/20" />
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-white/70">{isRefill ? 'Cylinders to refill' : 'Units to add'}</span>
                    <span className="text-sm font-bold text-white">× {qty}</span>
                  </div>
                </div>
                {isRefill && (
                  <div className="flex items-start gap-2 bg-white/20 rounded-xl px-3 py-2.5">
                    <i className="ri-alert-line text-white text-base shrink-0 mt-0.5"></i>
                    <p className="text-xs font-medium text-white">Empty count will decrease by {qty}. This cannot be undone.</p>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="px-6 pb-6 flex gap-3">
                <button onClick={() => setConfirm(null)} className="flex-1 bg-white/20 text-white font-bold py-3 rounded-xl text-sm hover:bg-white/30 cursor-pointer transition-colors">
                  Cancel
                </button>
                <button
                  onClick={() => isRefill ? handleRefillConfirmed(confirm.product) : handleRestockConfirmed(confirm.product)}
                  className="flex-1 bg-white font-bold py-3 rounded-xl text-sm cursor-pointer transition-colors text-emerald-700 hover:bg-gray-50"
                >
                  Yes, {isRefill ? 'Refill Now' : 'Restock'}
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}