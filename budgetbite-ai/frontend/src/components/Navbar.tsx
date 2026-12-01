import React from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Home,
  Search,
  Sparkles,
  Wallet,
  Users,
  BarChart3,
  ShoppingBag,
  User as UserIcon,
  Bot,
  ShoppingCart,
  MapPin,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useBudget } from '../context/BudgetContext';

const DESKTOP_NAV = [
  { to: '/dashboard', label: 'Home', icon: Home },
  { to: '/explore', label: 'Explore Food', icon: Search },
  { to: '/meal-planner', label: 'AI Meal Planner', icon: Sparkles },
  { to: '/budget', label: 'Budget Manager', icon: Wallet },
  { to: '/assistant', label: 'AI Assistant', icon: Bot },
  { to: '/groups', label: 'Group Meals', icon: Users },
  { to: '/insights', label: 'Insights', icon: BarChart3 },
  { to: '/orders', label: 'My Orders', icon: ShoppingBag },
  { to: '/profile', label: 'Profile', icon: UserIcon },
];

const MOBILE_NAV = [
  { to: '/dashboard', label: 'Home', icon: Home },
  { to: '/explore', label: 'Search', icon: Search },
  { to: '/budget', label: 'Budget', icon: Wallet },
  { to: '/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/profile', label: 'Profile', icon: UserIcon },
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, logout } = useAuth();
  const { budget, cartData, mcpStatus, setIsCartOpen } = useBudget();
  const navigate = useNavigate();
  const location = useLocation();

  const cartCount = cartData?.cart.items.reduce((s, i) => s + i.quantity, 0) || 0;
  const remaining = budget ? budget.remainingToday : 0;

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#FFF9F3]">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 lg:w-72 md:flex-col md:fixed md:inset-y-0 bg-[#172337] text-white z-30 shadow-xl">
        <div className="p-5 border-b border-white/10">
          <Link to="/dashboard" className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#FC8019] flex items-center justify-center font-display font-extrabold text-white text-lg shadow-md">
              B
            </div>
            <div>
              <div className="font-display font-bold text-lg leading-tight tracking-tight">
                BudgetBite <span className="text-[#FC8019]">AI</span>
              </div>
              <div className="text-[11px] text-slate-300">Eat Smart. Spend Smart.</div>
            </div>
          </Link>

          {user && budget && (
            <button
              onClick={() => navigate('/budget')}
              className="mt-4 w-full text-left p-3 rounded-xl bg-white/10 hover:bg-white/15 transition border border-white/10"
            >
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span>Remaining Today</span>
                <span
                  className={`font-bold px-2 py-0.5 rounded-full text-[10px] ${
                    budget.status === 'EXCEEDED'
                      ? 'bg-red-500/20 text-red-300'
                      : budget.status === 'WARNING'
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'bg-emerald-500/20 text-emerald-300'
                  }`}
                >
                  {budget.percentUsedToday}% used
                </span>
              </div>
              <div className="mt-1 flex items-baseline justify-between">
                <span className="text-xl font-bold text-white">
                  ₹{Math.max(0, remaining)}
                </span>
                <span className="text-xs text-slate-400">of ₹{budget.dailyLimit}</span>
              </div>
              <div className="mt-2 h-1.5 bg-white/10 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    budget.status === 'EXCEEDED'
                      ? 'bg-red-500'
                      : budget.status === 'WARNING'
                      ? 'bg-[#F59E0B]'
                      : 'bg-[#16A34A]'
                  }`}
                  style={{ width: `${Math.min(100, budget.percentUsedToday)}%` }}
                />
              </div>
            </button>
          )}
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto no-scrollbar">
          {DESKTOP_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                    isActive
                      ? 'bg-[#FC8019] text-white shadow-md'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-3">
          {mcpStatus && (
            <div className="px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-[11px]">
              <div className="flex items-center gap-1.5 font-semibold text-slate-200">
                <ShieldCheck className="w-3.5 h-3.5 text-[#FC8019]" />
                {mcpStatus.connected ? 'Swiggy MCP Live' : 'Demo Data Mode'}
              </div>
              <p className="text-slate-400 mt-0.5 leading-tight">
                {mcpStatus.connected ? 'OAuth 2.1 Session Active' : 'MCP Not Connected • Local DB'}
              </p>
            </div>
          )}

          {user && (
            <div className="flex items-center justify-between px-2">
              <div className="truncate">
                <div className="text-sm font-semibold truncate">{user.name}</div>
                <div className="text-[11px] text-slate-400 truncate">{user.email}</div>
              </div>
              <button
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                title="Logout"
                className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 md:pl-64 lg:pl-72 flex flex-col min-h-screen">
        {/* Top Header */}
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-orange-100 px-4 md:px-8 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link to="/dashboard" className="md:hidden flex items-center gap-2 shrink-0">
              <div className="w-8 h-8 rounded-lg bg-[#FC8019] flex items-center justify-center font-display font-bold text-white">
                B
              </div>
            </Link>
            <div className="flex items-center gap-1.5 text-xs sm:text-sm text-slate-600 truncate">
              <MapPin className="w-4 h-4 text-[#FC8019] shrink-0" />
              <span className="font-semibold text-[#172337] truncate">
                {user?.profile?.defaultLocation || 'Hostel Block B, Main Campus'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {budget && (
              <Link
                to="/budget"
                className="md:hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-orange-50 border border-orange-200 text-xs font-semibold text-[#172337]"
              >
                <Wallet className="w-3.5 h-3.5 text-[#FC8019]" />
                <span>₹{Math.max(0, remaining)} left</span>
              </Link>
            )}

            <Link
              to="/assistant"
              className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                location.pathname === '/assistant'
                  ? 'bg-[#172337] text-white border-[#172337]'
                  : 'bg-orange-50 text-[#172337] border-orange-200 hover:bg-orange-100'
              }`}
            >
              <Bot className="w-3.5 h-3.5 text-[#FC8019]" />
              Ask Budget AI
            </Link>

            <button
              onClick={() => setIsCartOpen(true)}
              className="relative inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#FC8019] hover:bg-[#E36B09] text-white text-sm font-semibold shadow-sm transition"
            >
              <ShoppingCart className="w-4 h-4" />
              <span className="hidden sm:inline">Cart</span>
              {cartCount > 0 && (
                <span className="px-1.5 py-0.5 text-[11px] font-bold rounded-full bg-[#172337] text-white">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-8 pb-24 md:pb-10 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-orange-100 flex items-center justify-around py-1.5 shadow-lg">
        {MOBILE_NAV.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 px-3 py-1 rounded-lg text-[11px] font-medium ${
                  isActive ? 'text-[#FC8019]' : 'text-slate-500'
                }`
              }
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
};
