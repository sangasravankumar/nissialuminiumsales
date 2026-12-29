import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { LanguageProvider } from './context/LanguageContext';
import { warmupBackend } from './api/axiosClient';

const ShopLoginPage = lazy(() => import('./portals/shop/ShopLoginPage'));
const ForceChangePasswordPage = lazy(() => import('./portals/shop/ForceChangePasswordPage'));
const ShopDashboardPage = lazy(() => import('./portals/shop/ShopDashboardPage'));
const CustomersPage = lazy(() => import('./portals/shop/CustomersPage'));
const CustomerHistoryPage = lazy(() => import('./portals/shop/CustomerHistoryPage'));
const QuotationsPage = lazy(() => import('./portals/shop/QuotationsPage'));
const QuotationBuilderPage = lazy(() => import('./portals/shop/QuotationBuilderPage'));
const QuotationDetailPage = lazy(() => import('./portals/shop/QuotationDetailPage'));
const InvoicesPage = lazy(() => import('./portals/shop/InvoicesPage'));
const InvoiceDetailPage = lazy(() => import('./portals/shop/InvoiceDetailPage'));
const PaymentsPage = lazy(() => import('./portals/shop/PaymentsPage'));
const OutstandingPaymentsPage = lazy(() => import('./portals/shop/OutstandingPaymentsPage'));
const WhatsAppLogsPage = lazy(() => import('./portals/shop/WhatsAppLogsPage'));
const FeedbackPage = lazy(() => import('./portals/shop/FeedbackPage'));
const ReportsPage = lazy(() => import('./portals/shop/ReportsPage'));
const SettingsPage = lazy(() => import('./portals/shop/SettingsPage'));

function PageLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50">
      <div className="flex flex-col items-center gap-3">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-200 border-t-brand-700" />
        <p className="text-xs font-medium text-slate-500">Loading Nissi Sales...</p>
      </div>
    </div>
  );
}

function RequireShopOwner({ allowMustChange = false, children }) {
  const { user } = useAuth();
  if (!user || user.role !== 'SHOP_OWNER') {
    return <Navigate to="/shop/login" replace />;
  }
  if (user.mustChangePassword && !allowMustChange) {
    return <Navigate to="/shop/change-password" replace />;
  }
  return children;
}

function AndroidNativeBridge() {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    warmupBackend();

    if (!Capacitor.isNativePlatform()) return;

    StatusBar.setBackgroundColor({ color: '#0f2a5b' }).catch(() => {});
    StatusBar.setStyle({ style: Style.Light }).catch(() => {});

    const listenerPromise = CapApp.addListener('backButton', ({ canGoBack }) => {
      const rootPaths = ['/shop/dashboard', '/shop/login'];
      if (rootPaths.includes(location.pathname) || !canGoBack) {
        CapApp.exitApp();
      } else {
        navigate(-1);
      }
    });

    return () => {
      listenerPromise.then((h) => h.remove()).catch(() => {});
    };
  }, [location.pathname, navigate]);

  return null;
}

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <ToastProvider>
          <BrowserRouter>
          <AndroidNativeBridge />
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/" element={<Navigate to="/shop/dashboard" replace />} />
              <Route path="/login" element={<Navigate to="/shop/login" replace />} />
              <Route path="/shop/login" element={<ShopLoginPage />} />
              <Route
                path="/shop/change-password"
                element={
                  <RequireShopOwner allowMustChange>
                    <ForceChangePasswordPage />
                  </RequireShopOwner>
                }
              />
              <Route
                path="/shop/dashboard"
                element={
                  <RequireShopOwner>
                    <ShopDashboardPage />
                  </RequireShopOwner>
                }
              />
              <Route
                path="/shop/customers"
                element={
                  <RequireShopOwner>
                    <CustomersPage />
                  </RequireShopOwner>
                }
              />
              <Route
                path="/shop/customers/:id"
                element={
                  <RequireShopOwner>
                    <CustomerHistoryPage />
                  </RequireShopOwner>
                }
              />
              <Route
                path="/shop/quotations"
                element={
                  <RequireShopOwner>
                    <QuotationsPage />
                  </RequireShopOwner>
                }
              />
              <Route
                path="/shop/quotations/new"
                element={
                  <RequireShopOwner>
                    <QuotationBuilderPage />
                  </RequireShopOwner>
                }
              />
              <Route
                path="/shop/quotations/:id"
                element={
                  <RequireShopOwner>
                    <QuotationDetailPage />
                  </RequireShopOwner>
                }
              />
              <Route
                path="/shop/quotations/:id/edit"
                element={
                  <RequireShopOwner>
                    <QuotationBuilderPage />
                  </RequireShopOwner>
                }
              />
              <Route
                path="/shop/invoices"
                element={
                  <RequireShopOwner>
                    <InvoicesPage />
                  </RequireShopOwner>
                }
              />
              <Route
                path="/shop/invoices/:id"
                element={
                  <RequireShopOwner>
                    <InvoiceDetailPage />
                  </RequireShopOwner>
                }
              />
              <Route
                path="/shop/payments"
                element={
                  <RequireShopOwner>
                    <PaymentsPage />
                  </RequireShopOwner>
                }
              />
              <Route
                path="/shop/outstanding"
                element={
                  <RequireShopOwner>
                    <OutstandingPaymentsPage />
                  </RequireShopOwner>
                }
              />
              <Route
                path="/shop/whatsapp"
                element={
                  <RequireShopOwner>
                    <WhatsAppLogsPage />
                  </RequireShopOwner>
                }
              />
              <Route
                path="/shop/feedback"
                element={
                  <RequireShopOwner>
                    <FeedbackPage />
                  </RequireShopOwner>
                }
              />
              <Route
                path="/shop/reports"
                element={
                  <RequireShopOwner>
                    <ReportsPage />
                  </RequireShopOwner>
                }
              />
              <Route
                path="/shop/settings"
                element={
                  <RequireShopOwner>
                    <SettingsPage />
                  </RequireShopOwner>
                }
              />
              <Route path="*" element={<Navigate to="/shop/login" replace />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  </LanguageProvider>
  );
}
