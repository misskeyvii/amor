import { useState, useEffect } from 'react';
import { useAuthState } from '@/hooks/useAuth';
import { getCategory, getShop } from '@/services/shops';
import { getProducts, type Product } from '@/services/products';
import { getSales, recordSale, type Sale } from '@/services/sales';
import { createDebt, type Debt } from '@/services/debts';

type PaymentMethod = 'cash' | 'mpesa';
type GasSaleType = 'outright' | 'swap';

const TODAY = new Date().toISOString().split('T')[0];

export default function SellPage() {
  const { user } = useAuthState();
  const shopId = user?.shopId ?? '';

  const [products, setProducts] = useState<Product[]>([]);
  const [todaySales, setTodaySales] = useState<Sale[]>([]);
  const [productId, setProductId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [originalPrice, setOriginalPrice] = useState('');
  const [bargainPrice, setBargainPrice] = useState('');
  const [isBargained, setIsBargained] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [gasSaleType, setGasSaleType] = useState<GasSaleType>('swap');
  const [isDebt, setIsDebt] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [inventoryStale, setInventoryStale] = useState(false);
  const [inventoryLoadError, setInventoryLoadError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (!shopId) return;
    Promise.all([getProducts(shopId), getSales({ shopId, date: TODAY })])
      .then(([productsData, salesData]) => {
        setProducts(productsData);
        setTodaySales(salesData);
        setInventoryLoadError('');
      })
      .catch((err: unknown) => {
        console.error('Failed to load the sale form data:', err);
        setInventoryLoadError('Products or sales could not be loaded. Reload this page and try again.');
      });
  }, [shopId]);

  const selectedProduct = products.find((p) => p.id === productId);
  const availableFullCylinders = selectedProduct?.is_gas
    ? Math.max(0, selectedProduct.full_cylinders ?? selectedProduct.stock)
    : selectedProduct?.stock ?? 999;
  const finalPrice = isBargained && bargainPrice ? Number(bargainPrice) : Number(originalPrice);
  const totalAmount = quantity * finalPrice;
  const discount = isBargained && bargainPrice ? (Number(originalPrice) - Number(bargainPrice)) * quantity : 0;

  const todayTotal = todaySales.reduce((s, sale) => s + sale.total, 0);
  const todayCount = todaySales.length;
  const todayQty = todaySales.reduce((s, sale) => s + sale.quantity, 0);
  const todayCash = todaySales.filter((s) => s.payment_method === 'cash').reduce((s, sale) => s + sale.total, 0);
  const todayMpesa = todaySales.filter((s) => s.payment_method === 'mpesa').reduce((s, sale) => s + sale.total, 0);

  const handleProductChange = (pid: string) => {
    setProductId(pid);
    const prod = products.find((p) => p.id === pid);
    if (prod) {
      setOriginalPrice(String(prod.price));
      setBargainPrice('');
      setIsBargained(false);
      setGasSaleType('swap');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productId || !originalPrice || !selectedProduct) return;
    if (isDebt && !customerName) return;
    setSubmitting(true);

    try {
      const [shopData, catData] = await Promise.all([
        getShop(shopId),
        getCategory(selectedProduct.category_id),
      ]);

      if (isDebt) {
        // Employees can create debts; they start as pending for admin approval.
        // Inventory is NOT deducted until admin approves and processes the debt.
        await createDebt({
          shop_id: shopId,
          shop_name: shopData?.name ?? user?.shopName ?? '',
          product_id: productId,
          product_name: selectedProduct.name,
          category: catData?.name ?? '',
          brand: selectedProduct.brand ?? null,
          quantity,
          price: finalPrice,
          total: totalAmount,
          employee_name: user?.name ?? '',
          customer_name: customerName,
          customer_phone: customerPhone || null,
          debt_date: new Date().toISOString(),
          gas_sale_type: selectedProduct.is_gas ? gasSaleType : 'outright',
          notes: isBargained ? `Bargained from KSh ${Number(originalPrice).toLocaleString()}` : null,
          // status defaults to 'pending' inside createDebt itself;
          // approved_by/approved_at/cleared_by/cleared_at get set later
          // by approveDebt/clearDebt
        });

        // Do NOT deduct inventory here - only deduct when admin approves
        // setProducts((prev) => prev.map((p) => p.id === productId ? { ...p, ...updates } : p));
      } else {
        // Regular sale: always reduce full and add to empty (swap behavior for regular sales)
        const newSale = await recordSale({
          shop_id: shopId,
          shop_name: shopData?.name ?? user?.shopName ?? '',
          product_id: productId,
          product_name: selectedProduct.name,
          category: catData?.name ?? '',
          brand: selectedProduct.brand ?? null,
          quantity,
          original_price: Number(originalPrice),
          price: finalPrice,
          total: totalAmount,
          employee_name: user?.name ?? '',
          sale_date: new Date().toISOString(),
          payment_method: paymentMethod,
          is_bargained: isBargained,
          gas_sale_type: selectedProduct.is_gas ? gasSaleType : 'swap',
        });

        setTodaySales((prev) => [newSale, ...prev]);
        try {
          setProducts(await getProducts(shopId));
        } catch (refreshError) {
          setInventoryStale(true);
          console.error('Sale was saved, but inventory refresh failed:', refreshError);
          alert('The sale was recorded, but stock could not be refreshed. Reload this page before recording another sale.');
        }
      }

      setProductId('');
      setQuantity(1);
      setOriginalPrice('');
      setBargainPrice('');
      setIsBargained(false);
      setPaymentMethod('cash');
      setGasSaleType('swap');
      setIsDebt(false);
      setCustomerName('');
      setCustomerPhone('');
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      console.error('Failed to record sale/debt:', err);
      alert('Something went wrong recording this. Check console for details.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4 pb-24 lg:pb-6">
      {inventoryLoadError && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{inventoryLoadError}</div>}
      {inventoryStale && <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">Stock could not be refreshed after the last sale. Reload this page before recording another sale.</div>}
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-gray-900">Record a Sale</h1>
          <p className="text-xs text-gray-400 mt-0.5">
            {user?.shopName} &bull; {new Date().toLocaleDateString('en-KE', { weekday: 'short', month: 'short', day: 'numeric' })}
          </p>
        </div>
        <div className="bg-emerald-50 border border-emerald-100 rounded-xl px-3 py-1.5 text-center">
          <p className="text-xs text-emerald-500 font-medium">Today</p>
          <p className="text-sm font-bold text-emerald-700">KSh {todayTotal.toLocaleString()}</p>
        </div>
      </div>

      {/* Mini stats */}
      <div className="grid grid-cols-3 gap-2">
        <div className="bg-white rounded-xl border border-gray-100 p-3 text-center">
          <p className="text-xs text-gray-400">Sales</p>
          <p className="text-base font-bold text-gray-800 mt-0.5">{todayCount}</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 p-3 text-center">
          <p className="text-xs text-gray-400">Items</p>
          <p className="text-base font-bold text-emerald-600 mt-0.5">{todayQty}</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 p-3 text-center">
          <p className="text-xs text-gray-400">M-Pesa</p>
          <p className="text-base font-bold text-green-600 mt-0.5">
            {todayTotal > 0 ? `${Math.round((todayMpesa / todayTotal) * 100)}%` : '0%'}
          </p>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-gray-100 p-4 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-gray-900">New Sale</h2>
            <p className="text-xs text-gray-400">Select product & fill details</p>
          </div>
          {success && (
            <div className="flex items-center gap-1.5 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-1.5">
              <i className="ri-checkbox-circle-fill text-emerald-500 text-sm"></i>
              <span className="text-xs text-emerald-700 font-medium">Recorded!</span>
            </div>
          )}
        </div>

        {/* Product */}
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Product</label>
          {/* Search input to filter products */}
          <div className="relative mb-2">
            <i className="ri-search-line absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm pointer-events-none"></i>
            <input
              type="text"
              placeholder="Search products..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full border border-gray-200 rounded-xl pl-9 pr-4 py-2.5 text-sm text-gray-700 focus:outline-none focus:border-emerald-400 bg-white"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
              >
                <i className="ri-close-line text-sm"></i>
              </button>
            )}
          </div>
          <select
            value={productId}
            onChange={(e) => handleProductChange(e.target.value)}
            required
            className="w-full border border-gray-200 rounded-xl px-3 py-3 text-sm text-gray-800 focus:outline-none focus:border-emerald-400 bg-white cursor-pointer"
          >
            <option value="">Choose a product...</option>
            {products
              .filter((p) => !searchQuery || p.name.toLowerCase().includes(searchQuery.toLowerCase()))
              .map((p) => (
              <option key={p.id} value={p.id}>
                {p.is_gas ? '🔥 ' : ''}{p.name} — KSh {p.price.toLocaleString()}
                {p.is_gas ? ` (Full: ${p.full_cylinders ?? p.stock})` : ` (Stock: ${p.stock})`}
              </option>
            ))}
          </select>
          {selectedProduct && (
            <div className="mt-2 flex items-center gap-3 bg-gray-50 rounded-xl px-3 py-2">
              <div className="flex-1">
                <div className="flex items-center gap-1.5">
                  {selectedProduct.is_gas && <i className="ri-fire-line text-orange-400 text-sm"></i>}
                  <p className="text-xs font-semibold text-gray-700">{selectedProduct.name}</p>
                </div>
                {selectedProduct.is_gas && (
                  <div className="flex items-center gap-3 mt-1">
                    <span className="text-xs text-emerald-600 font-medium">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block mr-1"></span>
                      {selectedProduct.full_cylinders ?? selectedProduct.stock} full
                    </span>
                    <span className="text-xs text-gray-400 font-medium">
                      <span className="w-1.5 h-1.5 rounded-full bg-gray-400 inline-block mr-1"></span>
                      {selectedProduct.empty_cylinders ?? 0} empty
                    </span>
                  </div>
                )}
              </div>
              <div className="text-right">
                <p className="text-xs font-bold text-gray-800">KSh {selectedProduct.price.toLocaleString()}</p>
                <p className={`text-xs font-medium mt-0.5 ${selectedProduct.stock <= selectedProduct.low_stock_threshold ? 'text-orange-500' : 'text-emerald-500'}`}>
                  {selectedProduct.is_gas ? `${selectedProduct.full_cylinders ?? selectedProduct.stock} full` : `${selectedProduct.stock} in stock`}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Gas sale type */}
        {selectedProduct?.is_gas && (
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-2 uppercase tracking-wide">How is the cylinder being sold?</label>
            <div className="grid grid-cols-2 gap-3">
              {(['swap', 'outright'] as GasSaleType[]).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setGasSaleType(type)}
                  className={`flex flex-col items-center justify-center gap-1 py-4 px-3 rounded-xl border-2 text-sm font-bold transition-all cursor-pointer ${
                    gasSaleType === type
                      ? type === 'swap' ? 'bg-orange-500 border-orange-500 text-white' : 'bg-gray-800 border-gray-800 text-white'
                      : 'bg-white border-gray-200 text-gray-500'
                  }`}
                >
                  <i className={`${type === 'swap' ? 'ri-refresh-line' : 'ri-shopping-bag-line'} text-2xl`}></i>
                  <span className="capitalize">{type}</span>
                  <span className={`text-xs font-normal text-center leading-tight ${gasSaleType === type ? 'text-white/80' : 'text-gray-400'}`}>
                    {type === 'swap' ? 'Customer returns empty' : 'Customer keeps cylinder'}
                  </span>
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-gray-500">
              Outright sales reduce full cylinders only. Exchange sales reduce full cylinders and increase empty cylinders.
            </p>
          </div>
        )}

        {/* Qty + Price */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Qty Sold</label>
            <input
              type="number" min={1} max={availableFullCylinders}
              value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} required
              className="w-full border border-gray-200 rounded-xl px-3 py-3 text-sm text-gray-800 focus:outline-none focus:border-emerald-400 text-center font-bold"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Price (KSh)</label>
            <input
              type="number" min={0} value={originalPrice}
              onChange={(e) => setOriginalPrice(e.target.value)} placeholder="0" required
              className="w-full border border-gray-200 rounded-xl px-3 py-3 text-sm text-gray-800 focus:outline-none focus:border-emerald-400 text-center font-bold"
            />
          </div>
        </div>

        {/* Bargain toggle */}
        <button
          type="button"
          onClick={() => { setIsBargained((v) => !v); if (isBargained) setBargainPrice(''); }}
          className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border text-sm font-medium transition-all cursor-pointer ${isBargained ? 'bg-amber-50 border-amber-300 text-amber-700' : 'bg-gray-50 border-gray-200 text-gray-500'}`}
        >
          <div className="flex items-center gap-2">
            <i className={`ri-price-tag-3-line ${isBargained ? 'text-amber-500' : 'text-gray-400'}`}></i>
            <span>Customer bargained the price</span>
          </div>
          <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${isBargained ? 'bg-amber-500 border-amber-500' : 'border-gray-300'}`}>
            {isBargained && <i className="ri-check-line text-white text-xs"></i>}
          </div>
        </button>

        {isBargained && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-2">
            <label className="block text-xs font-bold text-amber-700 uppercase tracking-wide">Agreed Price (KSh)</label>
            <input
              type="number" min={0} value={bargainPrice}
              onChange={(e) => setBargainPrice(e.target.value)}
              placeholder={`Listed: KSh ${Number(originalPrice || 0).toLocaleString()}`}
              required={isBargained}
              className="w-full border border-amber-300 rounded-xl px-3 py-2.5 text-sm text-gray-800 focus:outline-none focus:border-amber-400 bg-white font-bold"
            />
            {bargainPrice && Number(bargainPrice) < Number(originalPrice) && (
              <p className="text-xs text-amber-600 font-medium">
                Customer saved KSh {((Number(originalPrice) - Number(bargainPrice)) * quantity).toLocaleString()} ({Math.round(((Number(originalPrice) - Number(bargainPrice)) / Number(originalPrice)) * 100)}% off)
              </p>
            )}
          </div>
        )}

        {/* Debt toggle */}
        <button
          type="button"
          onClick={() => { setIsDebt((v) => !v); if (isDebt) { setCustomerName(''); setCustomerPhone(''); } }}
          className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border text-sm font-medium transition-all cursor-pointer ${isDebt ? 'bg-red-50 border-red-300 text-red-700' : 'bg-gray-50 border-gray-200 text-gray-500'}`}
        >
          <div className="flex items-center gap-2">
            <i className={`ri-file-list-3-line ${isDebt ? 'text-red-500' : 'text-gray-400'}`}></i>
            <span>Record as Debt (customer will pay later)</span>
          </div>
          <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${isDebt ? 'bg-red-500 border-red-500' : 'border-gray-300'}`}>
            {isDebt && <i className="ri-check-line text-white text-xs"></i>}
          </div>
        </button>

        {isDebt && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 space-y-3">
            <div>
              <label className="block text-xs font-bold text-red-700 uppercase tracking-wide mb-1.5">Customer Name *</label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                required={isDebt}
                placeholder="Enter customer name"
                className="w-full border border-red-300 rounded-xl px-3 py-2.5 text-sm text-gray-800 focus:outline-none focus:border-red-400 bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-red-700 uppercase tracking-wide mb-1.5">Customer Phone (optional)</label>
              <input
                type="text"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="Enter phone number"
                className="w-full border border-red-300 rounded-xl px-3 py-2.5 text-sm text-gray-800 focus:outline-none focus:border-red-400 bg-white"
              />
            </div>
          </div>
        )}

        {/* Payment method */}
        {!isDebt && (
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-2 uppercase tracking-wide">Payment Method</label>
            <div className="grid grid-cols-2 gap-3">
              {(['cash', 'mpesa'] as PaymentMethod[]).map((method) => (
                <button
                  key={method}
                  type="button"
                  onClick={() => setPaymentMethod(method)}
                  className={`flex items-center justify-center gap-2 py-3.5 rounded-xl border-2 text-sm font-bold transition-all cursor-pointer ${
                    paymentMethod === method
                      ? method === 'cash' ? 'bg-emerald-500 border-emerald-500 text-white' : 'bg-green-600 border-green-600 text-white'
                      : 'bg-white border-gray-200 text-gray-500'
                  }`}
                >
                  <i className={method === 'cash' ? 'ri-money-dollar-circle-line text-lg' : 'ri-smartphone-line text-lg'}></i>
                  {method === 'cash' ? 'Cash' : 'M-Pesa'}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Total preview */}
        {productId && originalPrice && (
          <div className={`rounded-xl px-4 py-3 border ${isBargained && bargainPrice ? 'bg-amber-50 border-amber-200' : 'bg-emerald-50 border-emerald-100'}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-xs font-semibold ${isBargained && bargainPrice ? 'text-amber-600' : 'text-emerald-600'}`}>
                  Total {isBargained && bargainPrice ? '· Bargained' : ''}
                </p>
                <p className="text-xs text-gray-400 mt-0.5">{quantity} × KSh {finalPrice.toLocaleString()}</p>
              </div>
              <div className="text-right">
                <span className={`text-2xl font-bold ${isBargained && bargainPrice ? 'text-amber-700' : 'text-emerald-700'}`}>
                  KSh {totalAmount.toLocaleString()}
                </span>
                {discount > 0 && <p className="text-xs text-amber-500 mt-0.5">− KSh {discount.toLocaleString()} discount</p>}
              </div>
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting || inventoryStale || !productId || !originalPrice || (isBargained && !bargainPrice) || (isDebt && !customerName)}
          className={`w-full hover:opacity-90 disabled:opacity-40 text-black font-bold py-4 rounded-xl text-base transition-all flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap ${isDebt ? 'bg-red-600' : 'bg-gray-900'}`}
        >
          {submitting ? (
            <>
              <i className="ri-loader-4-line animate-spin text-lg"></i>
              Recording...
            </>
          ) : (
            <>
              <i className={`${isDebt ? 'ri-file-list-3-line' : 'ri-check-double-line'} text-lg`}></i>
              {isDebt ? 'Record Debt' : 'Confirm Sale'}
            </>
          )}
        </button>
      </form>

      {/* Today's sales log */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
          <h3 className="text-sm font-bold text-gray-900">Today's Sales Log</h3>
          <div className="flex items-center gap-3">
            <span className="text-xs text-gray-400">{todaySales.length} entries</span>
            <span className="text-xs text-emerald-600 font-medium">Cash: KSh {todayCash.toLocaleString()}</span>
            <span className="text-gray-200">|</span>
            <span className="text-xs text-green-600 font-medium">M-Pesa: KSh {todayMpesa.toLocaleString()}</span>
          </div>
        </div>
        <div className="divide-y divide-gray-50 max-h-80 overflow-y-auto">
          {todaySales.map((s) => (
            <div key={s.id} className="px-4 py-3 flex items-center justify-between">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-sm font-semibold text-gray-800 truncate">{s.product_name}</span>
                  {s.is_bargained && <span className="bg-amber-100 text-amber-700 text-xs font-bold px-1.5 py-0.5 rounded-md">Bargained</span>}
                  {s.gas_sale_type && (
                    <span className={`text-xs font-bold px-1.5 py-0.5 rounded-md ${s.gas_sale_type === 'outright' ? 'bg-gray-100 text-gray-700' : 'bg-orange-100 text-orange-700'}`}>
                      {s.gas_sale_type === 'outright' ? 'Outright' : 'Exchange'}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                  <span className="text-xs font-bold text-emerald-600">x{s.quantity}</span>
                  <span className="text-gray-300 text-xs">·</span>
                  <span className={`text-xs font-medium flex items-center gap-0.5 ${s.payment_method === 'mpesa' ? 'text-green-600' : 'text-emerald-600'}`}>
                    <i className={s.payment_method === 'mpesa' ? 'ri-smartphone-line text-xs' : 'ri-money-dollar-circle-line text-xs'}></i>
                    {s.payment_method === 'mpesa' ? 'M-Pesa' : 'Cash'}
                  </span>
                  <span className="text-gray-300 text-xs">·</span>
                  <span className="text-xs text-gray-400 font-mono">
                    {new Date(s.sale_date).toLocaleTimeString('en-KE', { hour: '2-digit', minute: '2-digit', hour12: true })}
                  </span>
                </div>
              </div>
              <div className="text-right ml-2 shrink-0">
                <p className="text-sm font-bold text-gray-900">KSh {s.total.toLocaleString()}</p>
                {s.is_bargained && <p className="text-xs text-gray-400 line-through">KSh {(s.original_price * s.quantity).toLocaleString()}</p>}
              </div>
            </div>
          ))}
          {todaySales.length === 0 && (
            <div className="px-4 py-10 text-center">
              <div className="w-10 h-10 flex items-center justify-center bg-gray-100 rounded-full mx-auto mb-2">
                <i className="ri-receipt-line text-gray-400 text-lg"></i>
              </div>
              <p className="text-sm text-gray-400">No sales recorded yet today</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
