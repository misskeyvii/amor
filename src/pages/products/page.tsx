import { useState, useEffect } from 'react';
import { getProducts, createProduct, updateProduct, deleteProduct, type Product } from '@/services/products';
import { getShops, getCategories, createCategory, deleteCategory, type Shop, type Category } from '@/services/shops';
import ProductModal from './components/ProductModal';
import CategoryModal from './components/CategoryModal';
import { useAuthState } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';

const shopAccent: Record<string, { dot: string; border: string; badge: string; bg: string; text: string }> = {
  'shop-1': { dot: 'bg-emerald-400', border: 'border-emerald-400', badge: 'bg-emerald-100 text-emerald-700', bg: 'bg-emerald-50', text: 'text-emerald-700' },
  'shop-2': { dot: 'bg-amber-400', border: 'border-amber-400', badge: 'bg-amber-100 text-amber-700', bg: 'bg-amber-50', text: 'text-amber-700' },
  'shop-3': { dot: 'bg-violet-400', border: 'border-violet-400', badge: 'bg-violet-100 text-violet-700', bg: 'bg-violet-50', text: 'text-violet-700' },
};

const categoryIcons: Record<string, string> = {
  Gas: 'ri-fire-line',
  'Phone Accessories': 'ri-smartphone-line',
  Drinks: 'ri-cup-line',
  'Phone Charging': 'ri-battery-charge-line',
  Clothing: 'ri-t-shirt-line',
  'Phone Cases': 'ri-shield-line',
  'Chargers & Cables': 'ri-flashlight-line',
  'Audio & Earphones': 'ri-headphone-line',
  'Screen Protection': 'ri-layout-line',
};

