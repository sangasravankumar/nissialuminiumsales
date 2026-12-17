import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Save, Download, ShieldCheck, KeyRound, History, MessageCircle } from 'lucide-react';
import ShopShell from './ShopShell';
import Pagination from '../../components/common/Pagination';
import { usePagination } from '../../hooks/usePagination';
import { shopApi } from '../../api/services';
import { extractErrorMessage } from '../../api/axiosClient';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/format';

export default function SettingsPage() {
  const [form, setForm] = useState({
    shopName: '',
    tagline: '',
    email: '',
    address: '',
    quotationPrefix: 'NAW-QUO',
    invoicePrefix: 'NAW-INV',
    receiptPrefix: 'NAW-RCP',
    autoSendWhatsapp: false,
  });
  const [waStatus, setWaStatus] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
  const [actionFilter, setActionFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  const logPager = usePagination(auditLogs, 10);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [settings, logs, whatsapp] = await Promise.all([
        shopApi.getSettings(),
        shopApi.listAuditLogs(actionFilter),
        shopApi.getWhatsAppStatus(),
      ]);
      setForm({
        shopName: settings.shopName || '',
        tagline: settings.tagline || '',
        email: settings.email || '',
        address: settings.address || '',
        quotationPrefix: settings.quotationPrefix || 'NAW-QUO',
        invoicePrefix: settings.invoicePrefix || 'NAW-INV',
        receiptPrefix: settings.receiptPrefix || 'NAW-RCP',
        autoSendWhatsapp: Boolean(settings.autoSendWhatsapp),
      });
      setWaStatus(whatsapp);
      setAuditLogs(logs);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load settings'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [actionFilter]);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await shopApi.updateSettings(form);
      toast.success('Shop settings updated');
      loadAll();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to update settings'));
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadBackup = async () => {
    try {
      const blob = await shopApi.exportBackupBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `nissi-shop-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success('Shop backup snapshot downloaded');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to export backup'));
    }
  };

  return (
    <ShopShell>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900 sm:text-xl">Settings, Audit Logs &amp; Backup</h2>
          <p className="text-xs text-slate-500 sm:text-sm">
            Configure shop branding, numbering prefixes, password security, and data backups.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <Link to="/shop/change-password" className="btn-secondary justify-center text-xs sm:text-sm">
            <KeyRound className="h-4 w-4" /> Password
          </Link>
          <button onClick={handleDownloadBackup} className="btn-primary justify-center text-xs sm:text-sm">
            <Download className="h-4 w-4" /> JSON Backup
          </button>
        </div>
      </div>

      {loading ? (
        <div className="card p-10 text-center text-sm text-slate-500">Loading settings...</div>
      ) : (
        <div className="space-y-6">
          <form onSubmit={handleSaveSettings} className="card p-4 sm:p-6 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
              <ShieldCheck className="h-5 w-5 text-brand-700" />
              <h3 className="text-base font-bold text-slate-900">Shop Branding &amp; Document Prefixes</h3>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 sm:gap-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Shop Name *</label>
                <input
                  required
                  className="input-field"
                  value={form.shopName}
                  onChange={(e) => setForm({ ...form, shopName: e.target.value })}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Tagline *</label>
                <input
                  required
                  className="input-field"
                  value={form.tagline}
                  onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Email</label>
                <input
                  type="email"
                  className="input-field"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Quotation Prefix *</label>
                <input
                  required
                  className="input-field uppercase"
                  value={form.quotationPrefix}
                  onChange={(e) => setForm({ ...form, quotationPrefix: e.target.value })}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Invoice Prefix *</label>
                <input
                  required
                  className="input-field uppercase"
                  value={form.invoicePrefix}
                  onChange={(e) => setForm({ ...form, invoicePrefix: e.target.value })}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Receipt Prefix *</label>
                <input
                  required
                  className="input-field uppercase"
                  value={form.receiptPrefix}
                  onChange={(e) => setForm({ ...form, receiptPrefix: e.target.value })}
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Shop Address *</label>
              <textarea
                required
                rows={2}
                className="input-field"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 sm:p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-2.5">
                  <MessageCircle className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      Automated WhatsApp PDF Dispatch
                    </p>
                    <p className="text-xs text-slate-600">
                      Automatically upload and send the PDF via WhatsApp Business Cloud API whenever you create a Quotation, generate an Invoice, or record a Payment.
                    </p>
                    {waStatus && (
                      <p className={`mt-1 text-[11px] font-semibold ${
                        waStatus.cloudApiEnabled && waStatus.configured ? 'text-emerald-700' : 'text-amber-700'
                      }`}>
                        {waStatus.cloudApiEnabled && waStatus.configured
                          ? `Cloud API Connected (${waStatus.phoneNumberIdMasked})`
                          : 'Cloud API not configured yet on server — set WHATSAPP_CLOUD_ENABLED=true and permanent Meta token in cloud env'}
                      </p>
                    )}
                  </div>
                </div>

                <label className="inline-flex shrink-0 cursor-pointer items-center gap-2 self-start sm:self-center">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-slate-300 text-brand-700 focus:ring-brand-600"
                    checked={form.autoSendWhatsapp}
                    onChange={(e) => setForm({ ...form, autoSendWhatsapp: e.target.checked })}
                  />
                  <span className="text-xs font-semibold text-slate-800">
                    {form.autoSendWhatsapp ? 'Auto-Send Enabled' : 'Disabled'}
                  </span>
                </label>
              </div>
            </div>

            <div className="flex justify-end">
              <button type="submit" disabled={saving} className="btn-primary w-full sm:w-auto">
                <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Settings'}
              </button>
            </div>
          </form>

          {/* Audit Logs */}
          <div className="card overflow-hidden">
            <div className="flex flex-col gap-3 border-b border-slate-200 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-4">
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-brand-700" />
                <h3 className="text-sm font-bold text-slate-900">Shop Audit Trail</h3>
              </div>
              <input
                type="text"
                className="input-field w-full py-1.5 text-xs sm:w-56"
                placeholder="Filter by action (e.g. PAYMENT)"
                value={actionFilter}
                onChange={(e) => {
                  setActionFilter(e.target.value);
                  logPager.setPage(1);
                }}
              />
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
                    {log.entityType} {log.entityId ? `#${log.entityId}` : ''} • {log.actorRole}
                  </p>
                </div>
              ))}
            </div>

            {/* Desktop Audit Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">Timestamp</th>
                    <th className="px-4 py-2.5">Action</th>
                    <th className="px-4 py-2.5">Entity</th>
                    <th className="px-4 py-2.5">Actor</th>
                    <th className="px-4 py-2.5">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {logPager.paginatedItems.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 text-slate-500">{formatDate(log.createdAt)}</td>
                      <td className="px-4 py-2.5 font-semibold text-brand-800">{log.action}</td>
                      <td className="px-4 py-2.5 text-slate-700">
                        {log.entityType} {log.entityId ? `#${log.entityId}` : ''}
                      </td>
                      <td className="px-4 py-2.5 text-slate-600">{log.actorRole}</td>
                      <td className="px-4 py-2.5 max-w-xs truncate text-slate-500">{log.detailsJson || '-'}</td>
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
        </div>
      )}
    </ShopShell>
  );
}
