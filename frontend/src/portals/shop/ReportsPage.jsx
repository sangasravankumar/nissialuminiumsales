import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  Download,
  FileSpreadsheet,
  IndianRupee,
  FileText,
  Receipt,
  Star,
} from 'lucide-react';
import ShopShell from './ShopShell';
import StatCard from '../../components/common/StatCard';
import EmptyState from '../../components/common/EmptyState';
import Pagination from '../../components/common/Pagination';
import { usePagination } from '../../hooks/usePagination';
import { shopApi } from '../../api/services';
import { extractErrorMessage } from '../../api/axiosClient';
import { useToast } from '../../context/ToastContext';
import { formatINR } from '../../utils/format';

const PERIODS = [
  { key: 'DAILY', label: 'Daily' },
  { key: 'WEEKLY', label: 'Weekly' },
  { key: 'MONTHLY', label: 'Monthly' },
  { key: 'YEARLY', label: 'Yearly' },
  { key: 'ALL', label: 'All Time' },
  { key: 'CUSTOM', label: 'Custom' },
];

export default function ReportsPage() {
  const [period, setPeriod] = useState('MONTHLY');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  const custPager = usePagination(report?.customerReports || [], 10);

  const loadReport = async (selected = period) => {
    setLoading(true);
    try {
      const params = { period: selected };
      if (selected === 'CUSTOM') {
        if (fromDate) params.fromDate = fromDate;
        if (toDate) params.toDate = toDate;
      }
      const data = await shopApi.getBusinessReport(params);
      setReport(data);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load business report'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (period !== 'CUSTOM') {
      loadReport(period);
    }
  }, [period]);

  const handleExportCsv = async () => {
    try {
      const params = { period };
      if (period === 'CUSTOM') {
        if (fromDate) params.fromDate = fromDate;
        if (toDate) params.toDate = toDate;
      }
      const blob = await shopApi.exportReportCsvBlob(params);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `nissi-sales-report-${period.toLowerCase()}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to export report'));
    }
  };

  const handleExportExcel = async () => {
    try {
      const params = { period };
      if (period === 'CUSTOM') {
        if (fromDate) params.fromDate = fromDate;
        if (toDate) params.toDate = toDate;
      }
      const blob = await shopApi.exportReportExcelBlob(params);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `nissi-sales-report-${period.toLowerCase()}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to export Excel report'));
    }
  };

  const maxTrendValue = Math.max(
    1,
    ...(report?.salesTrend?.map((t) => Math.max(Number(t.invoicedSales), Number(t.paymentsReceived))) || [1])
  );

  return (
    <ShopShell>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900 sm:text-xl">Reports &amp; Analytics</h2>
          <p className="text-xs text-slate-500 sm:text-sm">
            Daily, weekly, monthly, and yearly sales, collections, and customer balances.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <button onClick={handleExportCsv} className="btn-secondary justify-center text-xs sm:text-sm">
            <Download className="h-4 w-4" /> CSV
          </button>
          <button onClick={handleExportExcel} className="btn-primary justify-center bg-emerald-700 text-xs hover:bg-emerald-800 sm:text-sm">
            <FileSpreadsheet className="h-4 w-4" /> Excel (.xlsx)
          </button>
        </div>
      </div>

      <div className="card mb-5 flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-4">
        <div className="flex flex-wrap gap-1.5 sm:gap-2">
          {PERIODS.map((p) => (
            <button
              key={p.key}
              onClick={() => {
                setPeriod(p.key);
                custPager.setPage(1);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                period === p.key
                  ? 'bg-brand-700 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {period === 'CUSTOM' && (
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
            <button onClick={() => loadReport('CUSTOM')} className="btn-primary w-full py-1.5 text-xs sm:w-auto">
              Apply
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="card p-10 text-center text-sm text-slate-500">Generating analytics...</div>
      ) : report ? (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <StatCard title="Total Sales" value={formatINR(report.totalSales)} icon={IndianRupee} accent="blue" />
            <StatCard title="Received" value={formatINR(report.totalPaymentsReceived)} icon={IndianRupee} accent="emerald" />
            <StatCard title="Advance Paid" value={formatINR(report.advancePayments)} icon={IndianRupee} accent="indigo" />
            <StatCard title="Pending" value={formatINR(report.pendingPayments)} icon={IndianRupee} accent="red" />
            <StatCard
              title="Quotations"
              value={report.totalQuotations}
              subtitle={`${report.acceptedQuotations} Acc / ${report.rejectedQuotations} Rej`}
              icon={FileText}
              accent="blue"
            />
            <StatCard
              title="Invoices"
              value={`${report.totalInvoices}`}
              subtitle={`${report.fullyPaidInvoices} fully paid`}
              icon={Receipt}
              accent="emerald"
            />
            <StatCard
              title="Rating"
              value={`${report.averageRating} / 5`}
              subtitle={`${report.totalFeedbackCount} review(s)`}
              icon={Star}
              accent="amber"
            />
            <StatCard
              title="Active Clients"
              value={report.customerReports?.length || 0}
              icon={BarChart3}
              accent="indigo"
            />
          </div>

          {/* Sales vs Payments Chart */}
          <div className="card p-4 sm:p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900">Sales vs Payments Trend</h3>
              <div className="flex items-center gap-4 text-xs">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-brand-700" /> Sales
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" /> Received
                </span>
              </div>
            </div>

            {!report.salesTrend?.length ? (
              <EmptyState icon={BarChart3} title="No trend data for this period" />
            ) : (
              <div className="space-y-3">
                {report.salesTrend.map((pt) => {
                  const salesPct = Math.round((Number(pt.invoicedSales) / maxTrendValue) * 100);
                  const recPct = Math.round((Number(pt.paymentsReceived) / maxTrendValue) * 100);
                  return (
                    <div key={pt.periodLabel} className="space-y-1">
                      <div className="flex flex-wrap justify-between text-xs font-medium text-slate-700">
                        <span>
                          {pt.periodLabel} ({pt.invoiceCount} inv)
                        </span>
                        <span>
                          {formatINR(pt.invoicedSales)} / {formatINR(pt.paymentsReceived)}
                        </span>
                      </div>
                      <div className="space-y-1">
                        <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                          <div className="h-full rounded-full bg-brand-700" style={{ width: `${salesPct}%` }} />
                        </div>
                        <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                          <div className="h-full rounded-full bg-emerald-500" style={{ width: `${recPct}%` }} />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Customer-wise Sales & Outstanding */}
          <div className="card overflow-hidden">
            <div className="border-b border-slate-200 px-4 py-3.5 sm:px-5 sm:py-4">
              <h3 className="text-sm font-bold text-slate-900">Customer-Wise Sales &amp; Outstanding</h3>
            </div>
            {!report.customerReports?.length ? (
              <div className="p-6 text-center text-xs text-slate-500">No customer activity in this period.</div>
            ) : (
              <>
                {/* Mobile Card List */}
                <div className="divide-y divide-slate-200 md:hidden">
                  {custPager.paginatedItems.map((row) => (
                    <div key={row.customerId} className="p-4 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <Link
                            to={`/shop/customers/${row.customerId}`}
                            className="text-sm font-bold text-brand-700 hover:underline"
                          >
                            {row.customerName}
                          </Link>
                          <p className="text-xs text-slate-500">
                            {row.mobile} {row.siteName ? `• ${row.siteName}` : ''}
                          </p>
                        </div>
                        <span className="text-xs text-slate-500">
                          {row.quotationCount}Q • {row.invoiceCount}I
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-2 text-center text-xs">
                        <div>
                          <p className="text-slate-500">Sales</p>
                          <p className="font-semibold">{formatINR(row.totalSales)}</p>
                        </div>
                        <div>
                          <p className="text-slate-500">Received</p>
                          <p className="font-semibold text-emerald-700">{formatINR(row.totalReceived)}</p>
                        </div>
                        <div>
                          <p className="text-slate-500">Pending</p>
                          <p className="font-bold text-red-700">{formatINR(row.outstandingAmount)}</p>
                        </div>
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
                        <th className="px-4 py-3">Site</th>
                        <th className="px-4 py-3 text-right">Quotes</th>
                        <th className="px-4 py-3 text-right">Invoices</th>
                        <th className="px-4 py-3 text-right">Total Sales</th>
                        <th className="px-4 py-3 text-right">Received</th>
                        <th className="px-4 py-3 text-right">Outstanding</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {custPager.paginatedItems.map((row) => (
                        <tr key={row.customerId} className="hover:bg-slate-50">
                          <td className="px-4 py-3">
                            <Link
                              to={`/shop/customers/${row.customerId}`}
                              className="font-semibold text-brand-700 hover:underline"
                            >
                              {row.customerName}
                            </Link>
                            <div className="text-xs text-slate-500">{row.mobile}</div>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-600">{row.siteName || '-'}</td>
                          <td className="px-4 py-3 text-right">{row.quotationCount}</td>
                          <td className="px-4 py-3 text-right">{row.invoiceCount}</td>
                          <td className="px-4 py-3 text-right font-semibold">{formatINR(row.totalSales)}</td>
                          <td className="px-4 py-3 text-right text-emerald-700">{formatINR(row.totalReceived)}</td>
                          <td className="px-4 py-3 text-right font-bold text-red-700">
                            {formatINR(row.outstandingAmount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <Pagination
                  page={custPager.page}
                  totalPages={custPager.totalPages}
                  totalItems={custPager.totalItems}
                  startIndex={custPager.startIndex}
                  endIndex={custPager.endIndex}
                  pageSize={custPager.pageSize}
                  onPageChange={custPager.setPage}
                  onPageSizeChange={custPager.setPageSize}
                />
              </>
            )}
          </div>
        </div>
      ) : null}
    </ShopShell>
  );
}
