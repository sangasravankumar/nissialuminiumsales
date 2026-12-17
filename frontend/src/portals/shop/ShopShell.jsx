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

const SHOP_NAV = [
  { label: 'Dashboard', to: '/shop/dashboard', icon: LayoutDashboard },
  { label: 'Customers', to: '/shop/customers', icon: Users },
  { label: 'Quotations', to: '/shop/quotations', icon: FileText },
  { label: 'Invoices', to: '/shop/invoices', icon: Receipt },
  { label: 'Payments', to: '/shop/payments', icon: CreditCard },
  { label: 'Outstanding Payments', to: '/shop/outstanding', icon: AlertCircle },
  { label: 'WhatsApp Logs', to: '/shop/whatsapp', icon: MessageCircle },
  { label: 'Customer Feedback', to: '/shop/feedback', icon: Star },
  { label: 'Reports', to: '/shop/reports', icon: BarChart3 },
  { label: 'Settings & Backup', to: '/shop/settings', icon: Settings },
];

const MOBILE_QUICK_NAV = [
  { label: 'Dashboard', shortLabel: 'Home', to: '/shop/dashboard', icon: LayoutDashboard },
  { label: 'Customers', shortLabel: 'Clients', to: '/shop/customers', icon: Users },
  { label: 'Quotations', shortLabel: 'Quotes', to: '/shop/quotations', icon: FileText },
  { label: 'Invoices', shortLabel: 'Invoices', to: '/shop/invoices', icon: Receipt },
  { label: 'Payments', shortLabel: 'Pay', to: '/shop/payments', icon: CreditCard },
];

export default function ShopShell({ children }) {
  return (
    <PortalLayout
      title="Shop Owner Portal"
      navItems={SHOP_NAV}
      mobileQuickNav={MOBILE_QUICK_NAV}
      loginPath="/shop/login"
      headerExtra={<GlobalSearchBar />}
    >
      {children}
    </PortalLayout>
  );
}
