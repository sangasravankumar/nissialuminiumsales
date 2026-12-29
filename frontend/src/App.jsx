import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { LanguageProvider } from './context/LanguageContext';

import AdminLoginPage from './portals/superadmin/AdminLoginPage';
import AdminDashboardPage from './portals/superadmin/AdminDashboardPage';

import ShopLoginPage from './portals/shop/ShopLoginPage';
import ForceChangePasswordPage from './portals/shop/ForceChangePasswordPage';
import ShopDashboardPage from './portals/shop/ShopDashboardPage';
import CustomersPage from './portals/shop/CustomersPage';
import CustomerHistoryPage from './portals/shop/CustomerHistoryPage';
import QuotationsPage from './portals/shop/QuotationsPage';
import QuotationBuilderPage from './portals/shop/QuotationBuilderPage';
import QuotationDetailPage from './portals/shop/QuotationDetailPage';
import InvoicesPage from './portals/shop/InvoicesPage';
import InvoiceDetailPage from './portals/shop/InvoiceDetailPage';
import PaymentsPage from './portals/shop/PaymentsPage';
import OutstandingPaymentsPage from './portals/shop/OutstandingPaymentsPage';
import WhatsAppLogsPage from './portals/shop/WhatsAppLogsPage';
import FeedbackPage from './portals/shop/FeedbackPage';
import ReportsPage from './portals/shop/ReportsPage';
import SettingsPage from './portals/shop/SettingsPage';

import PublicQuotationPage from './portals/public/PublicQuotationPage';
import PublicFeedbackPage from './portals/public/PublicFeedbackPage';

function RequireRole({ role, allowMustChange = false, children }) {
  const { user } = useAuth();
  if (!user) {
    return <Navigate to={role === 'SUPER_ADMIN' ? '/admin/login' : '/shop/login'} replace />;
  }
  if (user.role !== role) {
    return <Navigate to={user.role === 'SUPER_ADMIN' ? '/admin/dashboard' : '/shop/dashboard'} replace />;
  }
  if (role === 'SHOP_OWNER' && user.mustChangePassword && !allowMustChange) {
    return <Navigate to="/shop/change-password" replace />;
  }
  return children;
}

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <ToastProvider>
          <BrowserRouter>
          <Routes>
            <Route path="/" element={<Navigate to="/shop/login" replace />} />

            {/* Portal 1: Super Admin */}
            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route
              path="/admin/dashboard"
              element={
                <RequireRole role="SUPER_ADMIN">
                  <AdminDashboardPage />
                </RequireRole>
              }
            />

            {/* Portal 2: Shop Owner */}
            <Route path="/shop/login" element={<ShopLoginPage />} />
            <Route
              path="/shop/change-password"
              element={
                <RequireRole role="SHOP_OWNER" allowMustChange>
                  <ForceChangePasswordPage />
                </RequireRole>
              }
            />
            <Route
              path="/shop/dashboard"
              element={
                <RequireRole role="SHOP_OWNER">
                  <ShopDashboardPage />
                </RequireRole>
              }
            />
            <Route
              path="/shop/customers"
              element={
                <RequireRole role="SHOP_OWNER">
                  <CustomersPage />
                </RequireRole>
              }
            />
            <Route
              path="/shop/customers/:id"
              element={
                <RequireRole role="SHOP_OWNER">
                  <CustomerHistoryPage />
                </RequireRole>
              }
            />
            <Route
              path="/shop/quotations"
              element={
                <RequireRole role="SHOP_OWNER">
                  <QuotationsPage />
                </RequireRole>
              }
            />
            <Route
              path="/shop/quotations/new"
              element={
                <RequireRole role="SHOP_OWNER">
                  <QuotationBuilderPage />
                </RequireRole>
              }
            />
            <Route
              path="/shop/quotations/:id"
              element={
                <RequireRole role="SHOP_OWNER">
                  <QuotationDetailPage />
                </RequireRole>
              }
            />
            <Route
              path="/shop/quotations/:id/edit"
              element={
                <RequireRole role="SHOP_OWNER">
                  <QuotationBuilderPage />
                </RequireRole>
              }
            />
            <Route
              path="/shop/invoices"
              element={
                <RequireRole role="SHOP_OWNER">
                  <InvoicesPage />
                </RequireRole>
              }
            />
            <Route
              path="/shop/invoices/:id"
              element={
                <RequireRole role="SHOP_OWNER">
                  <InvoiceDetailPage />
                </RequireRole>
              }
            />
            <Route
              path="/shop/payments"
              element={
                <RequireRole role="SHOP_OWNER">
                  <PaymentsPage />
                </RequireRole>
              }
            />
            <Route
              path="/shop/outstanding"
              element={
                <RequireRole role="SHOP_OWNER">
                  <OutstandingPaymentsPage />
                </RequireRole>
              }
            />
            <Route
              path="/shop/whatsapp"
              element={
                <RequireRole role="SHOP_OWNER">
                  <WhatsAppLogsPage />
                </RequireRole>
              }
            />
            <Route
              path="/shop/feedback"
              element={
                <RequireRole role="SHOP_OWNER">
                  <FeedbackPage />
                </RequireRole>
              }
            />
            <Route
              path="/shop/reports"
              element={
                <RequireRole role="SHOP_OWNER">
                  <ReportsPage />
                </RequireRole>
              }
            />
            <Route
              path="/shop/settings"
              element={
                <RequireRole role="SHOP_OWNER">
                  <SettingsPage />
                </RequireRole>
              }
            />

            {/* Public Customer Quotation Review & Feedback Links */}
            <Route path="/q/:token" element={<PublicQuotationPage />} />
            <Route path="/feedback/:token" element={<PublicFeedbackPage />} />

            <Route path="*" element={<Navigate to="/shop/login" replace />} />
          </Routes>
          </BrowserRouter>
        </ToastProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}
