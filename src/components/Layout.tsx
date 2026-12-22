import React, { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  MessageSquareText,
  Sprout,
  CloudSun,
  FolderLock,
  Users,
  Landmark,
  TrendingUp,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/chatbot', label: 'AI Chatbot', icon: MessageSquareText },
  { to: '/crops', label: 'Crop Advisory', icon: Sprout },
  { to: '/weather', label: 'Weather', icon: CloudSun },
  { to: '/documents', label: 'Document Vault', icon: FolderLock },
  { to: '/community', label: 'Community', icon: Users },
  { to: '/schemes', label: 'Gov Schemes', icon: Landmark },
  { to: '/mandi', label: 'Mandi Prices', icon: TrendingUp },
];

const ROUTE_TITLES: Record<string, string> = {
  '/': 'Dashboard',
  '/chatbot': 'AI Farming Chatbot',
  '/crops': 'Crop Recommendation',
  '/weather': 'Weather Monitoring',
  '/documents': 'Farmer Document Vault',
  '/community': 'Farmer Community',
  '/schemes': 'Government Schemes',
  '/mandi': 'Market Prices',
};

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const pageTitle = ROUTE_TITLES[location.pathname] || 'Dashboard';

  const handleLogout = async () => {
    await logout();
    navigate('/auth');
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-[#e2e8e3]">
      <div className="flex items-center justify-between px-5 h-16 border-b border-[#e2e8e3]">
        <NavLink
          to="/"
          onClick={() => setMobileOpen(false)}
          className="font-display text-lg font-bold tracking-tight text-[#122017] whitespace-nowrap shrink-0"
        >
          KrishiMitra
        </NavLink>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-md text-[#526358] hover:bg-[#f2f5f2]"
          aria-label="Close navigation menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Main navigation">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-[#effaf3] text-[#115831]'
                  : 'text-[#526358] hover:bg-[#f4f7f4] hover:text-[#122017]'
              }`
            }
          >
            <Icon className="w-4 h-4 shrink-0" strokeWidth={1.8} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-[#e2e8e3]">
        <div className="mb-3 px-1">
          <div className="text-sm font-semibold text-[#122017] truncate">{user?.name}</div>
          <div className="text-xs text-[#526358] truncate">
            {user?.district} · {user?.state}
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-[#526358] border border-[#e2e8e3] rounded-lg hover:bg-[#f4f7f4] hover:text-[#122017] transition-colors whitespace-nowrap"
        >
          <LogOut className="w-3.5 h-3.5 shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#f8faf8] text-[#122017]">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/30"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-64 max-w-[80vw] h-full">{sidebarContent}</aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur border-b border-[#e2e8e3] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#526358] hover:bg-[#f4f7f4]"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-[#526358] whitespace-nowrap">KrishiMitra</span>
              <span className="hidden sm:inline text-[#b8c4bb]" aria-hidden="true">
                /
              </span>
              <h1 className="font-display font-semibold text-[#122017] text-base truncate">
                {pageTitle}
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('/chatbot')}
            className="px-4 py-2 text-xs font-medium text-white bg-[#156f3c] rounded-lg hover:bg-[#115831] transition-colors whitespace-nowrap shrink-0"
          >
            Ask AI Advisor
          </button>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-8 max-w-[1280px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
