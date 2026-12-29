import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, FileText, IndianRupee, Plus, Receipt, Star } from 'lucide-react';
import ShopShell from './ShopShell';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import Pagination from '../../components/common/Pagination';
import { usePagination } from '../../hooks/usePagination';
import { shopApi } from '../../api/services';
import { extractErrorMessage } from '../../api/axiosClient';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatINR } from '../../utils/format';

export default function CustomerHistoryPage() {
  const { id } = useParams();
  const [history, setHistory] = useState(null);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const res = await shopApi.getCustomerHistory(id);
        setHistory(res);
      } catch (err) {
        toast.error(extractErrorMessage(err, 'Failed to load customer history'));
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const payPager = usePagination(history?.payments || [], 5);
  const invPager = usePagination(history?.invoices || [], 5);
  const quoPager = usePagination(history?.quotations || [], 5);
  const fbPager = usePagination(history?.feedbacks || [], 5);

  const c = history?.customer;

  return (
    <ShopShell>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link to="/shop/customers" className="btn-secondary px-3 py-2">
            <ArrowLeft className="h-4 w-4" /> Back
          </Link>
          <div>
            <h2 className="text-lg font-bold text-slate-900 sm:text-xl">{c?.name || 'Customer History'}</h2>
            <p className="text-xs text-slate-500">Complete quotation &amp; project history</p>
          </div>
        </div>
        {c && (
          <Link to={`/shop/quotations/new?customerId=${c.id}`} className="btn-primary w-full sm:w-auto">
            <Plus className="h-4 w-4" /> Create Quotation
          </Link>
        )}
      </div>

      {loading ? (
        <div className="card p-10 text-center text-sm text-slate-500">Loading customer history...</div>
      ) : history ? (
        <>
          <div className="card mb-5 grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4 sm:p-5">
            <div>
              <p className="text-xs font-semibold uppercase text-slate-400">Mobile</p>
              <p className="mt-1 text-sm font-semibold text-slate-900">{c.mobile}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-slate-400">WhatsApp</p>
              <p className="mt-1 text-sm font-semibold text-emerald-700">{c.whatsappNumber}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-slate-400">Site / Project</p>
              <p className="mt-1 text-sm font-medium text-slate-800">{c.siteName || '-'}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-slate-400">Address</p>
              <p className="mt-1 text-sm text-slate-700">{c.address || '-'}</p>
            </div>
            {c.notes && (
              <div className="sm:col-span-2 lg:col-span-4 border-t border-slate-100 pt-3 text-xs text-slate-600">
                <strong>Notes:</strong> {c.notes}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-6">
            <StatCard title="Quotations" value={history.totalQuotations} icon={FileText} accent="blue" />
            <StatCard title="Invoices" value={history.totalInvoices ?? 0} icon={Receipt} accent="indigo" />
            <StatCard title="Invoiced Total" value={formatINR(history.totalInvoicedAmount)} icon={IndianRupee} accent="blue" />
            <StatCard title="Advance Paid" value={formatINR(history.totalAdvancePayments)} icon={IndianRupee} accent="indigo" />
            <StatCard title="Total Received" value={formatINR(history.totalAmountReceived)} icon={IndianRupee} accent="emerald" />
            <StatCard title="Pending" value={formatINR(history.totalPendingAmount)} icon={IndianRupee} accent="red" />
          </div>

          {/* Payment History */}
          <div className="card mt-6 overflow-hidden">
            <div className="border-b border-slate-200 px-4 py-3.5 sm:px-5">
              <h3 className="text-sm font-bold text-slate-900">Payment History</h3>
            </div>
            {!history.payments?.length ? (
              <div className="p-6 text-center text-xs text-slate-500">No payments recorded for this customer yet.</div>
            ) : (
              <>
                <div className="divide-y divide-slate-200 md:hidden">
                  {payPager.paginatedItems.map((p) => (
                    <div key={p.id} className="p-4 flex items-center justify-between gap-2 text-xs">
                      <div>
                        <p className="font-bold text-brand-800">{p.receiptNumber}</p>
                        <Link to={`/shop/invoices/${p.invoiceId}`} className="font-medium text-brand-700 hover:underline">
                          {p.invoiceNumber}
                        </Link>
                        <p className="text-slate-500">
                          {formatDate(p.paymentDate)} • {p.paymentType} • {p.paymentMode.replace('_', ' ')}
                        </p>
                      </div>
                      <p className="text-sm font-bold text-emerald-700">{formatINR(p.amount)}</p>
                    </div>
                  ))}
                </div>

                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Receipt #</th>
                        <th className="px-4 py-3">Invoice #</th>
                        <th className="px-4 py-3">Date</th>
                        <th className="px-4 py-3">Type &amp; Mode</th>
                        <th className="px-4 py-3">Ref #</th>
                        <th className="px-4 py-3 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {payPager.paginatedItems.map((p) => (
                        <tr key={p.id} className="hover:bg-slate-50">
                          <td className="px-4 py-3 font-semibold text-brand-800">{p.receiptNumber}</td>
                          <td className="px-4 py-3 font-medium text-brand-700">
                            <Link to={`/shop/invoices/${p.invoiceId}`} className="hover:underline">
                              {p.invoiceNumber}
                            </Link>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-600">{formatDate(p.paymentDate)}</td>
                          <td className="px-4 py-3 text-xs">
                            {p.paymentType} • {p.paymentMode.replace('_', ' ')}
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-500">{p.referenceNumber || '-'}</td>
                          <td className="px-4 py-3 text-right font-bold text-emerald-700">{formatINR(p.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <Pagination
                  page={payPager.page}
                  totalPages={payPager.totalPages}
                  totalItems={payPager.totalItems}
                  startIndex={payPager.startIndex}
                  endIndex={payPager.endIndex}
                  pageSize={payPager.pageSize}
                  onPageChange={payPager.setPage}
                  onPageSizeChange={payPager.setPageSize}
                  pageSizeOptions={[5, 10, 25]}
                />
              </>
            )}
          </div>

          {/* Generated Invoices */}
          <div className="card mt-6 overflow-hidden">
            <div className="border-b border-slate-200 px-4 py-3.5 sm:px-5">
              <h3 className="text-sm font-bold text-slate-900">Generated Invoices</h3>
            </div>
            {!history.invoices?.length ? (
              <div className="p-6 text-center text-xs text-slate-500">No invoices generated for this customer yet.</div>
            ) : (
              <>
                <div className="divide-y divide-slate-200 md:hidden">
                  {invPager.paginatedItems.map((inv) => (
                    <Link key={inv.id} to={`/shop/invoices/${inv.id}`} className="block p-4 hover:bg-slate-50">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-brand-700">{inv.invoiceNumber}</p>
                          <p className="text-xs text-slate-500">
                            Ref: {inv.quotationNumber} • {formatDate(inv.invoiceDate)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-bold text-slate-900">{formatINR(inv.grandTotal)}</p>
                          <p className="text-xs text-red-700">Bal: {formatINR(inv.remainingBalance)}</p>
                          <div className="mt-1">
                            <StatusBadge status={inv.paymentStatus} />
                          </div>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>

                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Invoice #</th>
                        <th className="px-4 py-3">Ref Quotation</th>
                        <th className="px-4 py-3">Date</th>
                        <th className="px-4 py-3 text-right">Total</th>
                        <th className="px-4 py-3 text-right">Pending</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">View</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {invPager.paginatedItems.map((inv) => (
                        <tr key={inv.id} className="hover:bg-slate-50">
                          <td className="px-4 py-3 font-semibold text-brand-700">{inv.invoiceNumber}</td>
                          <td className="px-4 py-3 text-xs text-slate-600">{inv.quotationNumber}</td>
                          <td className="px-4 py-3 text-xs text-slate-600">{formatDate(inv.invoiceDate)}</td>
                          <td className="px-4 py-3 text-right font-semibold">{formatINR(inv.grandTotal)}</td>
                          <td className="px-4 py-3 text-right font-semibold text-red-700">
                            {formatINR(inv.remainingBalance)}
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge status={inv.paymentStatus} />
                          </td>
                          <td className="px-4 py-3 text-right">
                            <Link to={`/shop/invoices/${inv.id}`} className="btn-secondary px-2.5 py-1 text-xs">
                              Open
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <Pagination
                  page={invPager.page}
                  totalPages={invPager.totalPages}
                  totalItems={invPager.totalItems}
                  startIndex={invPager.startIndex}
                  endIndex={invPager.endIndex}
                  pageSize={invPager.pageSize}
                  onPageChange={invPager.setPage}
                  onPageSizeChange={invPager.setPageSize}
                  pageSizeOptions={[5, 10, 25]}
                />
              </>
            )}
          </div>

          {/* Quotation History */}
          <div className="card mt-6 overflow-hidden">
            <div className="border-b border-slate-200 px-4 py-3.5 sm:px-5">
              <h3 className="text-sm font-bold text-slate-900">Quotation History</h3>
            </div>
            {!history.quotations.length ? (
              <div className="p-6">
                <EmptyState
                  icon={FileText}
                  title="No quotations yet"
                  description="Create a quotation for this customer."
                />
              </div>
            ) : (
              <>
                <div className="divide-y divide-slate-200 md:hidden">
                  {quoPager.paginatedItems.map((q) => (
                    <Link key={q.id} to={`/shop/quotations/${q.id}`} className="block p-4 hover:bg-slate-50">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-brand-700">{q.quotationNumber}</p>
                          <p className="text-xs text-slate-500">{formatDate(q.quotationDate)}</p>
                          {q.rejectionReason && (
                            <p className="mt-1 text-xs text-red-600">Reason: {q.rejectionReason}</p>
                          )}
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-bold text-slate-900">{formatINR(q.grandTotal)}</p>
                          <div className="mt-1">
                            <StatusBadge status={q.status} />
                          </div>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>

                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Quotation #</th>
                        <th className="px-4 py-3">Date</th>
                        <th className="px-4 py-3 text-right">Amount</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Rejection Reason</th>
                        <th className="px-4 py-3 text-right">View</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {quoPager.paginatedItems.map((q) => (
                        <tr key={q.id} className="hover:bg-slate-50">
                          <td className="px-4 py-3 font-semibold text-brand-700">{q.quotationNumber}</td>
                          <td className="px-4 py-3 text-xs text-slate-600">{formatDate(q.quotationDate)}</td>
                          <td className="px-4 py-3 text-right font-semibold">{formatINR(q.grandTotal)}</td>
                          <td className="px-4 py-3">
                            <StatusBadge status={q.status} />
                          </td>
                          <td className="px-4 py-3 text-xs text-red-600">{q.rejectionReason || '-'}</td>
                          <td className="px-4 py-3 text-right">
                            <Link to={`/shop/quotations/${q.id}`} className="btn-secondary px-2.5 py-1 text-xs">
                              Open
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <Pagination
                  page={quoPager.page}
                  totalPages={quoPager.totalPages}
                  totalItems={quoPager.totalItems}
                  startIndex={quoPager.startIndex}
                  endIndex={quoPager.endIndex}
                  pageSize={quoPager.pageSize}
                  onPageChange={quoPager.setPage}
                  onPageSizeChange={quoPager.setPageSize}
                  pageSizeOptions={[5, 10, 25]}
                />
              </>
            )}
          </div>

          {/* Customer Ratings & Feedback */}
          <div className="card mt-6 overflow-hidden">
            <div className="border-b border-slate-200 px-4 py-3.5 sm:px-5">
              <h3 className="text-sm font-bold text-slate-900">Customer Ratings &amp; Feedback</h3>
            </div>
            {!history.feedbacks?.length ? (
              <div className="p-6 text-center text-xs text-slate-500">
                No feedback submitted by this customer yet.
              </div>
            ) : (
              <>
                <div className="divide-y divide-slate-200">
                  {fbPager.paginatedItems.map((f) => (
                    <div key={f.id} className="p-4 text-sm">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-brand-800">{f.invoiceNumber}</span>
                        <span className="inline-flex items-center gap-1 font-bold text-amber-600">
                          <Star className="h-4 w-4 fill-amber-400" /> {f.overallRating}/5
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        Service: {f.serviceQuality}/5 • Work: {f.workQuality}/5 • Timeliness: {f.timeliness}/5 •{' '}
                        {formatDate(f.submittedAt)}
                      </p>
                      {f.comments && <p className="mt-2 text-xs text-slate-700">“{f.comments}”</p>}
                    </div>
                  ))}
                </div>
                <Pagination
                  page={fbPager.page}
                  totalPages={fbPager.totalPages}
                  totalItems={fbPager.totalItems}
                  startIndex={fbPager.startIndex}
                  endIndex={fbPager.endIndex}
                  pageSize={fbPager.pageSize}
                  onPageChange={fbPager.setPage}
                  onPageSizeChange={fbPager.setPageSize}
                  pageSizeOptions={[5, 10, 25]}
                />
              </>
            )}
          </div>
        </>
      ) : null}
    </ShopShell>
  );
}
