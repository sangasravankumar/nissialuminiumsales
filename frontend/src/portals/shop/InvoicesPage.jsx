import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Receipt } from 'lucide-react';
import ShopShell from './ShopShell';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import Pagination from '../../components/common/Pagination';
import { useServerPagination } from '../../hooks/useServerPagination';
import { shopApi } from '../../api/services';
import { extractErrorMessage } from '../../api/axiosClient';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatINR } from '../../utils/format';

const STATUS_TABS = ['', 'UNPAID', 'PARTIALLY_PAID', 'FULLY_PAID'];

export default function InvoicesPage() {
  const [status, setStatus] = useState('');
  const [query, setQuery] = useState('');
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  const pager = useServerPagination(10);

  const loadInvoices = async () => {
    setLoading(true);
    try {
      const params = {
        page: pager.apiPage,
        size: pager.pageSize,
      };
      if (status) params.status = status;
      if (query.trim()) params.q = query.trim();
      const paged = await shopApi.listInvoicesPaged(params);
      setInvoices(paged.items || []);
      pager.applyResponse(paged);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load invoices'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(loadInvoices, 250);
    return () => clearTimeout(timer);
  }, [status, query, pager.apiPage, pager.pageSize]);

  return (
    <ShopShell>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900 sm:text-xl">Invoices</h2>
          <p className="text-xs text-slate-500 sm:text-sm">
            View generated invoices, download PDFs, and track remaining balances.
          </p>
        </div>
        <Link to="/shop/quotations" className="btn-secondary w-full sm:w-auto">
          From Accepted Quotation
        </Link>
      </div>

      <div className="mb-5 space-y-3">
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
          {STATUS_TABS.map((s) => (
            <button
              key={s || 'ALL'}
              onClick={() => {
                setStatus(s);
                pager.setPage(1);
              }}
              className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                status === s
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              {s ? s.replace('_', ' ') : 'ALL'}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="absolute left-4 top-3 h-4 w-4 text-brand-600" />
          <input
            type="text"
            className="w-full rounded-full border border-slate-200 bg-white py-2.5 pl-11 pr-4 text-sm font-medium text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-brand-600 focus:outline-none focus:ring-4 focus:ring-brand-100"
            placeholder="Search invoice #, quote #, customer, mobile, or site..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              pager.setPage(1);
            }}
          />
        </div>
      </div>

      {loading ? (
        <div className="card p-10 text-center text-sm text-slate-500">Loading invoices...</div>
      ) : !invoices.length ? (
        <EmptyState
          icon={Receipt}
          title="No invoices found"
          description="Accept a quotation and click 'Generate Invoice' to create an invoice."
          action={
            <Link to="/shop/quotations" className="btn-primary">
              Go to Quotations
            </Link>
          }
        />
      ) : (
        <div className="card overflow-hidden">
          {/* Mobile Card List */}
          <div className="divide-y divide-slate-200 md:hidden">
            {invoices.map((inv) => (
              <div key={inv.id} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Link to={`/shop/invoices/${inv.id}`} className="text-sm font-bold text-brand-700 hover:underline">
                      {inv.invoiceNumber}
                    </Link>
                    <p className="text-sm font-semibold text-slate-900">{inv.customerName}</p>
                    <p className="text-xs text-slate-500">
                      Ref: {inv.quotationNumber} • {formatDate(inv.invoiceDate)}
                    </p>
                  </div>
                  <StatusBadge status={inv.paymentStatus} />
                </div>

                <div className="grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-2.5 text-center text-xs">
                  <div>
                    <p className="text-slate-500">Total</p>
                    <p className="font-bold text-slate-900">{formatINR(inv.grandTotal)}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Received</p>
                    <p className="font-bold text-emerald-700">{formatINR(inv.amountReceived)}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Pending</p>
                    <p className="font-bold text-red-700">{formatINR(inv.remainingBalance)}</p>
                  </div>
                </div>

                <div className="flex justify-end">
                  <Link to={`/shop/invoices/${inv.id}`} className="btn-secondary w-full justify-center py-2 text-xs">
                    View / PDF / Payments
                  </Link>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Invoice #</th>
                  <th className="px-4 py-3">Ref Quotation</th>
                  <th className="px-4 py-3">Customer / Site</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3 text-right">Received</th>
                  <th className="px-4 py-3 text-right">Pending</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-semibold text-brand-700">
                      <Link to={`/shop/invoices/${inv.id}`} className="hover:underline">
                        {inv.invoiceNumber}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      <Link to={`/shop/quotations/${inv.quotationId}`} className="hover:underline">
                        {inv.quotationNumber}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{inv.customerName}</div>
                      <div className="text-xs text-slate-500">
                        {inv.customerMobile} {inv.siteName ? `• ${inv.siteName}` : ''}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{formatDate(inv.invoiceDate)}</td>
                    <td className="px-4 py-3 text-right font-semibold">{formatINR(inv.grandTotal)}</td>
                    <td className="px-4 py-3 text-right text-emerald-700">{formatINR(inv.amountReceived)}</td>
                    <td className="px-4 py-3 text-right font-semibold text-red-700">
                      {formatINR(inv.remainingBalance)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={inv.paymentStatus} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link to={`/shop/invoices/${inv.id}`} className="btn-secondary px-2.5 py-1.5 text-xs">
                        View / PDF
                      </Link>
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
    </ShopShell>
  );
}
