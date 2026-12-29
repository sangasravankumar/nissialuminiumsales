import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { CheckCircle2, XCircle, Download } from 'lucide-react';
import StatusBadge from '../../components/common/StatusBadge';
import { publicApi } from '../../api/services';
import { extractErrorMessage } from '../../api/axiosClient';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatINR } from '../../utils/format';

export default function PublicQuotationPage() {
  const { token } = useParams();
  const [q, setQ] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const toast = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const data = await publicApi.getQuotation(token);
      setQ(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Quotation link is invalid or unavailable'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [token]);

  const submitDecision = async (accept) => {
    if (!accept && !reason.trim()) {
      toast.error('Please enter a reason for rejecting');
      return;
    }
    setSubmitting(true);
    try {
      const updated = await publicApi.respondQuotation(token, {
        accept,
        rejectionReason: accept ? null : reason.trim(),
      });
      setQ(updated);
      setShowRejectBox(false);
      toast.success(accept ? 'Thank you! Quotation accepted.' : 'Your feedback has been recorded.');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not submit response'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="p-10 text-center text-sm text-slate-500">Loading quotation...</div>;
  }

  if (error || !q) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <div className="card max-w-md p-8 text-center">
          <h2 className="text-lg font-bold text-slate-900">Quotation Unavailable</h2>
          <p className="mt-2 text-sm text-slate-500">{error}</p>
        </div>
      </div>
    );
  }

  const canRespond = !q.expired && q.status !== 'ACCEPTED' && q.status !== 'REJECTED';

  return (
    <div className="min-h-screen bg-slate-100 py-8 px-4">
      <div className="mx-auto max-w-3xl space-y-5">
        <div className="card overflow-hidden">
          <div className="bg-brand-900 px-6 py-5 text-white flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <img
                src="/logo-192.png"
                alt="Nissi Aluminium Works"
                className="h-11 w-11 rounded-xl object-cover shadow-sm"
              />
              <div>
                <h1 className="text-lg font-bold">{q.shopName}</h1>
                <p className="text-xs text-blue-100">{q.shopTagline} • {q.shopMobile}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs uppercase text-blue-200">Quotation</p>
              <p className="text-base font-bold">{q.quotationNumber}</p>
            </div>
          </div>

          <div className="p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
              <div>
                <p className="text-xs text-slate-500">Prepared For</p>
                <p className="text-base font-bold text-slate-900">{q.customerName}</p>
                {q.siteName && <p className="text-xs text-slate-600">Site: {q.siteName}</p>}
              </div>
              <div className="text-right space-y-1">
                <StatusBadge status={q.status} />
                <p className="text-xs text-slate-500">Date: {formatDate(q.quotationDate)}</p>
                <a
                  href={publicApi.getQuotationPdfUrl(token)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline"
                >
                  <Download className="h-3.5 w-3.5" /> View / Download PDF
                </a>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2">#</th>
                    <th className="px-3 py-2">Work / Product</th>
                    <th className="px-3 py-2 text-right">Qty</th>
                    <th className="px-3 py-2 text-right">Rate</th>
                    <th className="px-3 py-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {q.items.map((it) => (
                    <tr key={it.id}>
                      <td className="px-3 py-2.5 text-slate-500">{it.serialNo}</td>
                      <td className="px-3 py-2.5">
                        <div className="font-semibold text-slate-900">{it.description}</div>
                        {it.dimensionsLabel && (
                          <div className="text-xs text-slate-500">{it.dimensionsLabel}</div>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right">{it.totalQuantity} {it.unit}</td>
                      <td className="px-3 py-2.5 text-right">{formatINR(it.rate)}</td>
                      <td className="px-3 py-2.5 text-right font-semibold">{formatINR(it.finalAmount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="rounded-xl bg-slate-50 p-4 space-y-1.5 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600">Subtotal</span>
                <span>{formatINR(q.subtotal)}</span>
              </div>
              {Number(q.discountAmount) > 0 && (
                <div className="flex justify-between text-red-600">
                  <span>Discount</span>
                  <span>-{formatINR(q.discountAmount)}</span>
                </div>
              )}
              {Number(q.additionalCharges) > 0 && (
                <div className="flex justify-between">
                  <span>Additional Charges</span>
                  <span>{formatINR(q.additionalCharges)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-brand-900">
                <span>Grand Total</span>
                <span>{formatINR(q.grandTotal)}</span>
              </div>
            </div>

            {q.status === 'ACCEPTED' && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-900">
                You accepted this quotation on {formatDate(q.respondedAt)}. Thank you for choosing {q.shopName}!
              </div>
            )}

            {q.status === 'REJECTED' && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
                <strong>Quotation Rejected:</strong> {q.rejectionReason}
              </div>
            )}

            {q.expired && q.status !== 'ACCEPTED' && q.status !== 'REJECTED' && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                This quotation link has expired. Please contact {q.shopName} ({q.shopMobile}).
              </div>
            )}

            {canRespond && (
              <div className="border-t border-slate-200 pt-4 space-y-3">
                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={() => submitDecision(true)}
                    disabled={submitting}
                    className="btn-primary flex-1 bg-emerald-600 py-2.5 hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-4 w-4" /> Accept Quotation
                  </button>
                  <button
                    onClick={() => setShowRejectBox((v) => !v)}
                    disabled={submitting}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-red-300 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-100"
                  >
                    <XCircle className="h-4 w-4" /> Reject Quotation
                  </button>
                </div>

                {showRejectBox && (
                  <div className="space-y-2 rounded-xl border border-red-200 bg-red-50/50 p-4">
                    <label className="block text-xs font-semibold text-red-900">
                      Please share your reason for rejecting:
                    </label>
                    <textarea
                      rows={2}
                      className="input-field"
                      placeholder="e.g. Price higher than budget / design changed"
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                    />
                    <button
                      onClick={() => submitDecision(false)}
                      disabled={submitting}
                      className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
                    >
                      Submit Rejection
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
