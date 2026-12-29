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
  UserPlus,
  AlertCircle,
  CreditCard,
} from 'lucide-react';
import ShopShell from './ShopShell';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import Pagination from '../../components/common/Pagination';
import SpeakButton from '../../components/common/SpeakButton';
import { usePagination } from '../../hooks/usePagination';
import { shopApi } from '../../api/services';
import { extractErrorMessage } from '../../api/axiosClient';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import { formatDate, formatINR } from '../../utils/format';

const RANGES = [
  { key: 'TODAY', tKey: 'today' },
  { key: 'WEEK', tKey: 'thisWeek' },
  { key: 'MONTH', tKey: 'thisMonth' },
  { key: 'ALL', tKey: 'allTime' },
  { key: 'CUSTOM', tKey: 'custom' },
];

export default function ShopDashboardPage() {
  const [range, setRange] = useState('MONTH');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const toast = useToast();
  const { t } = useLanguage();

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

  const summarySpeech = data
    ? `${t('totalCustomers')} ${data.totalCustomers}. ${t('totalSales')} ${Math.round(Number(data.totalSales || 0))} rupees. ${t('receivedMoney')} ${Math.round(Number(data.totalAmountReceived || 0))} rupees. ${t('pendingMoney')} ${Math.round(Number(data.totalPendingPayments || 0))} rupees.`
    : t('dashSub');

  return (
    <ShopShell>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900 sm:text-xl">{t('dashTitle')}</h2>
          <p className="text-xs text-slate-500 sm:text-sm">{t('dashSub')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SpeakButton text={summarySpeech} />
          <Link to="/shop/customers" className="btn-secondary">
            <Users className="h-4 w-4" /> {t('navCustomers')}
          </Link>
          <Link to="/shop/quotations/new" className="btn-primary">
            <Plus className="h-4 w-4" /> {t('actionNewQuote')}
          </Link>
        </div>
      </div>

      {/* Big Color-Coded Quick Action Tiles for Fast Easy Operation */}
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Link
          to="/shop/customers"
          className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 shadow-sm transition active:scale-[0.98] hover:bg-emerald-100"
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
            <UserPlus className="h-6 w-6" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-emerald-950">{t('actionAddCustomer')}</p>
            <p className="truncate text-[11px] font-medium text-emerald-700">{t('actionAddCustomerSub')}</p>
          </div>
        </Link>

        <Link
          to="/shop/quotations/new"
          className="flex items-center gap-3 rounded-2xl border border-blue-200 bg-blue-50 p-3.5 shadow-sm transition active:scale-[0.98] hover:bg-blue-100"
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-700 text-white">
            <FileText className="h-6 w-6" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-brand-950">{t('actionNewQuote')}</p>
            <p className="truncate text-[11px] font-medium text-brand-700">{t('actionNewQuoteSub')}</p>
          </div>
        </Link>

        <Link
          to="/shop/outstanding"
          className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 shadow-sm transition active:scale-[0.98] hover:bg-amber-100"
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-600 text-white">
            <AlertCircle className="h-6 w-6" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-amber-950">{t('actionPendingMoney')}</p>
            <p className="truncate text-[11px] font-medium text-amber-800">{t('actionPendingMoneySub')}</p>
          </div>
        </Link>

        <Link
          to="/shop/payments"
          className="flex items-center gap-3 rounded-2xl border border-indigo-200 bg-indigo-50 p-3.5 shadow-sm transition active:scale-[0.98] hover:bg-indigo-100"
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
            <CreditCard className="h-6 w-6" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-indigo-950">{t('actionRecordPay')}</p>
            <p className="truncate text-[11px] font-medium text-indigo-700">{t('actionRecordPaySub')}</p>
          </div>
        </Link>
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
              {t(r.tKey)}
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
            <StatCard title={t('totalCustomers')} value={data?.totalCustomers ?? 0} icon={Users} accent="blue" />
            <StatCard title={t('totalQuotes')} value={data?.totalQuotations ?? 0} icon={FileText} accent="indigo" />
            <StatCard title={t('acceptedQuotes')} value={data?.acceptedQuotations ?? 0} icon={CheckCircle2} accent="emerald" />
            <StatCard title={t('rejectedQuotes')} value={data?.rejectedQuotations ?? 0} icon={XCircle} accent="red" />
            <StatCard title={t('pendingQuotes')} value={data?.pendingQuotations ?? 0} icon={Clock} accent="amber" />
            <StatCard title={t('totalInvoices')} value={data?.totalInvoices ?? 0} icon={Receipt} accent="blue" />
            <StatCard title={t('fullyPaid')} value={data?.fullyPaidInvoices ?? 0} icon={CheckCircle2} accent="emerald" />
            <StatCard title={t('totalSales')} value={formatINR(data?.totalSales)} icon={IndianRupee} accent="emerald" />
            <StatCard title={t('receivedMoney')} value={formatINR(data?.totalAmountReceived)} icon={IndianRupee} accent="emerald" />
            <StatCard title={t('advancePaid')} value={formatINR(data?.totalAdvancePayments)} icon={IndianRupee} accent="indigo" />
            <StatCard title={t('pendingMoney')} value={formatINR(data?.totalPendingPayments)} icon={IndianRupee} accent="red" />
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
                <h3 className="text-sm font-bold text-slate-900">{t('recentQuotes')}</h3>
                <Link to="/shop/quotations" className="text-xs font-semibold text-brand-700 hover:underline">
                  {t('viewAll')}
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
