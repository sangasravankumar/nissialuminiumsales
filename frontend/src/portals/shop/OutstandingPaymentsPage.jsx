import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, IndianRupee, Receipt, CheckCircle2, Phone } from 'lucide-react';
import ShopShell from './ShopShell';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import Pagination from '../../components/common/Pagination';
import SpeakButton from '../../components/common/SpeakButton';
import { usePagination } from '../../hooks/usePagination';
import RecordPaymentModal from '../../components/payment/RecordPaymentModal';
import { shopApi } from '../../api/services';
import { extractErrorMessage } from '../../api/axiosClient';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import { formatDate, formatINR } from '../../utils/format';

export default function OutstandingPaymentsPage() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [payTarget, setPayTarget] = useState(null);
  const toast = useToast();
  const { t } = useLanguage();

  const pager = usePagination(summary?.customers || [], 5);

  const loadOutstanding = async () => {
    setLoading(true);
    try {
      const data = await shopApi.getOutstandingPayments();
      setSummary(data);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load outstanding balances'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOutstanding();
  }, []);

  return (
    <ShopShell>
      <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900 sm:text-xl">{t('actionPendingMoney')}</h2>
          <p className="text-xs text-slate-500 sm:text-sm">
            {t('actionPendingMoneySub')}
          </p>
        </div>
        {summary && (
          <SpeakButton
            text={`${t('actionPendingMoney')}: ${summary.totalPendingInvoices} bills, ${Math.round(Number(summary.totalOutstandingAmount || 0))} rupees`}
          />
        )}
      </div>

      <div className="mb-5 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        <StatCard
          title="Customers Pending"
          value={summary?.customers?.length ?? 0}
          icon={AlertCircle}
          accent="amber"
        />
        <StatCard
          title="Pending Invoices"
          value={summary?.totalPendingInvoices ?? 0}
          icon={Receipt}
          accent="blue"
        />
        <div className="col-span-2 lg:col-span-1">
          <StatCard
            title="Total Outstanding"
            value={formatINR(summary?.totalOutstandingAmount)}
            icon={IndianRupee}
            accent="red"
          />
        </div>
      </div>

      {loading ? (
        <div className="card p-10 text-center text-sm text-slate-500">Loading outstanding balances...</div>
      ) : !summary?.customers?.length ? (
        <EmptyState
          icon={CheckCircle2}
          title="All invoices are fully settled!"
          description="There are no pending customer balances right now."
        />
      ) : (
        <div className="space-y-4">
          {pager.paginatedItems.map((cust) => (
            <div key={cust.customerId} className="card overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3 sm:px-5 sm:py-3.5">
                <div>
                  <Link
                    to={`/shop/customers/${cust.customerId}`}
                    className="text-sm font-bold text-brand-700 hover:underline sm:text-base"
                  >
                    {cust.customerName}
                  </Link>
                  <p className="text-xs text-slate-500">
                    {cust.customerMobile} {cust.siteName ? `• ${cust.siteName}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={`tel:${cust.customerMobile}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                  >
                    <Phone className="h-3.5 w-3.5" /> {t('callBtn')}
                  </a>
                  <div className="text-right">
                    <p className="text-[11px] text-slate-500">{t('pendingMoney')}</p>
                    <p className="text-base font-bold text-red-700 sm:text-lg">{formatINR(cust.totalPendingBalance)}</p>
                  </div>
                </div>
              </div>

              {/* Mobile Invoice Cards */}
              <div className="divide-y divide-slate-200 md:hidden">
                {cust.pendingInvoices.map((inv) => (
                  <div key={inv.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Link to={`/shop/invoices/${inv.id}`} className="text-sm font-bold text-brand-700 hover:underline">
                          {inv.invoiceNumber}
                        </Link>
                        <p className="text-xs text-slate-500">{formatDate(inv.invoiceDate)}</p>
                      </div>
                      <StatusBadge status={inv.paymentStatus} />
                    </div>
                    <div className="grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-2 text-center text-xs">
                      <div>
                        <p className="text-slate-500">Total</p>
                        <p className="font-semibold">{formatINR(inv.grandTotal)}</p>
                      </div>
                      <div>
                        <p className="text-slate-500">Received</p>
                        <p className="font-semibold text-emerald-700">{formatINR(inv.amountReceived)}</p>
                      </div>
                      <div>
                        <p className="text-slate-500">Balance</p>
                        <p className="font-bold text-red-700">{formatINR(inv.remainingBalance)}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => setPayTarget(inv)}
                      className="btn-primary w-full justify-center bg-emerald-700 py-2 text-xs hover:bg-emerald-800"
                    >
                      + Record Payment
                    </button>
                  </div>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-sm">
                  <thead className="bg-white text-xs font-semibold uppercase text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-2.5">Invoice #</th>
                      <th className="px-4 py-2.5">Date</th>
                      <th className="px-4 py-2.5 text-right">Total</th>
                      <th className="px-4 py-2.5 text-right">Received</th>
                      <th className="px-4 py-2.5 text-right">Balance</th>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {cust.pendingInvoices.map((inv) => (
                      <tr key={inv.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-semibold text-brand-700">
                          <Link to={`/shop/invoices/${inv.id}`} className="hover:underline">
                            {inv.invoiceNumber}
                          </Link>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">{formatDate(inv.invoiceDate)}</td>
                        <td className="px-4 py-3 text-right">{formatINR(inv.grandTotal)}</td>
                        <td className="px-4 py-3 text-right text-emerald-700">{formatINR(inv.amountReceived)}</td>
                        <td className="px-4 py-3 text-right font-bold text-red-700">
                          {formatINR(inv.remainingBalance)}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={inv.paymentStatus} />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => setPayTarget(inv)}
                            className="btn-primary bg-emerald-700 px-3 py-1.5 text-xs hover:bg-emerald-800"
                          >
                            + Record Payment
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}

          <div className="card overflow-hidden">
            <Pagination
              page={pager.page}
              totalPages={pager.totalPages}
              totalItems={pager.totalItems}
              startIndex={pager.startIndex}
              endIndex={pager.endIndex}
              pageSize={pager.pageSize}
              onPageChange={pager.setPage}
              onPageSizeChange={pager.setPageSize}
              pageSizeOptions={[5, 10, 20]}
            />
          </div>
        </div>
      )}

      {payTarget && (
        <RecordPaymentModal
          invoice={payTarget}
          onClose={() => setPayTarget(null)}
          onSuccess={() => {
            setPayTarget(null);
            loadOutstanding();
          }}
        />
      )}
    </ShopShell>
  );
}
