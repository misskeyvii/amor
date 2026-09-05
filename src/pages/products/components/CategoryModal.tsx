import { useState, type FormEvent } from 'react';
import type { Shop, Category } from '@/services/shops';

interface CategoryModalProps {
  shops: Shop[];
  onClose: () => void;
  onSave: (cat: { name: string; shopId: string }) => void;
  existing: Category[];
}

export default function CategoryModal({ shops, onClose, onSave, existing }: CategoryModalProps) {
  const [name, setName] = useState('');
  const [shopId, setShopId] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const duplicate = existing.some((c) => c.name.toLowerCase() === name.toLowerCase() && c.shop_id === shopId);
    if (duplicate) { setError('Category already exists for this shop.'); return; }
    onSave({ name, shopId });
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-sm shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="text-base font-semibold text-gray-900">Add New Category</h2>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-400 cursor-pointer">
            <i className="ri-close-line text-lg"></i>
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Category Name</label>
            <input type="text" value={name} onChange={(e) => { setName(e.target.value); setError(''); }} required placeholder="e.g. Electronics" className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-indigo-400" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Assign to Shop</label>
            <select value={shopId} onChange={(e) => setShopId(e.target.value)} required className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-indigo-400 bg-white cursor-pointer">
              <option value="">Select shop...</option>
              {shops.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          {error && <p className="text-xs text-red-500">{error}</p>}
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 border border-gray-200 text-gray-600 font-medium py-2.5 rounded-xl text-sm hover:bg-gray-50 transition-all cursor-pointer whitespace-nowrap">Cancel</button>
            <button type="submit" className="flex-1 bg-indigo-500 hover:bg-indigo-600 text-white font-medium py-2.5 rounded-xl text-sm transition-all cursor-pointer whitespace-nowrap">Add Category</button>
          </div>
        </form>
      </div>
    </div>
  );
}
