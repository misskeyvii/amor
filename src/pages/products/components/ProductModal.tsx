import { useState, useEffect, type FormEvent } from 'react';
import type { Shop, Category } from '@/services/shops';
import type { Product } from '@/services/products';

interface ProductModalProps {
  product?: Product | null;
  presetShopId?: string;
  shops: Shop[];
  categories: Category[];
  onClose: () => void;
  onSave: (product: Omit<Product, 'id'> & { id?: string }) => void;
}

export default function ProductModal({ product, presetShopId = '', shops, categories, onClose, onSave }: ProductModalProps) {
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [shopId, setShopId] = useState(presetShopId);
  const [categoryId, setCategoryId] = useState('');
  const [stock, setStock] = useState<number | ''>('');
  const [fullCylinders, setFullCylinders] = useState<number | ''>('');
  const [emptyCylinders, setEmptyCylinders] = useState<number | ''>('');
  const [refillQty, setRefillQty] = useState<number | ''>('');
  const [refillError, setRefillError] = useState('');
  const [price, setPrice] = useState('');
  const [threshold, setThreshold] = useState<number | ''>(5);
  const [isService, setIsService] = useState(false);
  const [isGas, setIsGas] = useState(false);

  useEffect(() => {
    if (product) {
      setName(product.name);
      setBrand(product.brand ?? '');
      setShopId(product.shop_id);
      setCategoryId(product.category_id);
      setIsService(product.stock === 999);
      setIsGas(product.is_gas);
      setStock(product.stock === 999 ? '' : product.stock);
      setFullCylinders(product.is_gas ? (product.full_cylinders ?? product.stock) : '');
      setEmptyCylinders(product.is_gas ? (product.empty_cylinders ?? 0) : '');
      setPrice(String(product.price));
      setThreshold(product.low_stock_threshold);
    } else {
      setShopId(presetShopId);
      setIsGas(false);
      setBrand('');
      setFullCylinders('');
      setEmptyCylinders('');
      setRefillQty('');
      setRefillError('');
    }
  }, [product, presetShopId]);

  const shopCategories = categories.filter((c) => c.shop_id === shopId);

  const currentEmptyCount = Number(emptyCylinders || 0);
  const refillAmount = Number(refillQty || 0);
  const refillAmountToUse = refillAmount > 0 ? refillAmount : currentEmptyCount;
  const refillInvalid = currentEmptyCount <= 0 || refillAmountToUse <= 0 || refillAmountToUse > currentEmptyCount;

  const handleRefill = () => {
    if (refillInvalid) {
      if (currentEmptyCount <= 0) {
        setRefillError('No empty cylinders available to refill.');
      } else if (refillAmount > currentEmptyCount) {
        setRefillError(`Cannot refill ${refillAmount} cylinders. Only ${currentEmptyCount} empty available.`);
      }
      return;
    }

    setRefillError('');
    setFullCylinders((prev) => Number(prev || 0) + refillAmountToUse);
    setEmptyCylinders(currentEmptyCount - refillAmountToUse);
    setRefillQty('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const gasFull = Number(fullCylinders || 0);
    const gasEmpty = Number(emptyCylinders || 0);

    onSave({
      id: product?.id,
      name,
      brand: isGas ? (brand || name) : null,
      category_id: categoryId,
      shop_id: shopId,
      stock: isService ? 999 : isGas ? gasFull : Number(stock),
      price: Number(price),
      low_stock_threshold: isService ? 0 : Number(threshold),
      is_gas: isGas,
      full_cylinders: isGas ? gasFull : null,
      empty_cylinders: isGas ? gasEmpty : null,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white rounded-t-2xl sm:rounded-2xl w-full sm:max-w-md max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 sticky top-0 bg-white z-10">
          <h2 className="text-base font-bold text-gray-900">{product ? 'Edit Product' : 'Add New Product'}</h2>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-400 cursor-pointer">
            <i className="ri-close-line text-lg"></i>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Product Name</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} required placeholder="e.g. LPG 13kg Cylinder" className="w-full border border-gray-200 rounded-xl px-3 py-3 text-sm focus:outline-none focus:border-gray-400 text-gray-800" />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Shop</label>
            <select value={shopId} onChange={(e) => { setShopId(e.target.value); setCategoryId(''); }} required className="w-full border border-gray-200 rounded-xl px-3 py-3 text-sm focus:outline-none focus:border-gray-400 bg-white cursor-pointer text-gray-800">
              <option value="">Select shop...</option>
              {shops.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Category</label>
            <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} required disabled={!shopId} className="w-full border border-gray-200 rounded-xl px-3 py-3 text-sm focus:outline-none focus:border-gray-400 bg-white cursor-pointer disabled:opacity-50 text-gray-800">
              <option value="">Select category...</option>
              {shopCategories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            {shopId && shopCategories.length === 0 && (
              <p className="text-xs text-orange-500 mt-1.5 flex items-center gap-1"><i className="ri-alert-line text-xs"></i>No categories for this shop. Add one from the Categories tab first.</p>
            )}
          </div>

          <div>
            <button type="button" onClick={() => setIsService((v) => !v)} className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border text-sm font-medium transition-all cursor-pointer ${isService ? 'bg-indigo-50 border-indigo-200 text-indigo-700' : 'bg-gray-50 border-gray-200 text-gray-500 hover:border-gray-300'}`}>
              <div className="flex items-center gap-2">
                <i className={`ri-service-line ${isService ? 'text-indigo-500' : 'text-gray-400'}`}></i>
                <span>This is a service (unlimited / no stock count)</span>
              </div>
              <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${isService ? 'bg-indigo-500 border-indigo-500' : 'border-gray-300'}`}>
                {isService && <i className="ri-check-line text-white text-xs"></i>}
              </div>
            </button>
          </div>

          <div>
            <button type="button" onClick={() => setIsGas((v) => !v)} className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border text-sm font-medium transition-all cursor-pointer ${isGas ? 'bg-orange-50 border-orange-200 text-orange-700' : 'bg-gray-50 border-gray-200 text-gray-500 hover:border-gray-300'}`}>
              <div className="flex items-center gap-2">
                <i className={`ri-fire-line ${isGas ? 'text-orange-500' : 'text-gray-400'}`}></i>
                <span>This is a gas product</span>
              </div>
              <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${isGas ? 'bg-orange-500 border-orange-500' : 'border-gray-300'}`}>
                {isGas && <i className="ri-check-line text-white text-xs"></i>}
              </div>
            </button>
          </div>

          {isGas && (
            <div className="grid gap-3 md:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Brand</label>
                <input type="text" value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="e.g. Total, Afrox, Oryx" className="w-full border border-gray-200 rounded-xl px-3 py-3 text-sm focus:outline-none focus:border-gray-400 text-gray-800" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Full Cylinders</label>
                <input type="number" min={0} value={fullCylinders} onChange={(e) => setFullCylinders(e.target.value === '' ? '' : Number(e.target.value))} placeholder="0" className="w-full border border-gray-200 rounded-xl px-3 py-3 text-sm focus:outline-none focus:border-gray-400 text-gray-800 text-center" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Empty Cylinders</label>
                <input type="number" min={0} value={emptyCylinders} onChange={(e) => setEmptyCylinders(e.target.value === '' ? '' : Number(e.target.value))} placeholder="0" className="w-full border border-gray-200 rounded-xl px-3 py-3 text-sm focus:outline-none focus:border-gray-400 text-gray-800 text-center" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Refill Empty</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min={1}
                    max={currentEmptyCount}
                    value={refillQty}
                    onChange={(e) => {
                      setRefillQty(e.target.value === '' ? '' : Number(e.target.value));
                      setRefillError('');
                    }}
                    placeholder="0"
                    className="flex-1 border border-gray-200 rounded-xl px-3 py-3 text-sm focus:outline-none focus:border-gray-400 text-gray-800 text-center"
                  />
                  <button
                    type="button"
                    onClick={handleRefill}
                    disabled={refillInvalid}
                    className="px-3 py-3 rounded-xl border border-gray-200 bg-white text-gray-700 text-sm font-semibold hover:bg-gray-50 whitespace-nowrap disabled:opacity-50"
                  >
                    Refill
                  </button>
                </div>
                {refillError && (
                  <p className="text-xs text-red-500 mt-1.5">{refillError}</p>
                )}
              </div>
            </div>
          )}

          {!isGas && !isService && (
            <div className="grid gap-3 grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Stock</label>
                <input type="number" min={0} value={stock} onChange={(e) => setStock(e.target.value === '' ? '' : Number(e.target.value))} required={!isService} placeholder="0" className="w-full border border-gray-200 rounded-xl px-3 py-3 text-sm focus:outline-none focus:border-gray-400 text-gray-800 text-center" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Price (KSh)</label>
                <input type="number" min={0} value={price} onChange={(e) => setPrice(e.target.value)} required placeholder="0" className="w-full border border-gray-200 rounded-xl px-3 py-3 text-sm focus:outline-none focus:border-gray-400 text-gray-800 text-center font-bold" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Alert At</label>
                <input type="number" min={0} value={threshold} onChange={(e) => setThreshold(e.target.value === '' ? '' : Number(e.target.value))} placeholder="5" className="w-full border border-gray-200 rounded-xl px-3 py-3 text-sm focus:outline-none focus:border-gray-400 text-gray-800 text-center" />
              </div>
            </div>
          )}

          {(isGas || isService) && (
            <div className="grid gap-3 grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Price (KSh)</label>
                <input type="number" min={0} value={price} onChange={(e) => setPrice(e.target.value)} required placeholder="0" className="w-full border border-gray-200 rounded-xl px-3 py-3 text-sm focus:outline-none focus:border-gray-400 text-gray-800 text-center font-bold" />
              </div>
              {isGas ? (
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Alert At</label>
                  <input type="number" min={0} value={threshold} onChange={(e) => setThreshold(e.target.value === '' ? '' : Number(e.target.value))} placeholder="5" className="w-full border border-gray-200 rounded-xl px-3 py-3 text-sm focus:outline-none focus:border-gray-400 text-gray-800 text-center" />
                </div>
              ) : (
                <div></div>
              )}
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 border border-gray-200 text-gray-600 font-semibold py-3 rounded-xl text-sm hover:bg-gray-50 transition-all cursor-pointer whitespace-nowrap">Cancel</button>
            <button type="submit" className="flex-1 bg-gray-900 hover:bg-gray-800 text-white font-semibold py-3 rounded-xl text-sm transition-all cursor-pointer whitespace-nowrap">{product ? 'Save Changes' : 'Add Product'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
