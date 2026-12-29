import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, CreditCard, Download, MessageCircle } from 'lucide-react';
import ShopShell from './ShopShell';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import Pagination from '../../components/common/Pagination';
import { useServerPagination } from '../../hooks/useServerPagination';
import { shopApi } from '../../api/services';
import { extractErrorMessage } from '../../api/axiosClient';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatINR } from '../../utils/format';
import { handleWhatsAppDispatchResult } from '../../utils/whatsappDispatch';

const TYPE_TABS = ['', 'ADVANCE', 'PARTIAL', 'FINAL'];

export default function PaymentsPage() {
  const [type, setType] = useState('');
  const [mode, setMode] = useState('');
  const [query, setQuery] = useState('');
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  const pager = useServerPagination(10);

  const loadPayments = async () => {
    setLoading(true);
    try {
      const params = {
        page: pager.apiPage,
        size: pager.pageSize,
      };
      if (type) params.type = type;
      if (mode) params.mode = mode;
      if (query.trim()) params.q = query.trim();
      const paged = await shopApi.listPaymentsPaged(params);
      setPayments(paged.items || []);
      pager.applyResponse(paged);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load payments'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(loadPayments, 250);
    return () => clearTimeout(timer);
  }, [type, mode, query, pager.apiPage, pager.pageSize]);

  const handleDownloadReceipt = async (payment) => {
    try {
      const blob = await shopApi.fetchPaymentReceiptPdfBlob(payment.id, true);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${payment.receiptNumber}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not download receipt'));
    }
  };

  const handleShareWhatsApp = async (payment) => {
    try {
      const res = await shopApi.sharePaymentWhatsApp(payment.id);
      handleWhatsAppDispatchResult(
        res,
        toast,
        res.finalSettlement ? 'Final settlement receipt' : 'Payment confirmation'
      );
      loadPayments();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not prepare WhatsApp message'));
    }
  };

  return (
    <ShopShell>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900 sm:text-xl">Payments History</h2>
          <p className="text-xs text-slate-500 sm:text-sm">
            Immutable transaction ledger for advance, partial, and final payments.
          </p>
        </div>
        <Link to="/shop/outstanding" className="btn-primary w-full sm:w-auto">
          Record Against Pending Invoice
        </Link>
      </div>

      <div className="mb-5 space-y-3">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
            {TYPE_TABS.map((t) => (
              <button
                key={t || 'ALL'}
                onClick={() => {
                  setType(t);
                  pager.setPage(1);
                }}
                className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                  type === t
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                }`}
              >
                {t || 'ALL TYPES'}
              </button>
            ))}
          </div>

          <select
            className="w-full rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 shadow-sm sm:w-auto"
            value={mode}
            onChange={(e) => {
              setMode(e.target.value);
              pager.setPage(1);
            }}
          >
            <option value="">All Modes</option>
            <option value="UPI">UPI</option>
            <option value="CASH">Cash</option>
            <option value="BANK_TRANSFER">Bank Transfer</option>
            <option value="OTHER">Other</option>
          </select>
        </div>

        <div className="relative">
          <Search className="absolute left-4 top-3 h-4 w-4 text-brand-600" />
          <input
            type="text"
            className="w-full rounded-full border border-slate-200 bg-white py-2.5 pl-11 pr-4 text-sm font-medium text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-brand-600 focus:outline-none focus:ring-4 focus:ring-brand-100"
            placeholder="Search payment #, invoice #, customer, mobile, or ref #..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              pager.setPage(1);
            }}
          />
        </div>
      </div>

      {loading ? (
        <div className="card p-10 text-center text-sm text-slate-500">Loading payments...</div>
      ) : !payments.length ? (
        <EmptyState
          icon={CreditCard}
          title="No payments recorded yet"
          description="Open an invoice or Outstanding Payments to record an advance, partial, or final payment."
          action={
            <Link to="/shop/outstanding" className="btn-primary">
              View Outstanding Payments
            </Link>
          }
        />
      ) : (
        <div className="card overflow-hidden">
          {/* Mobile Card View */}
          <div className="divide-y divide-slate-200 md:hidden">
            {payments.map((p) => (
              <div key={p.id} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-brand-800">{p.receiptNumber}</p>
                    <Link to={`/shop/invoices/${p.invoiceId}`} className="text-xs font-semibold text-brand-700 hover:underline">
                      {p.invoiceNumber} • {p.customerName}
                    </Link>
                    <p className="text-[11px] text-slate-500">
                      {formatDate(p.paymentDate)} • {p.paymentType} • {p.paymentMode.replace('_', ' ')}
                    </p>
                    {p.referenceNumber && (
                      <p className="text-[11px] text-slate-500">Ref: {p.referenceNumber}</p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-emerald-700">{formatINR(p.amount)}</p>
                    <div className="mt-1">
                      <StatusBadge status={p.invoicePaymentStatus} />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => handleDownloadReceipt(p)}
                    className="btn-secondary justify-center py-2 text-xs"
                  >
                    <Download className="h-3.5 w-3.5" /> Receipt PDF
                  </button>
                  <button
                    onClick={() => handleShareWhatsApp(p)}
                    className="inline-flex items-center justify-center gap-1 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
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
                  <th className="px-4 py-3">Receipt / Pay #</th>
                  <th className="px-4 py-3">Invoice / Customer</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Type &amp; Mode</th>
                  <th className="px-4 py-3">Ref #</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3">Invoice Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-brand-800">{p.receiptNumber}</div>
                      <div className="text-xs text-slate-500">{p.paymentNumber}</div>
                    </td>
                    <td className="px-4 py-3">
                      <Link to={`/shop/invoices/${p.invoiceId}`} className="font-semibold text-brand-700 hover:underline">
                        {p.invoiceNumber}
                      </Link>
                      <div className="text-xs text-slate-600">{p.customerName}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{formatDate(p.paymentDate)}</td>
                    <td className="px-4 py-3 text-xs">
                      <span className="font-semibold text-slate-800">{p.paymentType}</span>
                      <div className="text-slate-500">{p.paymentMode.replace('_', ' ')}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{p.referenceNumber || '-'}</td>
                    <td className="px-4 py-3 text-right font-bold text-emerald-700">{formatINR(p.amount)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={p.invoicePaymentStatus} />
                      <div className="mt-0.5 text-[11px] text-slate-500">
                        Bal: {formatINR(p.invoiceRemainingBalance)}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => handleDownloadReceipt(p)}
                          className="btn-secondary px-2.5 py-1 text-xs"
                          title="Download Receipt PDF"
                        >
                          <Download className="h-3.5 w-3.5" /> Receipt
                        </button>
                        <button
                          onClick={() => handleShareWhatsApp(p)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                          title="Send Payment Confirmation on WhatsApp"
                        >
                          <MessageCircle className="h-3.5 w-3.5" /> WA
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
    </ShopShell>
  );
}