export default function ProductsPage() {
  const { user, loading: authLoading } = useAuthState();
  const navigate = useNavigate();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [shops, setShops] = useState<Shop[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeShop, setActiveShop] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showProductModal, setShowProductModal] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [presetShopId, setPresetShopId] = useState<string>('');
  const [collapsedCats, setCollapsedCats] = useState<Set<string>>(new Set());
  const [viewMode, setViewMode] = useState<'products' | 'categories'>('products');

  useEffect(() => {
    if (authLoading) return;
    if (user?.role !== 'admin') {
      navigate('/');
      return;
    }
    Promise.all([getProducts(), getCategories(), getShops()]).then(([p, c, s]) => {
      setProducts(p);
      setCategories(c);
      setShops(s);
      setLoading(false);
    });
  }, [user, authLoading, navigate]);

  if (authLoading || user?.role !== 'admin') return null;

  const toggleCat = (catId: string) => {
    setCollapsedCats((prev) => {
      const next = new Set(prev);
      if (next.has(catId)) next.delete(catId); else next.add(catId);
      return next;
    });
  };

  const handleSaveProduct = async (data: Omit<Product, 'id'> & { id?: string }) => {
    if (data.id) {
      const { id, ...updates } = data;
      await updateProduct(id, updates);
      setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, ...updates } : p)));
    } else {
      const { id: _id, ...rest } = data as Product;
      const newProd = await createProduct(rest);
      setProducts((prev) => [...prev, newProd]);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    await deleteProduct(id);
    setProducts((prev) => prev.filter((p) => p.id !== id));
    setDeleteConfirm(null);
  };

  const handleAddCategory = async (cat: { name: string; shopId: string }) => {
    const newCat = await createCategory({ name: cat.name, shop_id: cat.shopId });
    setCategories((prev) => [...prev, newCat]);
  };

  const handleDeleteCategory = async (id: string) => {
    await deleteCategory(id);
    setCategories((prev) => prev.filter((c) => c.id !== id));
  };

  const openAddProduct = (shopId?: string) => {
    setPresetShopId(shopId ?? '');
    setEditProduct(null);
    setShowProductModal(true);
  };

  const shopsToShow = activeShop === 'all' ? shops : shops.filter((s) => s.id === activeShop);
  const totalProducts = products.length;
  const lowStockCount = products.filter((p) => p.low_stock_threshold > 0 && p.stock <= p.low_stock_threshold).length;

  if (loading) return <div className="flex items-center justify-center py-20 text-gray-400 text-sm">Loading...</div>;

  return (
    <div className="space-y-5 pb-24 lg:pb-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Products &amp; Categories</h1>
          <p className="text-sm text-gray-400 mt-0.5">
            {totalProducts} products &bull; {lowStockCount > 0 ? (
              <span className="text-orange-500 font-medium">{lowStockCount} low stock</span>
            ) : 'All stocked up'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowCategoryModal(true)}
            className="flex items-center gap-2 border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 font-semibold px-4 py-2.5 rounded-xl text-sm transition-all cursor-pointer whitespace-nowrap"
          >
            <i className="ri-folder-add-line text-base"></i>
            New Category
          </button>
          <button
            onClick={() => openAddProduct(activeShop === 'all' ? '' : activeShop)}
            className="flex items-center gap-2 bg-gray-900 hover:bg-gray-800 text-white font-semibold px-4 py-2.5 rounded-xl text-sm transition-all cursor-pointer whitespace-nowrap"
          >
            <i className="ri-add-line text-base"></i>
            Add Product
          </button>
        </div>
      </div>

      {/* Shop filter tabs */}
      <div className="flex gap-2 flex-wrap items-center">
        <button
          onClick={() => setActiveShop('all')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-all cursor-pointer whitespace-nowrap ${activeShop === 'all' ? 'bg-gray-900 text-white border-gray-900' : 'bg-white text-gray-500 border-gray-200 hover:border-gray-300'}`}
        >
          All Shops
        </button>
        {shops.map((s) => (
          <button
            key={s.id}
            onClick={() => setActiveShop(s.id)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-all cursor-pointer whitespace-nowrap flex items-center gap-2 ${activeShop === s.id ? 'bg-gray-900 text-white border-gray-900' : 'bg-white text-gray-500 border-gray-200 hover:border-gray-300'}`}
          >
            <span className={`w-2 h-2 rounded-full ${shopAccent[s.id]?.dot ?? 'bg-gray-400'}`}></span>
            {s.name}
          </button>
        ))}
        <div className="ml-auto flex items-center gap-1 bg-white border border-gray-200 rounded-xl p-1">
          {(['products', 'categories'] as const).map((v) => (
            <button
              key={v}
              onClick={() => setViewMode(v)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap capitalize ${viewMode === v ? 'bg-gray-900 text-white' : 'text-gray-500 hover:text-gray-700'}`}
            >
              {v === 'products' ? 'Products' : 'Categories'}
            </button>
          ))}
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <i className="ri-search-line absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm pointer-events-none"></i>
        <input
          type="text"
          placeholder="Search products..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full border border-gray-200 rounded-xl pl-9 pr-4 py-2 text-sm text-gray-700 focus:outline-none focus:border-gray-400 bg-white"
        />
        {searchQuery && (
          <button onClick={() => setSearchQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer">
            <i className="ri-close-line text-sm"></i>
          </button>
        )}
      </div>

      {/* PRODUCTS VIEW */}
      {viewMode === 'products' && (
        <div className="space-y-6">
          {shopsToShow.map((shop) => {
            const accent = shopAccent[shop.id] ?? { dot: 'bg-gray-400', border: 'border-gray-400', badge: 'bg-gray-100 text-gray-700', bg: 'bg-gray-50', text: 'text-gray-700' };
            const shopCats = categories.filter((c) => c.shop_id === shop.id);
            const shopProds = products.filter((p) => p.shop_id === shop.id);
            const shopProdsFiltered = shopProds.filter((p) => !searchQuery || p.name.toLowerCase().includes(searchQuery.toLowerCase()));
            if (searchQuery && shopProdsFiltered.length === 0) return null;

            return (
              <div key={shop.id} className={`bg-white rounded-2xl border border-gray-100 border-l-4 ${accent.border} overflow-hidden`}>
                <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className={`w-3 h-3 rounded-full ${accent.dot}`}></span>
                    <div>
                      <h2 className="text-sm font-bold text-gray-900">{shop.name}</h2>
                      <p className="text-xs text-gray-400 mt-0.5">{shopCats.length} categories &bull; {shopProds.length} products</p>
                    </div>
                  </div>
                  <button
                    onClick={() => openAddProduct(shop.id)}
                    className="flex items-center gap-1.5 bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-600 font-semibold px-3 py-1.5 rounded-lg text-xs transition-all cursor-pointer whitespace-nowrap"
                  >
                    <i className="ri-add-line"></i>Add Product
                  </button>
                </div>

                <div className="divide-y divide-gray-50">
                  {shopCats.map((cat) => {
                    const catProds = shopProdsFiltered.filter((p) => p.category_id === cat.id);
                    if (searchQuery && catProds.length === 0) return null;
                    const isCollapsed = collapsedCats.has(cat.id);
                    const icon = categoryIcons[cat.name] ?? 'ri-price-tag-3-line';
                    const lowInCat = catProds.filter((p) => p.low_stock_threshold > 0 && p.stock <= p.low_stock_threshold).length;

                    return (
                      <div key={cat.id}>
                        <button
                          onClick={() => toggleCat(cat.id)}
                          className="w-full flex items-center gap-3 px-5 py-3 hover:bg-gray-50/60 transition-colors cursor-pointer text-left"
                        >
                          <div className={`w-7 h-7 flex items-center justify-center rounded-lg ${accent.bg}`}>
                            <i className={`${icon} text-sm ${accent.text}`}></i>
                          </div>
                          <div className="flex-1 min-w-0">
                            <span className="text-sm font-semibold text-gray-800">{cat.name}</span>
                            <span className="ml-2 text-xs text-gray-400">{catProds.length} items</span>
                            {lowInCat > 0 && <span className="ml-2 text-xs text-orange-500 font-medium"><i className="ri-alert-line mr-0.5"></i>{lowInCat} low</span>}
                          </div>
                          <button
                            onClick={(e) => { e.stopPropagation(); openAddProduct(shop.id); }}
                            className="flex items-center gap-1 text-xs text-gray-400 hover:text-gray-700 font-medium px-2 py-1 rounded-lg hover:bg-gray-100 transition-all cursor-pointer whitespace-nowrap mr-2"
                          >
                            <i className="ri-add-line text-xs"></i>Add
                          </button>
                          <div className={`w-5 h-5 flex items-center justify-center text-gray-400 transition-transform duration-200 ${isCollapsed ? '' : 'rotate-180'}`}>
                            <i className="ri-arrow-up-s-line text-base"></i>
                          </div>
                        </button>

                        {!isCollapsed && (
                          <div className="bg-gray-50/30">
                            {catProds.length === 0 ? (
                              <div className="px-14 py-4 text-xs text-gray-400 italic">No products in this category yet</div>
                            ) : (
                              <>
                                <div className="hidden md:block">
                                  <table className="w-full">
                                    <thead>
                                      <tr className="border-b border-gray-100">
                                        <th className="text-left text-xs text-gray-400 font-medium uppercase tracking-wider pl-14 pr-4 py-2.5">Product</th>
                                        <th className="text-center text-xs text-gray-400 font-medium uppercase tracking-wider px-4 py-2.5">Stock</th>
                                        <th className="text-right text-xs text-gray-400 font-medium uppercase tracking-wider px-4 py-2.5">Price</th>
                                        <th className="text-center text-xs text-gray-400 font-medium uppercase tracking-wider px-4 py-2.5 w-24">Actions</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {catProds.map((p) => {
                                        const isLow = p.low_stock_threshold > 0 && p.stock <= p.low_stock_threshold;
                                        const isService = p.stock === 999;
                                        return (
                                          <tr key={p.id} className="border-b border-gray-100/60 hover:bg-white transition-colors">
                                            <td className="pl-14 pr-4 py-3">
                                              <div className="flex items-center gap-2">
                                                <p className="text-sm font-medium text-gray-800">{p.name}</p>
                                                {p.is_gas && <span className="text-xs bg-orange-100 text-orange-600 px-1.5 py-0.5 rounded-md font-medium">Gas</span>}
                                                {isService && <span className="text-xs bg-sky-100 text-sky-600 px-1.5 py-0.5 rounded-md font-medium">Service</span>}
                                              </div>
                                              {p.is_gas && p.full_cylinders != null && (
                                                <p className="text-xs text-gray-400 mt-0.5">
                                                  <span className="text-green-600 font-medium">{p.full_cylinders} full</span>
                                                  {(p.empty_cylinders ?? 0) > 0 && <span className="text-gray-400"> &bull; {p.empty_cylinders} empty</span>}
                                                </p>
                                              )}
                                              {isLow && <span className="text-xs text-orange-500 font-medium flex items-center gap-1 mt-0.5"><i className="ri-alert-line text-xs"></i> Low stock</span>}
                                            </td>
                                            <td className="px-4 py-3 text-center">
                                              {isService ? <span className="text-xs text-sky-500 font-semibold">∞</span> : (
                                                <span className={`text-sm font-bold ${isLow ? 'text-orange-500' : 'text-gray-700'}`}>{p.stock}</span>
                                              )}
                                            </td>
                                            <td className="px-4 py-3 text-right">
                                              <span className="text-sm font-bold text-gray-800">KSh {p.price.toLocaleString()}</span>
                                            </td>
                                            <td className="px-4 py-3 text-center">
                                              <div className="flex items-center justify-center gap-2">
                                                <button onClick={() => { setEditProduct(p); setShowProductModal(true); }} className="w-7 h-7 flex items-center justify-center text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-all cursor-pointer" title="Edit">
                                                  <i className="ri-edit-line text-sm"></i>
                                                </button>
                                                <button onClick={() => setDeleteConfirm(p.id)} className="w-7 h-7 flex items-center justify-center text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all cursor-pointer" title="Delete">
                                                  <i className="ri-delete-bin-line text-sm"></i>
                                                </button>
                                              </div>
                                            </td>
                                          </tr>
                                        );
                                      })}
                                    </tbody>
                                  </table>
                                </div>
                                <div className="md:hidden divide-y divide-gray-100">
                                  {catProds.map((p) => {
                                    const isLow = p.low_stock_threshold > 0 && p.stock <= p.low_stock_threshold;
                                    const isService = p.stock === 999;
                                    return (
                                      <div key={p.id} className="pl-12 pr-4 py-3 flex items-center gap-3">
                                        <div className="flex-1 min-w-0">
                                          <div className="flex items-center gap-1.5 flex-wrap">
                                            <p className="text-sm font-medium text-gray-800">{p.name}</p>
                                            {p.is_gas && <span className="text-xs bg-orange-100 text-orange-600 px-1.5 py-0.5 rounded-md font-medium">Gas</span>}
                                          </div>
                                          {isLow && <p className="text-xs text-orange-500 font-medium mt-0.5"><i className="ri-alert-line mr-0.5"></i>Low stock</p>}
                                        </div>
                                        <div className="text-right shrink-0">
                                          <p className="text-sm font-bold text-gray-800">KSh {p.price.toLocaleString()}</p>
                                          <p className={`text-xs mt-0.5 font-medium ${isLow ? 'text-orange-500' : 'text-gray-400'}`}>{isService ? 'Service' : `Stock: ${p.stock}`}</p>
                                        </div>
                                        <div className="flex items-center gap-1 shrink-0">
                                          <button onClick={() => { setEditProduct(p); setShowProductModal(true); }} className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-gray-700 rounded-lg cursor-pointer"><i className="ri-edit-line"></i></button>
                                          <button onClick={() => setDeleteConfirm(p.id)} className="w-8 h-8 flex items-center justify-center text-gray-300 hover:text-red-400 rounded-lg cursor-pointer"><i className="ri-delete-bin-line"></i></button>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* CATEGORIES VIEW */}
      {viewMode === 'categories' && (
        <div className="space-y-4">
          {shopsToShow.map((shop) => {
            const accent = shopAccent[shop.id] ?? { dot: 'bg-gray-400', border: 'border-gray-400', bg: 'bg-gray-50', text: 'text-gray-700' };
            const shopCats = categories.filter((c) => c.shop_id === shop.id);
            return (
              <div key={shop.id} className={`bg-white rounded-2xl border border-gray-100 border-l-4 ${accent.border} overflow-hidden`}>
                <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-full ${accent.dot}`}></span>
                    <h3 className="text-sm font-bold text-gray-900">{shop.name}</h3>
                    <span className="text-xs text-gray-400">({shopCats.length} categories)</span>
                  </div>
                  <button onClick={() => setShowCategoryModal(true)} className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-800 font-medium px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 transition-all cursor-pointer whitespace-nowrap">
                    <i className="ri-add-line"></i>Add Category
                  </button>
                </div>
                <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {shopCats.map((c) => {
                    const icon = categoryIcons[c.name] ?? 'ri-price-tag-3-line';
                    const prodCount = products.filter((p) => p.category_id === c.id).length;
                    const lowCount = products.filter((p) => p.category_id === c.id && p.low_stock_threshold > 0 && p.stock <= p.low_stock_threshold).length;
                    return (
                      <div key={c.id} className="flex items-center gap-3 bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 group hover:border-gray-200 transition-all">
                        <div className={`w-9 h-9 flex items-center justify-center rounded-xl ${accent.bg} shrink-0`}>
                          <i className={`${icon} text-base ${accent.text}`}></i>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-gray-800">{c.name}</p>
                          <p className="text-xs text-gray-400 mt-0.5">{prodCount} products{lowCount > 0 && <span className="text-orange-500 ml-1">&bull; {lowCount} low</span>}</p>
                        </div>
                        <button onClick={() => handleDeleteCategory(c.id)} className="w-6 h-6 flex items-center justify-center text-gray-300 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all cursor-pointer shrink-0">
                          <i className="ri-close-line text-sm"></i>
                        </button>
                      </div>
                    );
                  })}
                  {shopCats.length === 0 && <p className="text-xs text-gray-400 py-2 col-span-3">No categories yet — add one above</p>}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Delete confirm */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full">
            <div className="w-12 h-12 bg-red-100 rounded-xl flex items-center justify-center mx-auto mb-4">
              <i className="ri-delete-bin-line text-red-500 text-xl"></i>
            </div>
            <h3 className="text-base font-semibold text-gray-900 text-center mb-2">Delete Product?</h3>
            <p className="text-sm text-gray-500 text-center mb-6">This cannot be undone.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteConfirm(null)} className="flex-1 border border-gray-200 text-gray-600 font-medium py-2.5 rounded-xl text-sm hover:bg-gray-50 cursor-pointer whitespace-nowrap">Cancel</button>
              <button onClick={() => handleDeleteProduct(deleteConfirm)} className="flex-1 bg-red-500 hover:bg-red-600 text-white font-medium py-2.5 rounded-xl text-sm cursor-pointer whitespace-nowrap">Delete</button>
            </div>
          </div>
        </div>
      )}

      {showProductModal && (
        <ProductModal
          product={editProduct}
          presetShopId={presetShopId}
          shops={shops}
          categories={categories}
          onClose={() => { setShowProductModal(false); setEditProduct(null); setPresetShopId(''); }}
          onSave={handleSaveProduct}
        />
      )}
      {showCategoryModal && (
        <CategoryModal
          shops={shops}
          onClose={() => setShowCategoryModal(false)}
          onSave={handleAddCategory}
          existing={categories}
        />
      )}
    </div>
  );
}
