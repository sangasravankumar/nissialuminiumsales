import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, FileText } from 'lucide-react';
import ShopShell from './ShopShell';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import Pagination from '../../components/common/Pagination';
import { useServerPagination } from '../../hooks/useServerPagination';
import { shopApi } from '../../api/services';
import { extractErrorMessage } from '../../api/axiosClient';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatINR } from '../../utils/format';

const STATUS_TABS = ['', 'DRAFT', 'SENT', 'ACCEPTED', 'REJECTED', 'EXPIRED'];

export default function QuotationsPage() {
  const [status, setStatus] = useState('');
  const [query, setQuery] = useState('');
  const [quotations, setQuotations] = useState([]);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  const pager = useServerPagination(10);

  const loadQuotations = async () => {
    setLoading(true);
    try {
      const params = {
        page: pager.apiPage,
        size: pager.pageSize,
      };
      if (status) params.status = status;
      if (query.trim()) params.q = query.trim();
      const paged = await shopApi.listQuotationsPaged(params);
      setQuotations(paged.items || []);
      pager.applyResponse(paged);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load quotations'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(loadQuotations, 250);
    return () => clearTimeout(timer);
  }, [status, query, pager.apiPage, pager.pageSize]);

  return (
    <ShopShell>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900 sm:text-xl">Quotations</h2>
          <p className="text-xs text-slate-500 sm:text-sm">
            Create, preview PDFs, share on WhatsApp, and track customer responses.
          </p>
        </div>
        <Link to="/shop/quotations/new" className="btn-primary w-full sm:w-auto">
          <Plus className="h-4 w-4" /> New Quotation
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
              {s || 'ALL'}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="absolute left-4 top-3 h-4 w-4 text-brand-600" />
          <input
            type="text"
            className="w-full rounded-full border border-slate-200 bg-white py-2.5 pl-11 pr-4 text-sm font-medium text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-brand-600 focus:outline-none focus:ring-4 focus:ring-brand-100"
            placeholder="Search quotation #, customer, mobile, or site..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              pager.setPage(1);
            }}
          />
        </div>
      </div>

      {loading ? (
        <div className="card p-10 text-center text-sm text-slate-500">Loading quotations...</div>
      ) : !quotations.length ? (
        <EmptyState
          icon={FileText}
          title="No quotations found"
          description="Generate a new quotation for a customer to see it listed here."
          action={
            <Link to="/shop/quotations/new" className="btn-primary">
              <Plus className="h-4 w-4" /> Create Quotation
            </Link>
          }
        />
      ) : (
        <div className="card overflow-hidden">
          {/* Mobile Card List */}
          <div className="divide-y divide-slate-200 md:hidden">
            {quotations.map((q) => (
              <div key={q.id} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Link to={`/shop/quotations/${q.id}`} className="text-sm font-bold text-brand-700 hover:underline">
                      {q.quotationNumber}
                    </Link>
                    <p className="text-sm font-semibold text-slate-900">{q.customerName}</p>
                    <p className="text-xs text-slate-500">
                      {q.customerMobile} {q.siteName ? `• ${q.siteName}` : ''}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-slate-900">{formatINR(q.grandTotal)}</p>
                    <div className="mt-1">
                      <StatusBadge status={q.status} />
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>{formatDate(q.quotationDate)}</span>
                  <Link to={`/shop/quotations/${q.id}`} className="btn-secondary px-3 py-1.5 text-xs">
                    View / PDF
                  </Link>
                </div>

                {q.rejectionReason && (
                  <p className="rounded-lg bg-red-50 px-2.5 py-1.5 text-xs text-red-700">
                    Reason: {q.rejectionReason}
                  </p>
                )}
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Quotation #</th>
                  <th className="px-4 py-3">Customer / Site</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Grand Total</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Notes / Reason</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {quotations.map((q) => (
                  <tr key={q.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-semibold text-brand-700">
                      <Link to={`/shop/quotations/${q.id}`} className="hover:underline">
                        {q.quotationNumber}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{q.customerName}</div>
                      <div className="text-xs text-slate-500">
                        {q.customerMobile} {q.siteName ? `• ${q.siteName}` : ''}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{formatDate(q.quotationDate)}</td>
                    <td className="px-4 py-3 text-right font-semibold">{formatINR(q.grandTotal)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={q.status} />
                    </td>
                    <td className="px-4 py-3 max-w-xs text-xs text-slate-500">
                      {q.rejectionReason ? (
                        <span className="text-red-600">{q.rejectionReason}</span>
                      ) : q.whatsappSentAt ? (
                        <span className="text-emerald-700">Shared on {formatDate(q.whatsappSentAt)}</span>
                      ) : (
                        '-'
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link to={`/shop/quotations/${q.id}`} className="btn-secondary px-2.5 py-1.5 text-xs">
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
