import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { getShops, type Shop } from '@/services/shops';
import { getProfiles, updateProfile } from '@/services/profiles';
import { useAuthState } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';

interface Profile {
  id: string;
  name: string;
  role: 'admin' | 'employee';
  shop_id: string | null;
}

const shopDots: Record<string, string> = {
  'shop-1': 'bg-emerald-400',
  'shop-2': 'bg-amber-400',
  'shop-3': 'bg-violet-400',
};

export default function UsersPage() {
  const { user, loading } = useAuthState();
  const navigate = useNavigate();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [shops, setShops] = useState<Shop[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'employee', shop_id: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [pageError, setPageError] = useState('');
  const [success, setSuccess] = useState('');
  const [editProfile, setEditProfile] = useState<Profile | null>(null);
  const [editShopId, setEditShopId] = useState('');
  const [editName, setEditName] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [profilesData, shopsData] = await Promise.all([getProfiles(), getShops()]);
      setProfiles(profilesData);
      setShops(shopsData);
      setPageError('');
    } catch (err) {
      console.error('Failed to load user-management data:', err);
      setPageError('User-management data could not be loaded. Please try again.');
    }
  }, []);

  useEffect(() => {
    if (loading) return;
    if (user?.role !== 'admin') { navigate('/'); return; }
    loadData();
  }, [user, loading, navigate, loadData]);

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const { error: createError } = await supabase.functions.invoke('manage-users', {
        body: {
          action: 'create',
          email: form.email,
          password: form.password,
          name: form.name,
          role: form.role,
          shop_id: form.shop_id || null,
        },
      });

      if (createError) throw createError;

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create user');
      setSubmitting(false);
      return;
    }

    setSuccess(`${form.name} created successfully`);
    setForm({ name: '', email: '', password: '', role: 'employee', shop_id: '' });
    setShowModal(false);
    setSubmitting(false);
    setTimeout(() => setSuccess(''), 3000);
    loadData();
  }

  async function handleUpdateShop(profile: Profile) {
    setPageError('');
    try {
      await updateProfile(profile.id, { shop_id: editShopId || null, name: editName || profile.name });
      setEditProfile(null);
      await loadData();
    } catch (err) {
      console.error('Failed to update user profile:', err);
      setPageError(err instanceof Error ? err.message : 'Failed to update user profile');
    }
  }

  async function handleDeleteUser(id: string) {
    setError('');
    setPageError('');
    try {
      const { error: deleteError } = await supabase.functions.invoke('manage-users', {
        body: { action: 'delete', user_id: id },
      });
      if (deleteError) throw deleteError;
      await loadData();
    } catch (err) {
      console.error('Failed to delete user:', err);
      setPageError(err instanceof Error ? err.message : 'Failed to delete user');
    }
  }

  const shopName = (id: string | null) => shops.find((s) => s.id === id)?.name ?? 'No shop';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Users</h1>
          <p className="text-sm text-gray-400 mt-0.5">{profiles.length} accounts</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 bg-gray-900 hover:bg-gray-800 text-white font-semibold px-4 py-2.5 rounded-xl text-sm transition-all cursor-pointer whitespace-nowrap"
        >
          <i className="ri-user-add-line"></i>
          Add User
        </button>
      </div>

      {pageError && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{pageError}</div>}

      {success && (
        <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3">
          <i className="ri-checkbox-circle-line text-emerald-500"></i>
          <p className="text-emerald-700 text-sm">{success}</p>
        </div>
      )}

      {/* Users list */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        <div className="divide-y divide-gray-100">
          {profiles.map((p) => (
            <div key={p.id} className="px-5 py-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className={`w-9 h-9 rounded-full flex items-center justify-center text-white text-sm font-bold ${p.role === 'admin' ? 'bg-emerald-500' : 'bg-amber-500'}`}>
                  {p.name?.charAt(0) ?? '?'}
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-900">{p.name}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${p.role === 'admin' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                      {p.role}
                    </span>
                    {p.shop_id && (
                      <div className="flex items-center gap-1">
                        <span className={`w-2 h-2 rounded-full ${shopDots[p.shop_id] ?? 'bg-gray-400'}`}></span>
                        <span className="text-xs text-gray-500">{shopName(p.shop_id)}</span>
                      </div>
                    )}
                    {!p.shop_id && p.role === 'employee' && (
                      <span className="text-xs text-red-400">No shop assigned</span>
                    )}
                  </div>
                </div>
              </div>

              {p.id !== user?.id && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => { setEditProfile(p); setEditShopId(p.shop_id ?? ''); setEditName(p.name ?? ''); }}
                    className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-800 font-medium px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 transition-all cursor-pointer whitespace-nowrap"
                  >
                    <i className="ri-store-line"></i>
                    Assign Shop
                  </button>
                  <button
                    onClick={() => handleDeleteUser(p.id)}
                    className="w-8 h-8 flex items-center justify-center text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all cursor-pointer"
                  >
                    <i className="ri-delete-bin-line text-sm"></i>
                  </button>
                </div>
              )}
              {p.id === user?.id && (
                <span className="text-xs text-gray-400 italic">You</span>
              )}
            </div>
          ))}
          {profiles.length === 0 && (
            <div className="px-5 py-10 text-center text-sm text-gray-400">No users yet</div>
          )}
        </div>
      </div>

      {/* Assign shop modal */}
      {editProfile && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm">
            <h3 className="text-base font-bold text-gray-900 mb-1">Edit User</h3>
            <p className="text-sm text-gray-400 mb-4">{editProfile.name}</p>
            <div className="mb-4">
              <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Name</label>
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-emerald-400"
              />
            </div>
            <select
              value={editShopId}
              onChange={(e) => setEditShopId(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-700 focus:outline-none focus:border-emerald-400 bg-white mb-4"
            >
              <option value="">No shop (Admin access)</option>
              {shops.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            <div className="flex gap-3">
              <button
                onClick={() => setEditProfile(null)}
                className="flex-1 border border-gray-200 text-gray-600 font-medium py-2.5 rounded-xl text-sm hover:bg-gray-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => handleUpdateShop(editProfile)}
                className="flex-1 bg-gray-900 hover:bg-gray-800 text-white font-medium py-2.5 rounded-xl text-sm cursor-pointer"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create user modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-bold text-gray-900">Add New User</h3>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600 cursor-pointer">
                <i className="ri-close-line text-xl"></i>
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="space-y-4" autoComplete="off">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Full Name</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-emerald-400"
                  placeholder="e.g. Jane Doe"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Email</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-emerald-400"
                  placeholder="employee@example.com"
                  autoComplete="off"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-emerald-400"
                  placeholder="Min 6 characters"
                  autoComplete="new-password"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Role</label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-emerald-400 bg-white"
                >
                  <option value="employee">Employee</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Assign to Shop</label>
                <select
                  value={form.shop_id}
                  onChange={(e) => setForm({ ...form, shop_id: e.target.value })}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-emerald-400 bg-white"
                >
                  <option value="">No shop</option>
                  {shops.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>

              {error && (
                <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl px-3 py-2.5">
                  <i className="ri-error-warning-line text-red-400 text-sm"></i>
                  <p className="text-red-600 text-xs">{error}</p>
                </div>
              )}

              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 border border-gray-200 text-gray-600 font-medium py-2.5 rounded-xl text-sm hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 bg-gray-900 hover:bg-gray-800 disabled:opacity-50 text-white font-medium py-2.5 rounded-xl text-sm cursor-pointer flex items-center justify-center gap-2"
                >
                  {submitting ? <><i className="ri-loader-4-line animate-spin"></i> Creating...</> : 'Create User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
