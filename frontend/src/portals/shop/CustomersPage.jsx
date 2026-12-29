import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, UserPlus, Users, Phone, MapPin, FileText, MessageCircle, X } from 'lucide-react';
import ShopShell from './ShopShell';
import EmptyState from '../../components/common/EmptyState';
import Pagination from '../../components/common/Pagination';
import SpeakButton from '../../components/common/SpeakButton';
import { useServerPagination } from '../../hooks/useServerPagination';
import { shopApi } from '../../api/services';
import { extractErrorMessage } from '../../api/axiosClient';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';

const EMPTY_FORM = {
  name: '',
  mobile: '',
  whatsappNumber: '',
  email: '',
  address: '',
  siteName: '',
  notes: '',
};

export default function CustomersPage() {
  const [query, setQuery] = useState('');
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const toast = useToast();
  const { t } = useLanguage();

  const pager = useServerPagination(10);

  const loadCustomers = async (searchText = query, targetPage = pager.apiPage, targetSize = pager.pageSize) => {
    setLoading(true);
    try {
      const paged = await shopApi.searchCustomersPaged({
        q: searchText.trim() || undefined,
        page: targetPage,
        size: targetSize,
      });
      setCustomers(paged.items || []);
      pager.applyResponse(paged);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to fetch customers'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadCustomers(query, pager.apiPage, pager.pageSize);
    }, 250);
    return () => clearTimeout(timer);
  }, [query, pager.apiPage, pager.pageSize]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (c) => {
    setEditingId(c.id);
    setForm({
      name: c.name || '',
      mobile: c.mobile || '',
      whatsappNumber: c.whatsappNumber || '',
      email: c.email || '',
      address: c.address || '',
      siteName: c.siteName || '',
      notes: c.notes || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await shopApi.updateCustomer(editingId, form);
        toast.success('Customer updated');
      } else {
        await shopApi.createCustomer(form);
        toast.success('Customer registered');
      }
      setModalOpen(false);
      loadCustomers(query);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to save customer'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ShopShell>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900 sm:text-xl">{t('customersTitle')}</h2>
          <p className="text-xs text-slate-500 sm:text-sm">
            {t('customersSub')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SpeakButton text={t('customersSub')} />
          <button onClick={openCreate} className="btn-primary flex-1 sm:flex-initial">
            <UserPlus className="h-4 w-4" /> {t('addCustomerBtn')}
          </button>
        </div>
      </div>

      {/* Search Bar (Zomato / Uber Pill Style) */}
      <div className="mb-4">
        <div className="relative">
          <Search className="absolute left-4 top-3 h-4 w-4 text-brand-600" />
          <input
            type="text"
            className="w-full rounded-full border border-slate-200 bg-white py-2.5 pl-11 pr-4 text-sm font-medium text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-brand-600 focus:outline-none focus:ring-4 focus:ring-brand-100"
            placeholder="Search by name, mobile, WhatsApp, or site..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              pager.setPage(1);
            }}
          />
        </div>
      </div>

      {loading ? (
        <div className="card p-10 text-center text-sm text-slate-500">Searching customers...</div>
      ) : !customers.length ? (
        <EmptyState
          icon={Users}
          title={query ? 'No matching customers found' : 'No customers registered yet'}
          description="Register the customer directly to start generating quotations."
          action={
            <button onClick={openCreate} className="btn-primary">
              <UserPlus className="h-4 w-4" /> Register Customer
            </button>
          }
        />
      ) : (
        <div className="card overflow-hidden">
          {/* Mobile Card View */}
          <div className="divide-y divide-slate-200 md:hidden">
            {customers.map((c) => (
              <div key={c.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Link
                      to={`/shop/customers/${c.id}`}
                      className="text-base font-bold text-brand-700 hover:underline"
                    >
                      {c.name}
                    </Link>
                    <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-700">
                      <Phone className="h-3.5 w-3.5 text-slate-400" /> {c.mobile}
                    </div>
                    <div className="text-xs text-emerald-700">WhatsApp: {c.whatsappNumber}</div>
                  </div>
                  <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-800">
                    {c.quotationCount} quotes
                  </span>
                </div>

                {(c.siteName || c.address) && (
                  <div className="rounded-lg bg-slate-50 p-2.5 text-xs text-slate-600">
                    {c.siteName && (
                      <div className="flex items-center gap-1 font-semibold text-slate-800">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" /> {c.siteName}
                      </div>
                    )}
                    {c.address && <div className="mt-0.5">{c.address}</div>}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <a
                    href={`tel:${c.mobile}`}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                  >
                    <Phone className="h-3.5 w-3.5" /> {t('callBtn')}
                  </a>
                  <a
                    href={`https://wa.me/${(c.whatsappNumber || c.mobile || '').replace(/\D/g, '').length === 10 ? '91' + (c.whatsappNumber || c.mobile || '').replace(/\D/g, '') : (c.whatsappNumber || c.mobile || '').replace(/\D/g, '')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                  >
                    <MessageCircle className="h-3.5 w-3.5" /> {t('waBtn')}
                  </a>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <Link
                    to={`/shop/customers/${c.id}`}
                    className="btn-secondary justify-center py-2 text-xs"
                  >
                    {t('historyBtn')}
                  </Link>
                  <Link
                    to={`/shop/quotations/new?customerId=${c.id}`}
                    className="btn-primary justify-center py-2 text-xs"
                  >
                    <FileText className="h-3.5 w-3.5" /> {t('quoteBtn')}
                  </Link>
                  <button
                    onClick={() => openEdit(c)}
                    className="btn-secondary justify-center py-2 text-xs"
                  >
                    {t('editBtn')}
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
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Contact Numbers</th>
                  <th className="px-4 py-3">Site / Address</th>
                  <th className="px-4 py-3 text-center">Quotations</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {customers.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <Link
                        to={`/shop/customers/${c.id}`}
                        className="font-semibold text-brand-700 hover:underline"
                      >
                        {c.name}
                      </Link>
                      {c.email && <div className="text-xs text-slate-500">{c.email}</div>}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                      <div className="flex items-center gap-1.5 font-medium">
                        <Phone className="h-3.5 w-3.5 text-slate-400" /> {c.mobile}
                      </div>
                      <div className="mt-0.5 text-emerald-700">WhatsApp: {c.whatsappNumber}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {c.siteName && (
                        <div className="flex items-center gap-1 font-medium text-slate-800">
                          <MapPin className="h-3.5 w-3.5 text-slate-400" /> {c.siteName}
                        </div>
                      )}
                      <div className="mt-0.5 max-w-xs truncate">{c.address || '-'}</div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-800">
                        {c.quotationCount}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-2">
                        <Link
                          to={`/shop/customers/${c.id}`}
                          className="btn-secondary px-2.5 py-1.5 text-xs"
                        >
                          History
                        </Link>
                        <Link
                          to={`/shop/quotations/new?customerId=${c.id}`}
                          className="btn-primary px-2.5 py-1.5 text-xs"
                        >
                          <FileText className="h-3.5 w-3.5" /> Quote
                        </Link>
                        <button
                          onClick={() => openEdit(c)}
                          className="btn-secondary px-2.5 py-1.5 text-xs"
                        >
                          Edit
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination
            page={pager.page}
            totalPages={pager.totalPages}
            totalItems={pager.totalItems}
            startIndex={pager.startIndex}
            endIndex={pager.endIndex}
            pageSize={pager.pageSize}
            onPageChange={pager.setPage}
            onPageSizeChange={pager.setPageSize}
          />
        </div>
      )}

      {/* Register / Edit Customer Bottom-Sheet / Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-[2px] sm:items-center sm:p-4">
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-2xl sm:p-6">
            <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-slate-200 sm:hidden" />
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                {editingId ? 'Edit Customer' : 'Register New Customer'}
              </h3>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Customer Name *</label>
                  <input
                    required
                    className="input-field"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Mobile Number *</label>
                  <input
                    required
                    className="input-field"
                    placeholder="10-digit mobile"
                    value={form.mobile}
                    onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    WhatsApp Number <span className="font-normal text-slate-400">(defaults to mobile)</span>
                  </label>
                  <input
                    className="input-field"
                    placeholder="10-digit WhatsApp"
                    value={form.whatsappNumber}
                    onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Email (Optional)</label>
                  <input
                    type="email"
                    className="input-field"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Project / Site Name</label>
                <input
                  className="input-field"
                  placeholder="e.g. Green Villa Apartments"
                  value={form.siteName}
                  onChange={(e) => setForm({ ...form, siteName: e.target.value })}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Address</label>
                <textarea
                  rows={2}
                  className="input-field"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Customer Notes</label>
                <textarea
                  rows={2}
                  className="input-field"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? 'Saving...' : editingId ? 'Update Customer' : 'Save Customer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </ShopShell>
  );
}
