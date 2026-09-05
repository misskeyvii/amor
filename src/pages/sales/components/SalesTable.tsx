import { useState, useEffect, memo, useMemo, useCallback } from 'react';
import { returnSale, type Sale } from '@/services/sales';

interface SalesTableProps {
  sales: Sale[];
  filterShop: string;
  filterCategory: string;
  searchQuery: string;
  filterDate: string;
  filterPayment?: string;
  isAdmin?: boolean;
}

const shopDots: Record<string, string> = {
  'shop-1': 'bg-emerald-400',
  'shop-2': 'bg-amber-400',
  'shop-3': 'bg-violet-400',
};

function formatDate(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-KE', { day: '2-digit', month: 'short', year: 'numeric' });
}
function formatTime(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleTimeString('en-KE', { hour: '2-digit', minute: '2-digit', hour12: true });
}

export default function SalesTable({ sales, filterShop, filterCategory, searchQuery, filterDate, filterPayment, isAdmin }: SalesTableProps) {
  const [returnConfirm, setReturnConfirm] = useState<string | null>(null);
  const [returning, setReturning] = useState(false);
  const [filtered, setFiltered] = useState(sales);

  useEffect(() => {
    let result = [...sales].sort((a, b) => new Date(b.sale_date).getTime() - new Date(a.sale_date).getTime());

    if (filterShop) result = result.filter((s) => s.shop_id === filterShop);
    if (filterCategory) result = result.filter((s) => s.category === filterCategory);
    if (filterDate) result = result.filter((s) => s.sale_date.startsWith(filterDate));
    if (filterPayment) result = result.filter((s) => s.payment_method === filterPayment);
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter((s) =>
        s.product_name.toLowerCase().includes(q) ||
        s.employee_name.toLowerCase().includes(q) ||
        s.shop_name.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q)
      );
    }
    
    setFiltered(result);
  }, [sales, filterShop, filterCategory, searchQuery, filterDate, filterPayment]);

  const grandTotal = filtered.reduce((sum, s) => sum + s.total, 0);
  const totalQty = filtered.reduce((sum, s) => sum + s.quantity, 0);
  const cashTotal = filtered.filter((s) => s.payment_method === 'cash').reduce((sum, s) => sum + s.total, 0);
  const mpesaTotal = filtered.filter((s) => s.payment_method === 'mpesa').reduce((sum, s) => sum + s.total, 0);
  const bargainCount = filtered.filter((s) => s.is_bargained).length;

  const handleReturn = async (saleId: string) => {
    setReturning(true);
    try {
      await returnSale(saleId);
      setReturnConfirm(null);
      window.location.reload();
    } catch (err) {
      console.error('Failed to return sale:', err);
      alert('Failed to return sale. The database function may not exist yet. Run the SQL in scripts/return_sale_function.sql first.');
    } finally {
      setReturning(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 px-5 py-4 border-b border-gray-100">
        <div>
          <h2 className="text-base font-semibold text-gray-900">Sales History</h2>
          <p className="text-xs text-gray-400 mt-0.5">{filtered.length} records &middot; {totalQty} items sold</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 bg-emerald-50 px-3 py-1.5 rounded-lg">
            <i className="ri-money-dollar-circle-line text-emerald-600 text-sm"></i>
            <span className="text-xs font-semibold text-emerald-700">Cash: KSh {cashTotal.toLocaleString()}</span>
          </div>
          <div className="flex items-center gap-1.5 bg-green-50 px-3 py-1.5 rounded-lg">
            <i className="ri-smartphone-line text-green-600 text-sm"></i>
            <span className="text-xs font-semibold text-green-700">M-Pesa: KSh {mpesaTotal.toLocaleString()}</span>
          </div>
          {bargainCount > 0 && (
            <div className="flex items-center gap-1.5 bg-amber-50 px-3 py-1.5 rounded-lg">
              <i className="ri-price-tag-3-line text-amber-600 text-sm"></i>
              <span className="text-xs font-semibold text-amber-700">{bargainCount} bargained</span>
            </div>
          )}
          <div className="text-right">
            <p className="text-xs text-gray-400">Total</p>
            <p className="text-base font-bold text-gray-900">KSh {grandTotal.toLocaleString()}</p>
          </div>
        </div>
      </div>

      {/* Desktop table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-50 bg-gray-50/50">
              <th className="text-left text-xs text-gray-400 font-medium uppercase tracking-wider px-4 py-3">Date</th>
              <th className="text-left text-xs text-gray-400 font-medium uppercase tracking-wider px-4 py-3">Time</th>
              <th className="text-left text-xs text-gray-400 font-medium uppercase tracking-wider px-4 py-3">Shop</th>
              <th className="text-left text-xs text-gray-400 font-medium uppercase tracking-wider px-4 py-3">Product</th>
              <th className="text-left text-xs text-gray-400 font-medium uppercase tracking-wider px-4 py-3">Employee</th>
              <th className="text-center text-xs text-gray-400 font-medium uppercase tracking-wider px-4 py-3">Qty</th>
              <th className="text-right text-xs text-gray-400 font-medium uppercase tracking-wider px-4 py-3">Price</th>
              <th className="text-center text-xs text-gray-400 font-medium uppercase tracking-wider px-4 py-3">Payment</th>
              <th className="text-right text-xs text-gray-400 font-medium uppercase tracking-wider px-4 py-3">Total</th>
              {isAdmin && <th className="text-center text-xs text-gray-400 font-medium uppercase tracking-wider px-4 py-3 w-24">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={isAdmin ? 10 : 9} className="text-center py-14 text-gray-400 text-sm">
                  <i className="ri-search-line block text-2xl mb-2"></i>
                  No sales records found
                </td>
              </tr>
            ) : (
              filtered.map((s) => (
                <tr key={s.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                  <td className="px-4 py-3">
                    <span className="text-xs text-gray-600 font-medium">{formatDate(s.sale_date)}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-md font-mono">{formatTime(s.sale_date)}</span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-full flex-shrink-0 ${shopDots[s.shop_id]}`}></span>
                      <span className="text-xs text-gray-700 font-medium whitespace-nowrap">{s.shop_name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <p className="text-sm text-gray-800 font-medium">{s.product_name}</p>
                      {s.is_bargained && (
                        <span className="flex-shrink-0 bg-amber-100 text-amber-700 text-xs font-semibold px-1.5 py-0.5 rounded-md">
                          Bargained
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-gray-400">{s.category}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-sm text-gray-600">{s.employee_name}</span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-gray-100 text-sm font-bold text-gray-800">{s.quantity}</span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {s.is_bargained && s.price !== s.original_price ? (
                      <div>
                        <span className="text-sm font-semibold text-amber-600">KSh {s.price.toLocaleString()}</span>
                        <p className="text-xs text-gray-400 line-through">KSh {s.original_price.toLocaleString()}</p>
                      </div>
                    ) : (
                      <span className="text-sm text-gray-600">KSh {s.price.toLocaleString()}</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-center">
                    {s.payment_method === 'mpesa' ? (
                      <span className="inline-flex items-center gap-1 bg-green-100 text-green-700 text-xs font-semibold px-2.5 py-1 rounded-full whitespace-nowrap">
                        <i className="ri-smartphone-line text-xs"></i>
                        M-Pesa
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-700 text-xs font-semibold px-2.5 py-1 rounded-full whitespace-nowrap">
                        <i className="ri-money-dollar-circle-line text-xs"></i>
                        Cash
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span className="text-sm font-bold text-gray-900">KSh {s.total.toLocaleString()}</span>
                  </td>
                  {isAdmin && (
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => setReturnConfirm(s.id)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-red-500 hover:text-red-700 hover:bg-red-50 px-2 py-1 rounded-lg transition-all cursor-pointer"
                        title="Return this sale (restore stock)"
                      >
                        <i className="ri-arrow-go-back-line"></i>
                        Return
                      </button>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
          {filtered.length > 0 && (
            <tfoot>
              <tr className="bg-gray-50 border-t border-gray-200">
                <td colSpan={5} className="px-4 py-3 text-xs text-gray-500 font-semibold uppercase">Totals ({filtered.length} sales)</td>
                <td className="px-4 py-3 text-center">
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-emerald-100 text-sm font-bold text-emerald-800">{totalQty}</span>
                </td>
                <td className="px-4 py-3"></td>
                <td className="px-4 py-3 text-center text-xs text-gray-500">
                  <div className="space-y-0.5">
                    <p className="text-green-600 font-medium">M: KSh {mpesaTotal.toLocaleString()}</p>
                    <p className="text-emerald-600 font-medium">C: KSh {cashTotal.toLocaleString()}</p>
                  </div>
                </td>
                <td className="px-4 py-3 text-right">
                  <span className="text-sm font-bold text-emerald-700">KSh {grandTotal.toLocaleString()}</span>
                </td>
                <td></td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {/* Mobile cards */}
      <div className="md:hidden divide-y divide-gray-100">
        {filtered.length === 0 ? (
          <div className="text-center py-12 text-gray-400 text-sm">No sales records found</div>
        ) : (
          filtered.map((s) => (
            <div key={s.id} className="px-4 py-3">
              <div className="flex items-start justify-between mb-1.5">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-sm font-semibold text-gray-800">{s.product_name}</span>
                    {s.is_bargained && (
                      <span className="bg-amber-100 text-amber-700 text-xs font-semibold px-1.5 py-0.5 rounded-md whitespace-nowrap">Bargained</span>
                    )}
                  </div>
                  <p className="text-xs text-gray-400 mt-0.5">{s.category}</p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    <i className="ri-user-line mr-0.5"></i>
                    {s.employee_name}
                  </p>
                </div>
                <span className="text-sm font-bold text-gray-900 whitespace-nowrap ml-2">KSh {s.total.toLocaleString()}</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className={`w-2 h-2 rounded-full ${shopDots[s.shop_id]}`}></span>
                <span className="text-gray-500">{s.shop_name}</span>
                <span className="text-gray-300">·</span>
                <span className="font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-md">x{s.quantity}</span>
                {s.is_bargained && s.price !== s.original_price && (
                  <>
                    <span className="text-gray-300">·</span>
                    <span className="text-amber-600">KSh {s.price.toLocaleString()} <span className="line-through text-gray-400">({s.original_price.toLocaleString()})</span></span>
                  </>
                )}
                <span className="text-gray-300">·</span>
                {s.payment_method === 'mpesa' ? (
                  <span className="bg-green-100 text-green-700 font-semibold px-1.5 py-0.5 rounded-md flex items-center gap-1">
                    <i className="ri-smartphone-line"></i> M-Pesa
                  </span>
                ) : (
                  <span className="bg-emerald-100 text-emerald-700 font-semibold px-1.5 py-0.5 rounded-md flex items-center gap-1">
                    <i className="ri-money-dollar-circle-line"></i> Cash
                  </span>
                )}
                <span className="text-gray-300">·</span>
                <span className="text-gray-400">{formatDate(s.sale_date)} {formatTime(s.sale_date)}</span>
              </div>
              {isAdmin && (
                <div className="mt-2 flex justify-end">
                  <button
                    onClick={() => setReturnConfirm(s.id)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-red-500 hover:text-red-700 hover:bg-red-50 px-3 py-1.5 rounded-lg transition-all cursor-pointer"
                  >
                    <i className="ri-arrow-go-back-line"></i>
                    Return / Void
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Return confirmation modal */}
      {returnConfirm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full">
            <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center mx-auto mb-4">
              <i className="ri-arrow-go-back-line text-orange-500 text-xl"></i>
            </div>
            <h3 className="text-base font-semibold text-gray-900 text-center mb-2">Return this sale?</h3>
            <p className="text-sm text-gray-500 text-center mb-6">
              This will delete the sale record and restore the stock. This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setReturnConfirm(null)}
                disabled={returning}
                className="flex-1 border border-gray-200 text-gray-600 font-medium py-2.5 rounded-xl text-sm hover:bg-gray-50 cursor-pointer whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                onClick={() => handleReturn(returnConfirm)}
                disabled={returning}
                className="flex-1 bg-orange-500 hover:bg-orange-600 disabled:opacity-40 text-white font-medium py-2.5 rounded-xl text-sm cursor-pointer whitespace-nowrap flex items-center justify-center gap-2"
              >
                {returning ? (
                  <><i className="ri-loader-4-line animate-spin"></i> Processing...</>
                ) : (
                  <><i className="ri-arrow-go-back-line"></i> Confirm Return</>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}