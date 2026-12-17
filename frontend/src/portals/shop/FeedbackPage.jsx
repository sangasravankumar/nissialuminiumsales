import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, RotateCcw, MessageSquare } from 'lucide-react';
import ShopShell from './ShopShell';
import StatCard from '../../components/common/StatCard';
import EmptyState from '../../components/common/EmptyState';
import Pagination from '../../components/common/Pagination';
import { usePagination } from '../../hooks/usePagination';
import { shopApi } from '../../api/services';
import { extractErrorMessage } from '../../api/axiosClient';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/format';

function Stars({ value }) {
  return (
    <span className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={`h-3.5 w-3.5 ${n <= value ? 'fill-amber-400 text-amber-500' : 'text-slate-300'}`}
        />
      ))}
    </span>
  );
}

export default function FeedbackPage() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  const pager = usePagination(summary?.feedbacks || [], 10);

  const loadFeedbacks = async () => {
    setLoading(true);
    try {
      const data = await shopApi.listFeedbacks();
      setSummary(data);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load customer feedback'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFeedbacks();
  }, []);

  const handleAllowResubmit = async (id) => {
    try {
      await shopApi.allowFeedbackResubmit(id);
      toast.success('Resubmission enabled for this customer');
      loadFeedbacks();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to enable resubmission'));
    }
  };

  return (
    <ShopShell>
      <div className="mb-5">
        <h2 className="text-lg font-bold text-slate-900 sm:text-xl">Customer Service Ratings &amp; Feedback</h2>
        <p className="text-xs text-slate-500 sm:text-sm">
          Ratings collected from customers after work completion and full payment.
        </p>
      </div>

      <div className="mb-5 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
        <StatCard title="Total Reviews" value={summary?.totalFeedbackCount ?? 0} icon={MessageSquare} accent="blue" />
        <StatCard title="Overall" value={`${summary?.averageOverall ?? 0} / 5`} icon={Star} accent="amber" />
        <StatCard title="Service" value={`${summary?.averageServiceQuality ?? 0} / 5`} icon={Star} accent="emerald" />
        <StatCard title="Work Quality" value={`${summary?.averageWorkQuality ?? 0} / 5`} icon={Star} accent="indigo" />
        <div className="col-span-2 lg:col-span-1">
          <StatCard title="Timeliness" value={`${summary?.averageTimeliness ?? 0} / 5`} icon={Star} accent="blue" />
        </div>
      </div>

      {loading ? (
        <div className="card p-10 text-center text-sm text-slate-500">Loading feedback...</div>
      ) : !summary?.feedbacks?.length ? (
        <EmptyState
          icon={Star}
          title="No customer ratings received yet"
          description="Mark an invoice's work completed and send the feedback link after full payment."
        />
      ) : (
        <div className="space-y-4">
          {pager.paginatedItems.map((f) => (
            <div key={f.id} className="card p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Link
                      to={`/shop/customers/${f.customerId}`}
                      className="text-base font-bold text-brand-700 hover:underline"
                    >
                      {f.customerName}
                    </Link>
                    <Stars value={f.overallRating} />
                    <span className="text-xs font-semibold text-slate-700">({f.overallRating}/5)</span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Invoice:{' '}
                    <Link to={`/shop/invoices/${f.invoiceId}`} className="font-semibold text-slate-700 hover:underline">
                      {f.invoiceNumber}
                    </Link>{' '}
                    {f.siteName ? `• Site: ${f.siteName}` : ''} • {formatDate(f.submittedAt)}
                  </p>
                </div>

                {!f.resubmissionAllowed ? (
                  <button
                    onClick={() => handleAllowResubmit(f.id)}
                    className="btn-secondary px-3 py-1.5 text-xs"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Allow Resubmit
                  </button>
                ) : (
                  <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
                    Resubmission Open
                  </span>
                )}
              </div>

              <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-600">
                <span>Service: <strong>{f.serviceQuality}/5</strong></span>
                <span>Work Quality: <strong>{f.workQuality}/5</strong></span>
                <span>Timeliness: <strong>{f.timeliness}/5</strong></span>
              </div>

              {f.comments && (
                <p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
                  “{f.comments}”
                </p>
              )}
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
            />
          </div>
        </div>
      )}
    </ShopShell>
  );
}
