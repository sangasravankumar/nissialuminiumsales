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
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-800 text-white">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold leading-tight text-slate-900">Nissi Aluminium</p>
              <p className="text-[11px] font-medium text-brand-700">{title}</p>
            </div>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="rounded-lg p-1 text-slate-500 lg:hidden">
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {navItems.map((item) => {
            const label = item.tKey ? t(item.tKey) : item.label;
            if (item.disabled) {
              return (
                <div
                  key={label}
                  className="flex cursor-not-allowed items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium text-slate-400"
                >
                  <span className="flex items-center gap-3">
                    <item.icon className="h-5 w-5" />
                    {label}
                  </span>
                </div>
              );
            }
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold transition ${
                    isActive
                      ? 'bg-brand-50 text-brand-800 shadow-sm'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                <item.icon className="h-5 w-5 shrink-0" />
                <span>{label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 p-3">
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold text-red-600 transition hover:bg-red-50"
          >
            <LogOut className="h-5 w-5" />
            {t('logout')}
          </button>
        </div>
      </aside>

      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white px-3 py-2.5 sm:px-6">
          <div className="flex flex-col gap-2.5 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  onClick={() => setSidebarOpen(true)}
                  className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
                  aria-label="Open menu"
                >
                  <Menu className="h-5 w-5" />
                </button>
                <div className="min-w-0">
                  <h1 className="truncate text-sm font-bold text-slate-900 sm:text-base">
                    {user?.shopName || t('appName')}
                  </h1>
                  <p className="truncate text-[11px] text-slate-500 sm:text-xs">
                    {user?.fullName}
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

        <main className={`flex-1 p-3 sm:p-6 ${mobileQuickNav.length > 0 ? 'pb-24 md:pb-6' : ''}`}>
          {children}
        </main>
      </div>

      {mobileQuickNav.length > 0 && (
        <nav className="fixed inset-x-0 bottom-0 z-20 flex items-center justify-around border-t border-slate-200 bg-white px-1 py-1.5 shadow-[0_-4px_12px_rgba(15,23,42,0.08)] md:hidden">
          {mobileQuickNav.map((item) => {
            const label = item.shortTKey ? t(item.shortTKey) : (item.shortLabel || item.label);
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex flex-col items-center gap-0.5 rounded-lg px-2 py-1 text-[10px] font-bold transition ${
                    isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-500 hover:text-slate-800'
                  }`
                }
              >
                <item.icon className="h-5 w-5" />
                <span className="max-w-[58px] truncate">{label}</span>
              </NavLink>
            );
          })}
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="flex flex-col items-center gap-0.5 rounded-lg px-2 py-1 text-[10px] font-bold text-slate-500 hover:text-slate-800"
          >
            <Menu className="h-5 w-5" />
            <span>{t('navMore')}</span>
          </button>
        </nav>
      )}
    </div>
  );
}
