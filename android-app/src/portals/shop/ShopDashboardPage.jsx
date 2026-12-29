import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  FileText,
  CheckCircle2,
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
];

export default function ShopDashboardPage() {
  const [range, setRange] = useState('MONTH');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const toast = useToast();
  const { t } = useLanguage();

  const loadDashboard = async (selectedRange = range) => {
    setLoading(true);
    try {
      const res = await shopApi.getDashboard({ range: selectedRange });
      setData(res);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load dashboard'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard(range);
  }, [range]);

  const recentPager = usePagination(data?.recentQuotations || [], 5);

  const summarySpeech = data
    ? `${t('totalCustomers')} ${data.totalCustomers}. ${t('totalSales')} ${Math.round(Number(data.totalSales || 0))} rupees. ${t('receivedMoney')} ${Math.round(Number(data.totalAmountReceived || 0))} rupees. ${t('pendingMoney')} ${Math.round(Number(data.totalPendingPayments || 0))} rupees.`
    : t('dashSub');

  return (
    <ShopShell>
      {/* Hero Summary Banner */}
      <div className="mb-4 overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-brand-900 to-brand-700 p-5 text-white shadow-xl">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-blue-200">{t('totalSales')}</p>
            <p className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">
              {loading ? '...' : formatINR(data?.totalSales)}
            </p>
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

      {/* 4 Simple Action Tiles (4 Icons Only) */}
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Link
          to="/shop/customers"
          className="card flex items-center gap-3 p-3.5 transition active:scale-[0.98] hover:border-emerald-300 hover:shadow-md"
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
            <UserPlus className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-extrabold text-slate-900">{t('actionAddCustomer')}</p>
            <p className="truncate text-[11px] text-slate-500">{t('actionAddCustomerSub')}</p>
          </div>
        </Link>

        <Link
          to="/shop/quotations/new"
          className="card flex items-center gap-3 p-3.5 transition active:scale-[0.98] hover:border-brand-300 hover:shadow-md"
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-100 text-brand-700">
            <FileText className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-extrabold text-slate-900">{t('actionNewQuote')}</p>
            <p className="truncate text-[11px] text-slate-500">{t('actionNewQuoteSub')}</p>
          </div>
        </Link>

        <Link
          to="/shop/outstanding"
          className="card flex items-center gap-3 p-3.5 transition active:scale-[0.98] hover:border-amber-300 hover:shadow-md"
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
            <AlertCircle className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-extrabold text-slate-900">{t('actionPendingMoney')}</p>
            <p className="truncate text-[11px] text-slate-500">{t('actionPendingMoneySub')}</p>
          </div>
        </Link>

        <Link
          to="/shop/payments"
          className="card flex items-center gap-3 p-3.5 transition active:scale-[0.98] hover:border-indigo-300 hover:shadow-md"
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700">
            <CreditCard className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-extrabold text-slate-900">{t('actionRecordPay')}</p>
            <p className="truncate text-[11px] text-slate-500">{t('actionRecordPaySub')}</p>
          </div>
        </Link>
      </div>

      {/* Period Filter Pills */}
      <div className="no-scrollbar mb-4 flex items-center gap-2 overflow-x-auto pb-1">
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

      {loading ? (
        <div className="card p-10 text-center text-sm font-medium text-slate-500">Loading...</div>
      ) : (
        <>
          {/* 4 Clean Summary Cards Only */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <StatCard title={t('totalCustomers')} value={data?.totalCustomers ?? 0} icon={Users} accent="blue" />
            <StatCard title={t('acceptedQuotes')} value={data?.acceptedQuotations ?? 0} icon={CheckCircle2} accent="emerald" />
            <StatCard title={t('totalInvoices')} value={data?.totalInvoices ?? 0} icon={Receipt} accent="indigo" />
            <StatCard title={t('fullyPaid')} value={data?.fullyPaidInvoices ?? 0} icon={CheckCircle2} accent="emerald" />
          </div>

          {/* Recent Estimates */}
          <div className="card mt-5 overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5 sm:px-5">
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
                  description="Tap 'New Estimate' above to create your first quotation."
                  action={
                    <Link to="/shop/quotations/new" className="btn-primary">
                      <Plus className="h-4 w-4" /> {t('actionNewQuote')}
                    </Link>
                  }
                />
              </div>
            ) : (
              <>
                {/* Mobile Cards */}
                <div className="divide-y divide-slate-100 md:hidden">
                  {recentPager.paginatedItems.map((q) => (
                    <Link
                      key={q.id}
                      to={`/shop/quotations/${q.id}`}
                      className="block p-4 transition active:bg-slate-50"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-extrabold text-slate-900">{q.customerName}</p>
                          <p className="mt-0.5 text-xs font-semibold text-brand-700">{q.quotationNumber}</p>
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            {q.customerMobile} • {formatDate(q.quotationDate)}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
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
        </>
      )}
    </ShopShell>
  );
}
