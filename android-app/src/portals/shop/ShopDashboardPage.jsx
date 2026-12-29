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
  ChevronRight,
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
      {/* Rapido / Uber / Paytm Style Hero Summary Banner */}
      <div className="mb-5 overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-brand-900 to-brand-700 p-5 text-white shadow-xl">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-blue-200">{t('dashTitle')}</p>
            <p className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">
              {loading ? '...' : formatINR(data?.totalSales)}
            </p>
            <p className="mt-0.5 text-xs text-blue-100">{t('totalSales')}</p>
          </div>

          <SpeakButton
            text={summarySpeech}
            className="!border-white/25 !bg-white/15 !text-white hover:!bg-white/25"
          />
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:gap-3">
          <div className="rounded-2xl bg-white/10 p-3 backdrop-blur-sm">
            <p className="text-[11px] font-semibold text-emerald-200">{t('receivedMoney')}</p>
            <p className="mt-0.5 text-base font-extrabold text-white sm:text-lg">
              {loading ? '...' : formatINR(data?.totalAmountReceived)}
            </p>
          </div>
          <Link
            to="/shop/outstanding"
            className="rounded-2xl bg-amber-400/20 p-3 ring-1 ring-amber-300/40 backdrop-blur-sm transition hover:bg-amber-400/30"
          >
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold text-amber-200">{t('pendingMoney')}</p>
              <ChevronRight className="h-3.5 w-3.5 text-amber-200" />
            </div>
            <p className="mt-0.5 text-base font-extrabold text-white sm:text-lg">
              {loading ? '...' : formatINR(data?.totalPendingPayments)}
            </p>
          </Link>
        </div>
      </div>

      {/* Uber / Rapido Style 2x2 Quick Action Cards */}
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Link
          to="/shop/customers"
          className="card group flex items-center justify-between gap-2 p-3.5 transition active:scale-[0.98] hover:border-emerald-300 hover:shadow-md"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
              <UserPlus className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-extrabold text-slate-900">{t('actionAddCustomer')}</p>
              <p className="truncate text-[11px] text-slate-500">{t('actionAddCustomerSub')}</p>
            </div>
          </div>
          <ChevronRight className="hidden h-4 w-4 shrink-0 text-slate-400 sm:block" />
        </Link>

        <Link
          to="/shop/quotations/new"
          className="card group flex items-center justify-between gap-2 p-3.5 transition active:scale-[0.98] hover:border-brand-300 hover:shadow-md"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-100 text-brand-700">
              <FileText className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-extrabold text-slate-900">{t('actionNewQuote')}</p>
              <p className="truncate text-[11px] text-slate-500">{t('actionNewQuoteSub')}</p>
            </div>
          </div>
          <ChevronRight className="hidden h-4 w-4 shrink-0 text-slate-400 sm:block" />
        </Link>

        <Link
          to="/shop/outstanding"
          className="card group flex items-center justify-between gap-2 p-3.5 transition active:scale-[0.98] hover:border-amber-300 hover:shadow-md"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
              <AlertCircle className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-extrabold text-slate-900">{t('actionPendingMoney')}</p>
              <p className="truncate text-[11px] text-slate-500">{t('actionPendingMoneySub')}</p>
            </div>
          </div>
          <ChevronRight className="hidden h-4 w-4 shrink-0 text-slate-400 sm:block" />
        </Link>

        <Link
          to="/shop/payments"
          className="card group flex items-center justify-between gap-2 p-3.5 transition active:scale-[0.98] hover:border-indigo-300 hover:shadow-md"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700">
              <CreditCard className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-extrabold text-slate-900">{t('actionRecordPay')}</p>
              <p className="truncate text-[11px] text-slate-500">{t('actionRecordPaySub')}</p>
            </div>
          </div>
          <ChevronRight className="hidden h-4 w-4 shrink-0 text-slate-400 sm:block" />
        </Link>
      </div>

      {/* Zomato-style Horizontal Scroll Pill Filters */}
      <div className="mb-5 space-y-3">
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
          {RANGES.map((r) => (
            <button
              key={r.key}
              onClick={() => setRange(r.key)}
              className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                range === r.key
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              {t(r.tKey)}
            </button>
          ))}
        </div>

        {range === 'CUSTOM' && (
          <div className="card flex flex-wrap items-center gap-2 p-3">
            <input
              type="date"
              className="input-field w-full py-2 text-xs sm:w-auto"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
            <span className="hidden text-xs text-slate-400 sm:inline">to</span>
            <input
              type="date"
              className="input-field w-full py-2 text-xs sm:w-auto"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
            <button onClick={() => loadDashboard('CUSTOM')} className="btn-primary w-full py-2 text-xs sm:w-auto">
              Apply
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="card p-10 text-center text-sm font-medium text-slate-500">Loading metrics...</div>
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
            <StatCard title={t('advancePaid')} value={formatINR(data?.totalAdvancePayments)} icon={IndianRupee} accent="indigo" />
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="card p-5">
              <h3 className="text-sm font-extrabold text-slate-900">{t('navQuotations')}</h3>
              <p className="mt-0.5 text-xs text-slate-500">Conversion breakdown</p>
              <div className="mt-5 space-y-4">
                {[
                  { label: t('acceptedQuotes'), count: data?.acceptedQuotations || 0, color: 'bg-emerald-500' },
                  { label: t('pendingQuotes'), count: data?.pendingQuotations || 0, color: 'bg-blue-500' },
                  { label: t('rejectedQuotes'), count: data?.rejectedQuotations || 0, color: 'bg-rose-500' },
                ].map((row) => (
                  <div key={row.label}>
                    <div className="mb-1 flex justify-between text-xs font-bold text-slate-700">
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
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5 sm:px-5 sm:py-4">
                <h3 className="text-sm font-extrabold text-slate-900">{t('recentQuotes')}</h3>
                <Link to="/shop/quotations" className="rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700 hover:bg-brand-100">
                  {t('viewAll')}
                </Link>
              </div>

              {!data?.recentQuotations?.length ? (
                <div className="p-6">
                  <EmptyState
                    icon={FileText}
                    title="No estimates yet"
                    description="Tap 'New Estimate' to create your first quotation."
                    action={
                      <Link to="/shop/quotations/new" className="btn-primary">
                        <Plus className="h-4 w-4" /> {t('actionNewQuote')}
                      </Link>
                    }
                  />
                </div>
              ) : (
                <>
                  {/* Zomato-Order Style Mobile Cards */}
                  <div className="divide-y divide-slate-100 md:hidden">
                    {recentPager.paginatedItems.map((q) => (
                      <Link
                        key={q.id}
                        to={`/shop/quotations/${q.id}`}
                        className="block p-4 transition active:bg-slate-50"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-sm font-extrabold text-slate-900 truncate">{q.customerName}</p>
                            <p className="mt-0.5 text-xs font-semibold text-brand-700">{q.quotationNumber}</p>
                            <p className="mt-0.5 text-[11px] text-slate-500">
                              {q.customerMobile} • {formatDate(q.quotationDate)}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="text-base font-extrabold text-slate-900">{formatINR(q.grandTotal)}</p>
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
                      <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-500">
                        <tr>
                          <th className="px-4 py-3">Quotation #</th>
                          <th className="px-4 py-3">Customer</th>
                          <th className="px-4 py-3">Date</th>
                          <th className="px-4 py-3 text-right">Amount</th>
                          <th className="px-4 py-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {recentPager.paginatedItems.map((q) => (
                          <tr key={q.id} className="hover:bg-slate-50">
                            <td className="px-4 py-3 font-bold text-brand-700">
                              <Link to={`/shop/quotations/${q.id}`} className="hover:underline">
                                {q.quotationNumber}
                              </Link>
                            </td>
                            <td className="px-4 py-3">
                              <div className="font-semibold text-slate-900">{q.customerName}</div>
                              <div className="text-xs text-slate-500">{q.customerMobile}</div>
                            </td>
                            <td className="px-4 py-3 text-xs text-slate-600">{formatDate(q.quotationDate)}</td>
                            <td className="px-4 py-3 text-right font-bold">{formatINR(q.grandTotal)}</td>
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
                    pageSizeOptions={[5, 10]}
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
