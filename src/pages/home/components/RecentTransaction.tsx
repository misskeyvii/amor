import { useState, useEffect } from 'react';
import { getSales, type Sale } from '@/services/sales';

const TODAY = new Date().toISOString().split('T')[0];

const shopDots: Record<string, string> = {
  'shop-1': 'bg-emerald-400',
  'shop-2': 'bg-amber-400',
  'shop-3': 'bg-violet-400',
};
const shopBadge: Record<string, string> = {
  'shop-1': 'bg-emerald-500',
  'shop-2': 'bg-amber-500',
  'shop-3': 'bg-violet-500',
};

function formatTime(dateStr: string) {
  return new Date(dateStr).toLocaleTimeString('en-KE', { hour: '2-digit', minute: '2-digit', hour12: true });
}

export default function RecentTransactions() {
  const [sales, setSales] = useState<Sale[]>([]);

  useEffect(() => {
    getSales({ date: TODAY }).then(setSales);
  }, []);

  return (
    <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
      <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
        <div>
          <h2 className="text-base font-semibold text-gray-900">Today&apos;s Transactions</h2>
          <p className="text-xs text-gray-400 mt-0.5">All shops &middot; {sales.length} sales today</p>
        </div>
        <span className="flex items-center gap-1.5 text-xs text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full">
          <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse inline-block"></span>
          Live
        </span>
      </div>

      <div className="hidden md:block overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-50 bg-gray-50/50">
              <th className="text-left text-xs text-gray-400 font-medium uppercase tracking-wider px-5 py-3">Time</th>
              <th className="text-left text-xs text-gray-400 font-medium uppercase tracking-wider px-5 py-3">Shop</th>
              <th className="text-left text-xs text-gray-400 font-medium uppercase tracking-wider px-5 py-3">Employee</th>
              <th className="text-left text-xs text-gray-400 font-medium uppercase tracking-wider px-5 py-3">Product</th>
              <th className="text-center text-xs text-gray-400 font-medium uppercase tracking-wider px-5 py-3">Qty</th>
              <th className="text-center text-xs text-gray-400 font-medium uppercase tracking-wider px-5 py-3">Payment</th>
              <th className="text-right text-xs text-gray-400 font-medium uppercase tracking-wider px-5 py-3">Total</th>
            </tr>
          </thead>
          <tbody>
            {sales.length === 0 ? (
              <tr><td colSpan={7} className="text-center py-10 text-sm text-gray-400">No transactions today yet</td></tr>
            ) : sales.map((sale) => (
              <tr key={sale.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                <td className="px-5 py-3.5">
                  <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-md font-mono">{formatTime(sale.sale_date)}</span>
                </td>
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${shopDots[sale.shop_id] ?? 'bg-gray-400'}`}></span>
                    <span className="text-xs text-gray-700 font-medium whitespace-nowrap">{sale.shop_name}</span>
                  </div>
                </td>
                <td className="px-5 py-3.5">
                  <span className="text-sm text-gray-700 font-medium">{sale.employee_name}</span>
                </td>
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-1.5">
                    <p className="text-sm text-gray-800 font-medium">{sale.product_name}</p>
                    {sale.is_bargained && <span className="bg-amber-100 text-amber-700 text-xs font-semibold px-1.5 py-0.5 rounded-md">B</span>}
                  </div>
                  <span className="text-xs text-gray-400">{sale.category}</span>
                </td>
                <td className="px-5 py-3.5 text-center">
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-gray-100 text-sm font-bold text-gray-800">{sale.quantity}</span>
                </td>
                <td className="px-5 py-3.5 text-center">
                  {sale.payment_method === 'mpesa' ? (
                    <span className="inline-flex items-center gap-1 bg-green-100 text-green-700 text-xs font-semibold px-2.5 py-1 rounded-full whitespace-nowrap">
                      <i className="ri-smartphone-line text-xs"></i> M-Pesa
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-700 text-xs font-semibold px-2.5 py-1 rounded-full whitespace-nowrap">
                      <i className="ri-money-dollar-circle-line text-xs"></i> Cash
                    </span>
                  )}
                </td>
                <td className="px-5 py-3.5 text-right">
                  <span className="text-sm font-bold text-gray-900">KSh {sale.total.toLocaleString()}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="md:hidden divide-y divide-gray-100">
        {sales.map((sale) => (
          <div key={sale.id} className="px-4 py-3">
            <div className="flex items-start justify-between mb-1">
              <div className="flex items-center gap-2">
                <div className={`w-8 h-8 ${shopBadge[sale.shop_id] ?? 'bg-gray-500'} rounded-lg flex items-center justify-center flex-shrink-0`}>
                  <i className="ri-shopping-cart-line text-white text-xs"></i>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-800">{sale.product_name}</p>
                  <p className="text-xs text-gray-500">by {sale.employee_name}</p>
                </div>
              </div>
              <span className="text-sm font-bold text-gray-900 whitespace-nowrap ml-2">KSh {sale.total.toLocaleString()}</span>
            </div>
            <div className="flex items-center gap-1.5 mt-1 text-xs ml-10">
              <span className={`w-2 h-2 rounded-full ${shopDots[sale.shop_id] ?? 'bg-gray-400'}`}></span>
              <span className="text-gray-500">{sale.shop_name}</span>
              <span className="text-gray-300">·</span>
              <span className="font-semibold text-gray-700">x{sale.quantity}</span>
              <span className="text-gray-300">·</span>
              {sale.payment_method === 'mpesa' ? (
                <span className="text-green-600 font-medium flex items-center gap-0.5">
                  <i className="ri-smartphone-line text-xs"></i> M-Pesa
                </span>
              ) : (
                <span className="text-emerald-600 font-medium flex items-center gap-0.5">
                  <i className="ri-money-dollar-circle-line text-xs"></i> Cash
                </span>
              )}
              {sale.is_bargained && (
                <>
                  <span className="text-gray-300">·</span>
                  <span className="bg-amber-100 text-amber-700 text-xs font-semibold px-1 py-0.5 rounded">Bargained</span>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
