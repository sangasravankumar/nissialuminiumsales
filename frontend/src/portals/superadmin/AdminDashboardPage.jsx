import { useEffect, useState } from 'react';
import {
  Store,
  CheckCircle2,
  XCircle,
  FileText,
  Receipt,
  IndianRupee,
  Plus,
  KeyRound,
  Power,
  X,
  BarChart3,
} from 'lucide-react';
import PortalLayout from '../../components/common/PortalLayout';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import Pagination from '../../components/common/Pagination';
import { usePagination } from '../../hooks/usePagination';
import { adminApi } from '../../api/services';
import { extractErrorMessage } from '../../api/axiosClient';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatINR } from '../../utils/format';

const ADMIN_NAV = [
  { label: 'Overview & Shops', to: '/admin/dashboard', icon: BarChart3 },
];

const INITIAL_SHOP_FORM = {
  shopName: '',
  tagline: 'Sales & Services',
  ownerName: '',
  mobile: '',
  email: '',
  address: '',
  quotationPrefix: 'NAW-QUO',
  temporaryPassword: '',
};

export default function AdminDashboardPage() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [form, setForm] = useState(INITIAL_SHOP_FORM);
  const [submitting, setSubmitting] = useState(false);

  const [resetTarget, setResetTarget] = useState(null);
  const [newTempPassword, setNewTempPassword] = useState('');
  const [auditLogs, setAuditLogs] = useState([]);

  const toast = useToast();

  const shopPager = usePagination(dashboard?.shops || [], 10);
  const logPager = usePagination(auditLogs, 10);

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const [data, logs] = await Promise.all([
        adminApi.getDashboard(),
        adminApi.listAuditLogs(),
      ]);
      setDashboard(data);
      setAuditLogs(logs);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load Super Admin dashboard'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleCreateShop = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await adminApi.createShop(form);
      toast.success('Shop & Shop Owner credentials created');
      setShowCreateModal(false);
      setForm(INITIAL_SHOP_FORM);
      loadDashboard();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not create shop'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (shop) => {
    try {
      await adminApi.updateShopStatus(shop.id, !shop.active);
      toast.success(`${shop.shopName} ${!shop.active ? 'activated' : 'deactivated'}`);
      loadDashboard();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Status update failed'));
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!resetTarget) return;
    try {
      await adminApi.resetOwnerPassword(resetTarget.id, newTempPassword);
      toast.success(`Password reset for ${resetTarget.ownerName}`);
      setResetTarget(null);
      setNewTempPassword('');
      loadDashboard();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Password reset failed'));
    }
  };

  return (
    <PortalLayout title="Super Admin Portal" navItems={ADMIN_NAV} loginPath="/admin/login">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900 sm:text-xl">Super Admin Overview</h2>
          <p className="text-xs text-slate-500 sm:text-sm">
            Manage registered shops, credentials, access, and business sales.
          </p>
        </div>
        <button onClick={() => setShowCreateModal(true)} className="btn-primary w-full sm:w-auto">
          <Plus className="h-4 w-4" /> Create Shop Owner Account
        </button>
      </div>

      {loading ? (
        <div className="card p-10 text-center text-sm text-slate-500">Loading Super Admin metrics...</div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-6">
            <StatCard title="Total Shops" value={dashboard?.totalShops ?? 0} icon={Store} accent="blue" />
            <StatCard title="Active Shops" value={dashboard?.activeShops ?? 0} icon={CheckCircle2} accent="emerald" />
            <StatCard title="Inactive Shops" value={dashboard?.inactiveShops ?? 0} icon={XCircle} accent="red" />
            <StatCard title="Total Quotes" value={dashboard?.totalQuotations ?? 0} icon={FileText} accent="indigo" />
            <StatCard title="Total Invoices" value={dashboard?.totalInvoices ?? 0} icon={Receipt} accent="blue" />
            <StatCard
              title="Accepted Sales"
              value={formatINR(dashboard?.overallBusinessSales)}
              icon={IndianRupee}
              accent="emerald"
            />
          </div>

          <div className="card mt-6 overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5 sm:px-5 sm:py-4">
              <h3 className="text-sm font-bold text-slate-900 sm:text-base">
                Registered Shops &amp; Shop-Wise Sales
              </h3>
              <span className="text-xs font-medium text-slate-500">
                {dashboard?.shops?.length || 0} shop(s)
              </span>
            </div>

            {!dashboard?.shops?.length ? (
              <div className="p-6">
                <EmptyState
                  icon={Store}
                  title="No shops registered yet"
                  description="Create your first Shop Owner account to provision credentials."
                  action={
                    <button onClick={() => setShowCreateModal(true)} className="btn-primary">
                      <Plus className="h-4 w-4" /> Register First Shop
                    </button>
                  }
                />
              </div>
            ) : (
              <>
                {/* Mobile Card List */}
                <div className="divide-y divide-slate-200 md:hidden">
                  {shopPager.paginatedItems.map((shop) => (
                    <div key={shop.id} className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-slate-900">{shop.shopName}</p>
                          <p className="text-xs text-slate-500">
                            {shop.ownerName} • {shop.mobile}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {shop.shopCode} • Prefix: {shop.quotationPrefix}
                          </p>
                          {shop.mustChangePassword && (
                            <span className="mt-1 inline-block rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">
                              Temp Password Pending
                            </span>
                          )}
                        </div>
                        <StatusBadge status={shop.active ? 'ACTIVE' : 'INACTIVE'} />
                      </div>

                      <div className="grid grid-cols-2 gap-2 rounded-lg bg-slate-50 p-2.5 text-center text-xs">
                        <div>
                          <p className="text-slate-500">Quotations</p>
                          <p className="font-bold text-slate-900">{shop.totalQuotations}</p>
                        </div>
                        <div>
                          <p className="text-slate-500">Accepted Sales</p>
                          <p className="font-bold text-emerald-700">{formatINR(shop.acceptedSales)}</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => {
                            setResetTarget(shop);
                            setNewTempPassword('');
                          }}
                          className="btn-secondary justify-center py-2 text-xs"
                        >
                          <KeyRound className="h-3.5 w-3.5" /> Reset Password
                        </button>
                        <button
                          onClick={() => handleToggleStatus(shop)}
                          className={`inline-flex items-center justify-center gap-1 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                            shop.active
                              ? 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                              : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          }`}
                        >
                          <Power className="h-3.5 w-3.5" />
                          {shop.active ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop Table */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Shop</th>
                        <th className="px-4 py-3">Owner / Login Mobile</th>
                        <th className="px-4 py-3">Address</th>
                        <th className="px-4 py-3 text-right">Quotations</th>
                        <th className="px-4 py-3 text-right">Accepted Sales</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {shopPager.paginatedItems.map((shop) => (
                        <tr key={shop.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3">
                            <div className="font-semibold text-slate-900">{shop.shopName}</div>
                            <div className="text-xs text-slate-500">
                              {shop.shopCode} • Prefix: {shop.quotationPrefix}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-medium text-slate-800">{shop.ownerName}</div>
                            <div className="text-xs text-slate-500">Mobile: {shop.mobile}</div>
                            {shop.mustChangePassword && (
                              <span className="mt-1 inline-block rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">
                                Temp Password Pending
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 max-w-xs text-xs text-slate-600">{shop.address}</td>
                          <td className="px-4 py-3 text-right font-semibold">{shop.totalQuotations}</td>
                          <td className="px-4 py-3 text-right font-semibold text-emerald-700">
                            {formatINR(shop.acceptedSales)}
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge status={shop.active ? 'ACTIVE' : 'INACTIVE'} />
                            <div className="mt-1 text-[11px] text-slate-400">
                              Created {formatDate(shop.createdAt)}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-2">
                              <button
                                onClick={() => {
                                  setResetTarget(shop);
                                  setNewTempPassword('');
                                }}
                                className="btn-secondary px-2.5 py-1.5 text-xs"
                                title="Reset Owner Password"
                              >
                                <KeyRound className="h-3.5 w-3.5" /> Reset
                              </button>
                              <button
                                onClick={() => handleToggleStatus(shop)}
                                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                                  shop.active
                                    ? 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                                    : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                }`}
                              >
                                <Power className="h-3.5 w-3.5" />
                                {shop.active ? 'Deactivate' : 'Activate'}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <Pagination
                  page={shopPager.page}
                  totalPages={shopPager.totalPages}
                  totalItems={shopPager.totalItems}
                  startIndex={shopPager.startIndex}
                  endIndex={shopPager.endIndex}
                  pageSize={shopPager.pageSize}
                  onPageChange={shopPager.setPage}
                  onPageSizeChange={shopPager.setPageSize}
                />
              </>
            )}
          </div>

          <div className="card mt-6 overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5 sm:px-5 sm:py-4">
              <h3 className="text-sm font-bold text-slate-900 sm:text-base">Recent Platform Audit Logs</h3>
              <span className="text-xs text-slate-500">{auditLogs.length} events</span>
            </div>

            {/* Mobile Audit List */}
            <div className="divide-y divide-slate-200 md:hidden">
              {logPager.paginatedItems.map((log) => (
                <div key={log.id} className="p-3.5 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-brand-800">{log.action}</span>
                    <span className="text-slate-500">{formatDate(log.createdAt)}</span>
                  </div>
                  <p className="text-slate-600">
                    Shop: {log.shopId ?? 'Platform'} • {log.actorRole} • {log.entityType} {log.entityId ? `#${log.entityId}` : ''}
                  </p>
                </div>
              ))}
            </div>

            {/* Desktop Audit Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">Date</th>
                    <th className="px-4 py-2.5">Shop ID</th>
                    <th className="px-4 py-2.5">Actor</th>
                    <th className="px-4 py-2.5">Action</th>
                    <th className="px-4 py-2.5">Entity</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {logPager.paginatedItems.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 text-slate-500">{formatDate(log.createdAt)}</td>
                      <td className="px-4 py-2.5">{log.shopId ?? 'Platform'}</td>
                      <td className="px-4 py-2.5 font-medium">{log.actorRole}</td>
                      <td className="px-4 py-2.5 font-semibold text-brand-800">{log.action}</td>
                      <td className="px-4 py-2.5 text-slate-600">
                        {log.entityType} {log.entityId ? `#${log.entityId}` : ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              page={logPager.page}
              totalPages={logPager.totalPages}
              totalItems={logPager.totalItems}
              startIndex={logPager.startIndex}
              endIndex={logPager.endIndex}
              pageSize={logPager.pageSize}
              onPageChange={logPager.setPage}
              onPageSizeChange={logPager.setPageSize}
            />
          </div>
        </>
      )}

      {/* Create Shop Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-4">
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Create Shop Owner Account</h3>
              <button onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateShop} className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Shop Name *</label>
                  <input
                    required
                    className="input-field"
                    placeholder="Nissi Aluminium Works"
                    value={form.shopName}
                    onChange={(e) => setForm({ ...form, shopName: e.target.value })}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Owner Name *</label>
                  <input
                    required
                    className="input-field"
                    placeholder="Full name"
                    value={form.ownerName}
                    onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Login Mobile Number *</label>
                  <input
                    required
                    className="input-field"
                    placeholder="10-digit mobile"
                    value={form.mobile}
                    onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Email Address</label>
                  <input
                    type="email"
                    className="input-field"
                    placeholder="shop@example.com"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Quotation Prefix</label>
                  <input
                    className="input-field"
                    value={form.quotationPrefix}
                    onChange={(e) => setForm({ ...form, quotationPrefix: e.target.value })}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Temporary Password *</label>
                  <input
                    required
                    type="text"
                    minLength={6}
                    className="input-field"
                    placeholder="Min 6 characters"
                    value={form.temporaryPassword}
                    onChange={(e) => setForm({ ...form, temporaryPassword: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Shop Address *</label>
                <textarea
                  required
                  rows={2}
                  className="input-field"
                  placeholder="Full shop address"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
              </div>
              <p className="text-xs text-slate-500">
                The shop owner will log in with their mobile number and will be forced to change this temporary password on first login.
              </p>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowCreateModal(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="btn-primary">
                  {submitting ? 'Creating...' : 'Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl sm:p-6">
            <h3 className="text-lg font-bold text-slate-900">Reset Shop Owner Password</h3>
            <p className="mt-1 text-xs text-slate-500">
              Resetting password for <strong>{resetTarget.ownerName}</strong> ({resetTarget.mobile}).
            </p>
            <form onSubmit={handleResetPassword} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">New Temporary Password *</label>
                <input
                  required
                  minLength={6}
                  className="input-field"
                  placeholder="Enter new temporary password"
                  value={newTempPassword}
                  onChange={(e) => setNewTempPassword(e.target.value)}
                />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setResetTarget(null)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Reset Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
