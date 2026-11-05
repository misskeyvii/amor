import { useState, useEffect } from 'react';
import { Outlet, useNavigate, NavLink } from 'react-router-dom';
import Sidebar from './Sidebar';
import { useAuthState } from '@/hooks/useAuth';

const gasShops = ['shop-1', 'shop-2'];

function getBottomNav(user: { role: string; shopId?: string | null }) {
  if (user.role === 'admin') {
    return [
      { path: '/', icon: 'ri-dashboard-line', label: 'Home' },
      { path: '/sales', icon: 'ri-history-line', label: 'Sales' },
      { path: '/inventory', icon: 'ri-stack-line', label: 'Stock' },
      { path: '/empty-cylinders', icon: 'ri-fire-line', label: 'Empty' },
      { path: '/refill-history', icon: 'ri-calendar-check-line', label: 'Refills' },
      { path: '/products', icon: 'ri-price-tag-3-line', label: 'Products' },
      { path: '/debts', icon: 'ri-file-list-3-line', label: 'Debts' },
      { path: '/users', icon: 'ri-team-line', label: 'Users' },
    ];
  }
  const nav = [
    { path: '/', icon: 'ri-dashboard-line', label: 'Home' },
    { path: '/sales', icon: 'ri-history-line', label: 'My Sales' },
    { path: '/sell', icon: 'ri-shopping-cart-2-line', label: 'Sell' },
    { path: '/my-debt', icon: 'ri-file-list-3-line', label: 'My Debts' }
  ];
  if (gasShops.includes(user.shopId ?? '')) {
    nav.push({ path: '/gas-delivery', icon: 'ri-fire-line', label: 'Gas' });
  }
  return nav;
}

export default function AppLayout() {
  const { user, logout, loading } = useAuthState();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !user) {
      navigate('/login', { replace: true });
    }
  }, [user, loading, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f4f5f7] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!user) return null;

  const bottomNav = getBottomNav(user);

  return (
    <div className="flex min-h-screen bg-[#f4f5f7]">
      <Sidebar
        user={user}
        onLogout={logout}
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
      />

      <div className="flex-1 flex flex-col lg:ml-64 min-h-screen">
        {/* Top bar */}
        <header className="sticky top-0 z-30 bg-white border-b border-gray-200/80 h-14 flex items-center px-4 lg:px-6 gap-4">
          <button
            className="lg:hidden w-9 h-9 flex items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 transition-colors cursor-pointer"
            onClick={() => setMobileOpen(true)}
          >
            <i className="ri-menu-line text-xl"></i>
          </button>
          <div className="flex-1">
            {user.role === 'employee' && (
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-400"></div>
                <span className="text-xs font-semibold text-gray-600 hidden sm:block">
                  {user.shopName}
                </span>
              </div>
            )}
          </div>
          <div className="flex items-center gap-3">
            {user.role === 'employee' && (
              <NavLink
                to="/sell"
                className={({ isActive }) =>
                  `hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-emerald-500 text-white'
                      : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                  }`
                }
              >
                <i className="ri-add-circle-line text-sm"></i>
                Record Sale
              </NavLink>
            )}
            <button className="w-9 h-9 flex items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 transition-colors cursor-pointer relative">
              <i className="ri-notification-3-line text-lg"></i>
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full"></span>
            </button>
            <div className="flex items-center gap-2">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold ${
                  user.role === 'admin' ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              >
                {user.name.charAt(0)}
              </div>
              <div className="hidden sm:block">
                <p className="text-xs font-semibold text-gray-800 leading-none">{user.name}</p>
                <p className="text-xs text-gray-400 mt-0.5 capitalize">{user.role}</p>
              </div>
            </div>
          </div>
        </header>

        {/* Main content — extra bottom padding on mobile for bottom nav */}
        <main className="flex-1 p-4 lg:p-6 pb-24 lg:pb-6">
          <Outlet />
        </main>

        {/* Mobile bottom navigation bar */}
        <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-200 safe-area-bottom">
          <div className="flex items-stretch h-16">
            {bottomNav.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/'}
                className={({ isActive }) =>
                  `flex-1 flex flex-col items-center justify-center gap-0.5 text-xs font-medium transition-colors cursor-pointer ${
                    isActive ? 'text-emerald-600' : 'text-gray-400'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <div
                      className={`w-10 h-8 flex items-center justify-center rounded-xl transition-all ${
                        isActive ? 'bg-emerald-50' : ''
                      } ${item.path === '/sell' ? 'relative' : ''}`}
                    >
                      {item.path === '/sell' ? (
                        <div
                          className={`w-9 h-9 rounded-full flex items-center justify-center shadow-sm transition-all ${
                            isActive
                              ? 'bg-emerald-500 text-white'
                              : 'bg-gray-900 text-white'
                          }`}
                        >
                          <i className={`${item.icon} text-lg`}></i>
                        </div>
                      ) : (
                        <i className={`${item.icon} text-xl`}></i>
                      )}
                    </div>
                    <span
                      className={`text-[10px] font-semibold ${
                        item.path === '/sell' ? 'mt-0.5' : ''
                      }`}
                    >
                      {item.label}
                    </span>
                  </>
                )}
              </NavLink>
            ))}
          </div>
        </nav>
      </div>
    </div>
  );
}
