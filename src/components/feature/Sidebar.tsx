import { NavLink, useNavigate } from 'react-router-dom';
import { type AuthUser } from '@/hooks/useAuth';

interface SidebarProps {
  user: AuthUser;
  onLogout: () => Promise<void>;
  mobileOpen: boolean;
  onMobileClose: () => void;
}

const adminNav = [
  { path: '/', icon: 'ri-dashboard-line', label: 'Dashboard' },
  { path: '/sales', icon: 'ri-history-line', label: 'Sales History' },
  { path: '/gas-delivery', icon: 'ri-fire-line', label: 'Gas Delivery' },
  { path: '/inventory', icon: 'ri-stack-line', label: 'Inventory' },
  { path: '/empty-cylinders', icon: 'ri-fire-line', label: 'Empty Cylinders' },
  { path: '/refill-history', icon: 'ri-calendar-check-line', label: 'Refill History' },
  { path: '/products', icon: 'ri-price-tag-3-line', label: 'Products' },
  { path: '/debts', icon: 'ri-file-list-3-line', label: 'Debts' },
  { path: '/users', icon: 'ri-team-line', label: 'Users' },
];

const gasShops = ['shop-1', 'shop-2'];

function getEmployeeNav(user: AuthUser) {
  const nav = [
    { path: '/sales', icon: 'ri-history-line', label: 'My Sales' },
    { path: '/sell', icon: 'ri-shopping-cart-2-line', label: 'Record Sale' },
  ];
  if (gasShops.includes(user.shopId ?? '')) {
    nav.push({ path: '/gas-delivery', icon: 'ri-fire-line', label: 'Gas Delivery' });
  }
  return nav;
}

const shopColors: Record<string, string> = {
  'shop-1': 'bg-emerald-500',
  'shop-2': 'bg-amber-500',
  'shop-3': 'bg-indigo-500',
};

export default function Sidebar({ user, onLogout, mobileOpen, onMobileClose }: SidebarProps) {
  const navigate = useNavigate();
  const isAdmin = user.role === 'admin';
  const navItems = isAdmin ? adminNav : getEmployeeNav(user);

  const handleLogout = async () => {
    try {
      await onLogout();
      navigate('/login');
    } catch (error) {
      console.error('Failed to sign out:', error);
      alert('Could not sign out. Please try again.');
    }
  };

  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="px-6 py-5 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 flex items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-400">
            <i className="ri-store-2-line text-lg"></i>
          </div>
          <div>
            <p className="text-white font-bold text-sm leading-none">MultiShop</p>
            <p className="text-white/40 text-xs mt-0.5">Manager</p>
          </div>
        </div>
      </div>

      {/* User info */}
      <div className="px-4 py-4 border-b border-white/10">
        <div className="flex items-center gap-3 bg-white/5 rounded-xl px-3 py-3">
          <div
            className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold ${
              user.shopId ? (shopColors[user.shopId] ?? 'bg-slate-500') : 'bg-emerald-500'
            }`}
          >
            {user.name.charAt(0)}
          </div>
          <div className="overflow-hidden flex-1 min-w-0">
            <p className="text-white text-xs font-semibold truncate">{user.name}</p>
            <p className="text-white/40 text-xs truncate">
              {isAdmin ? 'Admin · All Shops' : user.shopName}
            </p>
          </div>
          {!isAdmin && (
            <span className="bg-emerald-500/20 text-emerald-400 text-xs font-semibold px-2 py-0.5 rounded-full whitespace-nowrap">
              Staff
            </span>
          )}
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 overflow-y-auto">
        <p className="text-white/30 text-xs uppercase tracking-widest font-medium px-3 mb-3">
          Menu
        </p>
        <ul className="space-y-1">
          {navItems.map((item) => (
            <li key={item.path}>
              <NavLink
                to={item.path}
                end={item.path === '/'}
                onClick={onMobileClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer ${
                    isActive
                      ? 'bg-emerald-500/20 text-emerald-400 border-l-2 border-emerald-400 pl-[10px]'
                      : 'text-white/60 hover:text-white hover:bg-white/5'
                  }`
                }
              >
                <div className="w-5 h-5 flex items-center justify-center">
                  <i className={`${item.icon} text-base`}></i>
                </div>
                {item.label}
                {item.path === '/sell' && (
                  <span className="ml-auto bg-emerald-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                    NEW
                  </span>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      {/* Logout */}
      <div className="px-3 pb-5">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-white/50 hover:text-red-400 hover:bg-red-400/10 transition-all duration-200 cursor-pointer whitespace-nowrap"
        >
          <div className="w-5 h-5 flex items-center justify-center">
            <i className="ri-logout-box-line text-base"></i>
          </div>
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex flex-col w-64 bg-[#1a1d29] h-screen fixed left-0 top-0 z-40 shrink-0">
        {sidebarContent}
      </aside>

      {/* Mobile slide-in drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={onMobileClose}
          ></div>
          <aside className="relative w-64 bg-[#1a1d29] h-full z-10 flex flex-col">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
