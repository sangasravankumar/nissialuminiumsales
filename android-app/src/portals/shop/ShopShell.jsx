import {
  LayoutDashboard,
  Users,
  FileText,
  Receipt,
  CreditCard,
  AlertCircle,
  Star,
  BarChart3,
  MessageCircle,
  Settings,
} from 'lucide-react';
import PortalLayout from '../../components/common/PortalLayout';
import GlobalSearchBar from '../../components/common/GlobalSearchBar';
import { useLanguage } from '../../context/LanguageContext';

const SHOP_NAV = [
  { label: 'Home', tKey: 'navDashboard', to: '/shop/dashboard', icon: LayoutDashboard },
  { label: 'Customers', tKey: 'navCustomers', to: '/shop/customers', icon: Users },
  { label: 'Estimates', tKey: 'navQuotations', to: '/shop/quotations', icon: FileText },
  { label: 'Bills', tKey: 'navInvoices', to: '/shop/invoices', icon: Receipt },
  { label: 'Cash Paid', tKey: 'navPayments', to: '/shop/payments', icon: CreditCard },
  { label: 'Pending Money', tKey: 'navOutstanding', to: '/shop/outstanding', icon: AlertCircle },
  { label: 'WhatsApp', tKey: 'navWhatsapp', to: '/shop/whatsapp', icon: MessageCircle },
  { label: 'Ratings', tKey: 'navFeedback', to: '/shop/feedback', icon: Star },
  { label: 'Reports', tKey: 'navReports', to: '/shop/reports', icon: BarChart3 },
  { label: 'Settings', tKey: 'navSettings', to: '/shop/settings', icon: Settings },
];

const MOBILE_QUICK_NAV = [
  { label: 'Home', shortTKey: 'navDashboard', to: '/shop/dashboard', icon: LayoutDashboard },
  { label: 'Customers', shortTKey: 'navCustomers', to: '/shop/customers', icon: Users },
  { label: 'Estimates', shortTKey: 'navQuotations', to: '/shop/quotations', icon: FileText },
  { label: 'Bills', shortTKey: 'navInvoices', to: '/shop/invoices', icon: Receipt },
  { label: 'Pay', shortTKey: 'navPayments', to: '/shop/payments', icon: CreditCard },
];

export default function ShopShell({ children }) {
  const { t } = useLanguage();
  return (
    <PortalLayout
      title={t('shopPortal')}
      navItems={SHOP_NAV}
      mobileQuickNav={MOBILE_QUICK_NAV}
      loginPath="/shop/login"
      headerExtra={<GlobalSearchBar />}
    >
      {children}
    </PortalLayout>
  );
}
