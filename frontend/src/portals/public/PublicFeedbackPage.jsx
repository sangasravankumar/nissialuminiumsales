import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Star, CheckCircle2 } from 'lucide-react';
import { publicApi } from '../../api/services';
import { extractErrorMessage } from '../../api/axiosClient';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/format';

function StarPicker({ label, value, onChange, readOnly = false }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3">
      <span className="text-sm font-semibold text-slate-800">{label}</span>
      <div className="flex items-center gap-1.5">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            disabled={readOnly}
            onClick={() => onChange(n)}
            className="p-0.5 transition hover:scale-110 disabled:cursor-default disabled:hover:scale-100"
          >
            <Star
              className={`h-6 w-6 ${
                n <= value ? 'fill-amber-400 text-amber-500' : 'text-slate-300'
              }`}
            />
          </button>
        ))}
        <span className="ml-2 w-8 text-right text-xs font-bold text-slate-600">{value}/5</span>
      </div>
    </div>
  );
}

export default function PublicFeedbackPage() {
  const { token } = useParams();
  const [info, setInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [overallRating, setOverallRating] = useState(5);
  const [serviceQuality, setServiceQuality] = useState(5);
  const [workQuality, setWorkQuality] = useState(5);
  const [timeliness, setTimeliness] = useState(5);
  const [comments, setComments] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const toast = useToast();

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const data = await publicApi.getFeedback(token);
        setInfo(data);
        if (data.submittedFeedback) {
          setOverallRating(data.submittedFeedback.overallRating);
          setServiceQuality(data.submittedFeedback.serviceQuality);
          setWorkQuality(data.submittedFeedback.workQuality);
          setTimeliness(data.submittedFeedback.timeliness);
          setComments(data.submittedFeedback.comments || '');
        }
      } catch (err) {
        setErrorMsg(extractErrorMessage(err, 'Invalid or unavailable feedback link'));
      } finally {
        setLoading(false);
      }
    })();
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const updated = await publicApi.submitFeedback(token, {
        overallRating,
        serviceQuality,
        workQuality,
        timeliness,
        comments,
      });
      setInfo(updated);
      toast.success('Thank you for rating Nissi Aluminium Works!');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not submit feedback'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4 text-sm text-slate-500">
        Loading feedback form...
      </div>
    );
  }

  if (errorMsg || !info) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <div className="card max-w-md p-6 text-center">
          <h1 className="text-lg font-bold text-slate-900">Feedback Link Unavailable</h1>
          <p className="mt-2 text-sm text-slate-600">{errorMsg}</p>
        </div>
      </div>
    );
  }

  const canSubmit = !info.expired && info.eligible && (!info.alreadySubmitted || info.resubmissionAllowed);

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-8">
      <div className="mx-auto max-w-xl space-y-5">
        <div className="card overflow-hidden">
          <div className="bg-brand-900 px-6 py-5 text-white flex items-center gap-3">
            <img
              src="/logo-192.png"
              alt="Nissi Aluminium Works"
              className="h-11 w-11 rounded-xl object-cover shadow-sm"
            />
            <div>
              <h1 className="text-lg font-bold">{info.shopName}</h1>
              <p className="text-xs text-blue-100">{info.shopTagline} • Customer Service Rating</p>
            </div>
          </div>

          <div className="p-6 space-y-5">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
              <div className="flex flex-wrap justify-between gap-2">
                <div>
                  <p className="text-xs text-slate-500">Customer</p>
                  <p className="font-bold text-slate-900">{info.customerName}</p>
                  {info.siteName && <p className="text-xs text-slate-600">Site: {info.siteName}</p>}
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-500">Invoice</p>
                  <p className="font-bold text-brand-800">{info.invoiceNumber}</p>
                  <p className="text-xs text-slate-500">{formatDate(info.invoiceDate)}</p>
                </div>
              </div>
              {info.workDescriptions?.length > 0 && (
                <div className="mt-3 border-t border-slate-200 pt-2 text-xs text-slate-600">
                  <strong>Work Completed:</strong> {info.workDescriptions.join(', ')}
                </div>
              )}
            </div>

            {info.alreadySubmitted && !info.resubmissionAllowed ? (
              <div className="space-y-4">
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-900">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                  Thank you! Your rating was submitted on {formatDate(info.submittedFeedback?.submittedAt)}.
                </div>
                <StarPicker label="Overall Rating" value={overallRating} onChange={() => {}} readOnly />
                <StarPicker label="Service Quality" value={serviceQuality} onChange={() => {}} readOnly />
                <StarPicker label="Work Quality" value={workQuality} onChange={() => {}} readOnly />
                <StarPicker label="Timeliness" value={timeliness} onChange={() => {}} readOnly />
                {comments && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
                    <strong className="block text-xs uppercase text-slate-500 mb-1">Your Comments</strong>
                    {comments}
                  </div>
                )}
              </div>
            ) : !canSubmit ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                {info.expired
                  ? 'This feedback link has expired.'
                  : 'Feedback is enabled once the work is marked completed and the invoice is fully paid.'}
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3">
                <StarPicker label="Overall Rating" value={overallRating} onChange={setOverallRating} />
                <StarPicker label="Service Quality" value={serviceQuality} onChange={setServiceQuality} />
                <StarPicker label="Work Quality" value={workQuality} onChange={setWorkQuality} />
                <StarPicker label="Timeliness" value={timeliness} onChange={setTimeliness} />

                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                    Comments / Suggestions (Optional)
                  </label>
                  <textarea
                    rows={3}
                    className="input-field"
                    placeholder="Share your experience with our work and team..."
                    value={comments}
                    onChange={(e) => setComments(e.target.value)}
                  />
                </div>

                <button type="submit" disabled={submitting} className="btn-primary w-full py-2.5">
                  {submitting ? 'Submitting...' : 'Submit Rating'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
