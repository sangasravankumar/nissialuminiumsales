import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  FileText,
  CheckCircle2,
  XCircle,
  Clock,
  IndianRupee,
  Receipt,
  Plus,
} from 'lucide-react';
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

const RANGES = [
  { key: 'TODAY', label: 'Today' },
  { key: 'WEEK', label: 'This Week' },
  { key: 'MONTH', label: 'This Month' },
  { key: 'ALL', label: 'All Time' },
  { key: 'CUSTOM', label: 'Custom' },
];

export default function ShopDashboardPage() {
  const [range, setRange] = useState('MONTH');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  const loadDashboard = async (selectedRange = range) => {
    setLoading(true);
    try {
      const params = { range: selectedRange };
      if (selectedRange === 'CUSTOM') {
        if (fromDate) params.fromDate = fromDate;
        if (toDate) params.toDate = toDate;
      }
      const res = await shopApi.getDashboard(params);
      setData(res);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load dashboard'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (range !== 'CUSTOM') {
      loadDashboard(range);
    }
  }, [range]);

  const recentPager = usePagination(data?.recentQuotations || [], 5);
  const totalQuotes = data?.totalQuotations || 0;
  const pct = (n) => (totalQuotes > 0 ? Math.round((n / totalQuotes) * 100) : 0);

  return (
    <ShopShell>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900 sm:text-xl">Business Dashboard</h2>
          <p className="text-xs text-slate-500 sm:text-sm">Track customers, quotations, approvals, and sales.</p>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
          <Link to="/shop/customers" className="btn-secondary justify-center">
            <Users className="h-4 w-4" /> Customers
          </Link>
          <Link to="/shop/quotations/new" className="btn-primary justify-center">
            <Plus className="h-4 w-4" /> New Quote
          </Link>
        </div>
      </div>

      {/* Date Filters */}
      <div className="card mb-5 flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-4">
        <div className="flex flex-wrap gap-1.5 sm:gap-2">
          {RANGES.map((r) => (
            <button
              key={r.key}
              onClick={() => setRange(r.key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                range === r.key
                  ? 'bg-brand-700 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>

        {range === 'CUSTOM' && (
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              className="input-field w-full py-1.5 text-xs sm:w-auto"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
            <span className="hidden text-xs text-slate-400 sm:inline">to</span>
            <input
              type="date"
              className="input-field w-full py-1.5 text-xs sm:w-auto"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
            <button onClick={() => loadDashboard('CUSTOM')} className="btn-primary w-full py-1.5 text-xs sm:w-auto">
              Apply
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="card p-10 text-center text-sm text-slate-500">Loading metrics...</div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <StatCard title="Total Customers" value={data?.totalCustomers ?? 0} icon={Users} accent="blue" />
            <StatCard title="Total Quotations" value={data?.totalQuotations ?? 0} icon={FileText} accent="indigo" />
            <StatCard title="Accepted Quotes" value={data?.acceptedQuotations ?? 0} icon={CheckCircle2} accent="emerald" />
            <StatCard title="Rejected Quotes" value={data?.rejectedQuotations ?? 0} icon={XCircle} accent="red" />
            <StatCard title="Pending Quotes" value={data?.pendingQuotations ?? 0} icon={Clock} accent="amber" />
            <StatCard title="Total Invoices" value={data?.totalInvoices ?? 0} icon={Receipt} accent="blue" />
            <StatCard title="Fully Paid" value={data?.fullyPaidInvoices ?? 0} icon={CheckCircle2} accent="emerald" />
            <StatCard title="Total Sales" value={formatINR(data?.totalSales)} icon={IndianRupee} accent="emerald" />
            <StatCard title="Received" value={formatINR(data?.totalAmountReceived)} icon={IndianRupee} accent="emerald" />
            <StatCard title="Advance Paid" value={formatINR(data?.totalAdvancePayments)} icon={IndianRupee} accent="indigo" />
            <StatCard title="Pending Amount" value={formatINR(data?.totalPendingPayments)} icon={IndianRupee} accent="red" />
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="card p-5">
              <h3 className="text-sm font-bold text-slate-900">Quotation Status Breakdown</h3>
              <p className="mt-0.5 text-xs text-slate-500">Conversion across selected period</p>
              <div className="mt-5 space-y-4">
                {[
                  { label: 'Accepted', count: data?.acceptedQuotations || 0, color: 'bg-emerald-500' },
                  { label: 'Pending (Draft / Sent)', count: data?.pendingQuotations || 0, color: 'bg-blue-500' },
                  { label: 'Rejected', count: data?.rejectedQuotations || 0, color: 'bg-red-500' },
                ].map((row) => (
                  <div key={row.label}>
                    <div className="mb-1 flex justify-between text-xs font-medium text-slate-700">
                      <span>{row.label}</span>
                      <span>
                        {row.count} ({pct(row.count)}%)
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${row.color}`}
                        style={{ width: `${pct(row.count)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="card overflow-hidden lg:col-span-2">
              <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5 sm:px-5 sm:py-4">
                <h3 className="text-sm font-bold text-slate-900">Recent Quotations</h3>
                <Link to="/shop/quotations" className="text-xs font-semibold text-brand-700 hover:underline">
                  View all
                </Link>
              </div>

              {!data?.recentQuotations?.length ? (
                <div className="p-6">
                  <EmptyState
                    icon={FileText}
                    title="No quotations in this date range"
                    description="Register a customer and create your first quotation."
                    action={
                      <Link to="/shop/quotations/new" className="btn-primary">
                        <Plus className="h-4 w-4" /> Create Quotation
                      </Link>
                    }
                  />
                </div>
              ) : (
                <>
                  {/* Mobile Card List */}
                  <div className="divide-y divide-slate-200 md:hidden">
                    {recentPager.paginatedItems.map((q) => (
                      <Link
                        key={q.id}
                        to={`/shop/quotations/${q.id}`}
                        className="block p-4 hover:bg-slate-50"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-bold text-brand-700">{q.quotationNumber}</p>
                            <p className="text-xs font-medium text-slate-900">{q.customerName}</p>
                            <p className="text-[11px] text-slate-500">
                              {q.customerMobile} • {formatDate(q.quotationDate)}
                            </p>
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

                  {/* Desktop Table */}
                  <div className="hidden overflow-x-auto md:block">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                        <tr>
                          <th className="px-4 py-3">Quotation #</th>
                          <th className="px-4 py-3">Customer</th>
                          <th className="px-4 py-3">Date</th>
                          <th className="px-4 py-3 text-right">Amount</th>
                          <th className="px-4 py-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {recentPager.paginatedItems.map((q) => (
                          <tr key={q.id} className="hover:bg-slate-50">
                            <td className="px-4 py-3 font-semibold text-brand-700">
                              <Link to={`/shop/quotations/${q.id}`} className="hover:underline">
                                {q.quotationNumber}
                              </Link>
                            </td>
                            <td className="px-4 py-3">
                              <div className="font-medium text-slate-900">{q.customerName}</div>
                              <div className="text-xs text-slate-500">{q.customerMobile}</div>
                            </td>
                            <td className="px-4 py-3 text-xs text-slate-600">{formatDate(q.quotationDate)}</td>
                            <td className="px-4 py-3 text-right font-semibold">{formatINR(q.grandTotal)}</td>
                            <td className="px-4 py-3">
                              <StatusBadge status={q.status} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <Pagination
                    page={recentPager.page}
                    totalPages={recentPager.totalPages}
                    totalItems={recentPager.totalItems}
                    startIndex={recentPager.startIndex}
                    endIndex={recentPager.endIndex}
                    pageSize={recentPager.pageSize}
                    onPageChange={recentPager.setPage}
                    onPageSizeChange={recentPager.setPageSize}
                    pageSizeOptions={[5, 10, 20]}
                  />
                </>
              )}
            </div>
          </div>
        </>
      )}
    </ShopShell>
  );
}
