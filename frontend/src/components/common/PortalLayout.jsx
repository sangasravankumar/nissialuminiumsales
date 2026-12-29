import { useState } from 'react';
import { Menu, X, LogOut, Building2 } from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import LanguageSwitcher from './LanguageSwitcher';

export default function PortalLayout({ title, navItems, mobileQuickNav = [], children, loginPath, headerExtra }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate(loginPath);
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/50 backdrop-blur-[2px] lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-68 max-w-[82vw] flex-col border-r border-slate-200/80 bg-white transition-transform duration-200 lg:static lg:w-64 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-700 to-brand-900 text-white shadow-md">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-extrabold leading-tight text-slate-900">Nissi Aluminium</p>
              <p className="text-[11px] font-semibold text-brand-700">{title}</p>
            </div>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden">
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {navItems.map((item) => {
            const label = item.tKey ? t(item.tKey) : item.label;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold transition ${
                    isActive
                      ? 'bg-brand-50 text-brand-800 shadow-sm ring-1 ring-brand-100'
                      : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                  }`
                }
              >
                <item.icon className="h-5 w-5 shrink-0" />
                <span>{label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-slate-100 p-3">
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-bold text-rose-600 transition hover:bg-rose-50"
          >
            <LogOut className="h-5 w-5" />
            {t('logout')}
          </button>
        </div>
      </aside>

      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-20 border-b border-slate-100 bg-white/95 backdrop-blur-md px-3.5 py-2.5 shadow-[0_2px_12px_rgba(15,23,42,0.04)] sm:px-6">
          <div className="flex flex-col gap-2.5 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  onClick={() => setSidebarOpen(true)}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 transition active:scale-95 hover:bg-slate-200 lg:hidden"
                  aria-label="Open menu"
                >
                  <Menu className="h-5 w-5" />
                </button>
                <div className="min-w-0">
                  <h1 className="truncate text-sm font-extrabold text-slate-900 sm:text-base">
                    {user?.shopName || t('appName')}
                  </h1>
                  <p className="truncate text-[11px] font-medium text-slate-500 sm:text-xs">
                    Hello, {user?.fullName || 'Partner'} 👋
                  </p>
                </div>
              </div>
              <div className="shrink-0 md:hidden">
                <LanguageSwitcher compact />
              </div>
            </div>

            <div className="flex items-center gap-3">
              {headerExtra}
              <div className="hidden md:block">
                <LanguageSwitcher />
              </div>
            </div>
          </div>
        </header>

        <main className={`flex-1 p-3.5 sm:p-6 ${mobileQuickNav.length > 0 ? 'pb-28 md:pb-6' : ''}`}>
          {children}
        </main>
      </div>

      {/* Rapido / Zomato / PhonePe-style Mobile Bottom Navigation with Elevated Center CTA */}
      {mobileQuickNav.length > 0 && (
        <nav className="fixed inset-x-0 bottom-0 z-20 flex items-end justify-around rounded-t-2xl border-t border-slate-200/80 bg-white/95 px-2 pb-2 pt-1.5 backdrop-blur-md shadow-[0_-6px_24px_rgba(15,23,42,0.08)] md:hidden">
          {mobileQuickNav.map((item) => {
            const label = item.shortTKey ? t(item.shortTKey) : (item.shortLabel || item.label);
            if (item.isCenterFab) {
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className="-mt-6 flex flex-col items-center gap-1"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-brand-600 to-brand-800 text-white shadow-lg shadow-brand-700/35 ring-4 ring-white transition active:scale-95">
                    <item.icon className="h-6 w-6" />
                  </span>
                  <span className="max-w-[66px] truncate text-[10px] font-extrabold text-brand-800">
                    {label}
                  </span>
                </NavLink>
              );
            }
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex flex-col items-center gap-0.5 rounded-xl px-2.5 py-1 text-[10px] font-bold transition ${
                    isActive ? 'text-brand-700' : 'text-slate-500 hover:text-slate-800'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span className={`rounded-lg p-1 ${isActive ? 'bg-brand-50' : ''}`}>
                      <item.icon className="h-5 w-5" />
                    </span>
                    <span className="max-w-[58px] truncate">{label}</span>
                  </>
                )}
              </NavLink>
            );
          })}
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="flex flex-col items-center gap-0.5 rounded-xl px-2.5 py-1 text-[10px] font-bold text-slate-500 hover:text-slate-800"
          >
            <span className="rounded-lg p-1">
              <Menu className="h-5 w-5" />
            </span>
            <span>{t('navMore')}</span>
          </button>
        </nav>
      )}
    </div>
  );
}
