import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Download,
  Eye,
  MessageCircle,
  CheckCircle2,
  XCircle,
  Pencil,
  Copy,
  Receipt,
  X,
} from 'lucide-react';
import ShopShell from './ShopShell';
import StatusBadge from '../../components/common/StatusBadge';
import SpeakButton from '../../components/common/SpeakButton';
import { shopApi } from '../../api/services';
import { extractErrorMessage } from '../../api/axiosClient';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import { formatDate, formatINR } from '../../utils/format';
import { handleWhatsAppDispatchResult } from '../../utils/whatsappDispatch';

export default function QuotationDetailPage() {
  const { id } = useParams();
  const [q, setQ] = useState(null);
  const [loading, setLoading] = useState(true);

  const [pdfUrl, setPdfUrl] = useState(null);
  const [rejectModal, setRejectModal] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [acting, setActing] = useState(false);
  const [generatingInvoice, setGeneratingInvoice] = useState(false);

  const navigate = useNavigate();
  const toast = useToast();
  const { t } = useLanguage();

  const loadQuotation = async () => {
    setLoading(true);
    try {
      const data = await shopApi.getQuotation(id);
      setQ(data);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load quotation'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuotation();
    return () => {
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    };
  }, [id]);

  const handlePreviewPdf = async () => {
    try {
      const blob = await shopApi.fetchQuotationPdfBlob(id, false);
      const url = URL.createObjectURL(blob);
      setPdfUrl(url);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load PDF preview'));
    }
  };

  const handleDownloadPdf = async () => {
    try {
      const blob = await shopApi.fetchQuotationPdfBlob(id, true);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${q.quotationNumber}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to download PDF'));
    }
  };

  const handleWhatsAppShare = async () => {
    setActing(true);
    try {
      const res = await shopApi.shareWhatsApp(id);
      handleWhatsAppDispatchResult(res, toast, 'Quotation');
      loadQuotation();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not prepare WhatsApp share'));
    } finally {
      setActing(false);
    }
  };

  const handleAccept = async () => {
    setActing(true);
    try {
      await shopApi.updateQuotationStatus(id, { status: 'ACCEPTED' });
      toast.success('Quotation marked as ACCEPTED');
      loadQuotation();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to accept quotation'));
    } finally {
      setActing(false);
    }
  };

  const handleReject = async (e) => {
    e.preventDefault();
    setActing(true);
    try {
      await shopApi.updateQuotationStatus(id, { status: 'REJECTED', rejectionReason });
      toast.success('Quotation marked as REJECTED');
      setRejectModal(false);
      setRejectionReason('');
      loadQuotation();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to reject quotation'));
    } finally {
      setActing(false);
    }
  };

  const copyReviewLink = () => {
    navigator.clipboard.writeText(q.publicReviewUrl);
    toast.success('Customer review link copied');
  };

  const handleGenerateInvoice = async () => {
    setGeneratingInvoice(true);
    try {
      const inv = await shopApi.createInvoiceFromQuotation(id, {});
      toast.success(`Invoice ${inv.invoiceNumber} generated`);
      navigate(`/shop/invoices/${inv.id}`);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not generate invoice'));
    } finally {
      setGeneratingInvoice(false);
    }
  };

  const canModify = q && q.status !== 'ACCEPTED' && q.status !== 'REJECTED';

  return (
    <ShopShell>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link to="/shop/quotations" className="btn-secondary px-3 py-2">
            <ArrowLeft className="h-4 w-4" /> Back
          </Link>
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-xl font-bold text-slate-900">{q?.quotationNumber || 'Quotation'}</h2>
              {q && <StatusBadge status={q.status} />}
            </div>
            {q && (
              <p className="text-xs text-slate-500">
                Date: {formatDate(q.quotationDate)} • Customer: {q.customerName}
              </p>
            )}
          </div>
        </div>

        {q && (
          <div className="flex flex-wrap gap-2">
            <SpeakButton
              text={`${q.customerName}. ${formatINR(q.grandTotal)}.`}
              label={t('readAmount')}
            />
            <button onClick={handlePreviewPdf} className="btn-secondary">
              <Eye className="h-4 w-4" /> {t('previewPdf')}
            </button>
            <button onClick={handleDownloadPdf} className="btn-secondary">
              <Download className="h-4 w-4" /> {t('downloadPdf')}
            </button>
            {q.status !== 'REJECTED' && q.status !== 'EXPIRED' && (
              <button
                onClick={handleWhatsAppShare}
                disabled={acting}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-emerald-700"
              >
                <MessageCircle className="h-4 w-4" /> {t('sendWhatsApp')}
              </button>
            )}
            {canModify && (
              <>
                <Link to={`/shop/quotations/${q.id}/edit`} className="btn-secondary">
                  <Pencil className="h-4 w-4" /> {t('editBtn')}
                </Link>
                <button
                  onClick={handleAccept}
                  disabled={acting}
                  className="btn-primary bg-emerald-700 hover:bg-emerald-800"
                >
                  <CheckCircle2 className="h-4 w-4" /> {t('markAccepted')}
                </button>
                <button
                  onClick={() => setRejectModal(true)}
                  disabled={acting}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-100"
                >
                  <XCircle className="h-4 w-4" /> {t('reject')}
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Simple 4-Step Visual Progress Guide */}
      {q && (
        <div className="mb-5 grid grid-cols-4 gap-1.5 rounded-xl border border-slate-200 bg-white p-2 text-center text-[11px] font-bold sm:gap-2 sm:p-3 sm:text-xs">
          <div className="rounded-lg bg-emerald-50 px-2 py-1.5 text-emerald-800">✅ {t('stepMade')}</div>
          <div className={`rounded-lg px-2 py-1.5 ${q.whatsappSentAt || q.status === 'SENT' || q.status === 'ACCEPTED' ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-500'}`}>
            {q.whatsappSentAt || q.status === 'SENT' || q.status === 'ACCEPTED' ? '✅' : '2.'} {t('stepSent').replace(/^2\.\s*/, '')}
          </div>
          <div className={`rounded-lg px-2 py-1.5 ${q.status === 'ACCEPTED' ? 'bg-emerald-50 text-emerald-800' : q.status === 'REJECTED' ? 'bg-red-50 text-red-700' : 'bg-slate-100 text-slate-500'}`}>
            {q.status === 'ACCEPTED' ? '✅' : q.status === 'REJECTED' ? '❌' : '3.'} {t('stepAgreed').replace(/^3\.\s*/, '')}
          </div>
          <div className={`rounded-lg px-2 py-1.5 ${q.invoiceId ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-500'}`}>
            {q.invoiceId ? '✅' : '4.'} {t('stepBilled').replace(/^4\.\s*/, '')}
          </div>
        </div>
      )}

      {loading ? (
        <div className="card p-10 text-center text-sm text-slate-500">Loading quotation...</div>
      ) : q ? (
        <div className="space-y-6">
          {/* Status / Public Link Banner */}
          <div className="card flex flex-wrap items-center justify-between gap-3 bg-brand-50/50 p-4">
            <div className="text-xs text-slate-700">
              <span className="font-semibold text-brand-900">Customer Review Link:</span>{' '}
              <a
                href={q.publicReviewUrl}
                target="_blank"
                rel="noreferrer"
                className="text-brand-700 underline break-all"
              >
                {q.publicReviewUrl}
              </a>
              {q.whatsappSentAt && (
                <span className="ml-3 text-emerald-700 font-medium">
                  • WhatsApp sent {formatDate(q.whatsappSentAt)}
                </span>
              )}
            </div>
            <button onClick={copyReviewLink} className="btn-secondary px-3 py-1.5 text-xs">
              <Copy className="h-3.5 w-3.5" /> Copy Link
            </button>
          </div>

          {q.status === 'REJECTED' && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
              <strong>Rejection Reason:</strong> {q.rejectionReason || 'Not specified'} (Recorded{' '}
              {formatDate(q.respondedAt)})
            </div>
          )}

          {q.status === 'ACCEPTED' && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
              <div>
                <strong>Accepted by Customer</strong> on {formatDate(q.respondedAt)}. Original quotation is preserved and locked.
              </div>
              {q.invoiceId ? (
                <Link to={`/shop/invoices/${q.invoiceId}`} className="btn-primary bg-emerald-700 hover:bg-emerald-800">
                  <Receipt className="h-4 w-4" /> View Invoice ({q.invoiceNumber})
                </Link>
              ) : (
                <button
                  onClick={handleGenerateInvoice}
                  disabled={generatingInvoice}
                  className="btn-primary bg-emerald-700 hover:bg-emerald-800"
                >
                  <Receipt className="h-4 w-4" />
                  {generatingInvoice ? 'Generating Invoice...' : 'Generate Invoice'}
                </button>
              )}
            </div>
          )}

          {/* Quotation Cash-Bill Summary */}
          <div className="card p-6">
            <div className="grid grid-cols-1 gap-4 border-b border-slate-200 pb-4 sm:grid-cols-2">
              <div>
                <h3 className="text-lg font-bold text-brand-900">{q.shopName}</h3>
                <p className="text-xs font-semibold uppercase text-slate-500">{q.shopTagline}</p>
                <p className="mt-1 text-xs text-slate-600">{q.shopAddress}</p>
                <p className="text-xs text-slate-600">Contact: {q.shopMobile}</p>
              </div>
              <div className="sm:text-right text-sm">
                <p className="text-xs font-semibold uppercase text-slate-400">Customer Details</p>
                <p className="font-bold text-slate-900">{q.customerName}</p>
                <p className="text-xs text-slate-600">Mobile: {q.customerMobile} | WhatsApp: {q.customerWhatsapp}</p>
                {q.siteName && <p className="text-xs font-medium text-slate-700">Site: {q.siteName}</p>}
                {q.customerAddress && <p className="text-xs text-slate-500">{q.customerAddress}</p>}
              </div>
            </div>

            <div className="mt-5 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2.5">#</th>
                    <th className="px-3 py-2.5">Description</th>
                    <th className="px-3 py-2.5">Measurements / Dimensions</th>
                    <th className="px-3 py-2.5 text-right">Qty / Unit</th>
                    <th className="px-3 py-2.5 text-right">Rate</th>
                    <th className="px-3 py-2.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {q.items.map((item) => (
                    <tr key={item.id}>
                      <td className="px-3 py-3 text-slate-500">{item.serialNo}</td>
                      <td className="px-3 py-3 font-semibold text-slate-900">{item.description}</td>
                      <td className="px-3 py-3 text-xs text-slate-600">
                        {item.measurements?.length > 0 ? (
                          <ul className="space-y-0.5">
                            {item.measurements.map((m) => (
                              <li key={m.id}>
                                {m.label ? `${m.label}: ` : ''}
                                {m.width} × {m.height}
                                {m.pieces > 1 ? ` × ${m.pieces} pcs` : ''} ={' '}
                                <strong>
                                  {m.areaOrQty} {item.unit}
                                </strong>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          item.dimensionsLabel || '-'
                        )}
                      </td>
                      <td className="px-3 py-3 text-right font-medium">
                        {item.totalQuantity} {item.unit}
                      </td>
                      <td className="px-3 py-3 text-right">{formatINR(item.rate)}</td>
                      <td className="px-3 py-3 text-right font-bold text-slate-900">
                        {formatINR(item.finalAmount)}
                        {item.manualOverride && (
                          <span className="block text-[10px] font-normal text-amber-700">Adjusted</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-6 border-t border-slate-200 pt-5 sm:grid-cols-2">
              <div className="text-xs text-slate-600 whitespace-pre-line">
                <p className="mb-1 font-semibold uppercase text-slate-500">Terms &amp; Conditions</p>
                {q.termsAndConditions || '-'}
                {q.notes && (
                  <p className="mt-3">
                    <strong>Notes:</strong> {q.notes}
                  </p>
                )}
              </div>

              <div className="space-y-2 text-sm sm:ml-auto sm:w-72">
                <div className="flex justify-between">
                  <span className="text-slate-600">Subtotal</span>
                  <span className="font-semibold">{formatINR(q.subtotal)}</span>
                </div>
                {Number(q.discountAmount) > 0 && (
                  <div className="flex justify-between text-red-600">
                    <span>Discount (-)</span>
                    <span>-{formatINR(q.discountAmount)}</span>
                  </div>
                )}
                {Number(q.additionalCharges) > 0 && (
                  <div className="flex justify-between">
                    <span>Additional Charges (+)</span>
                    <span>{formatINR(q.additionalCharges)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-brand-900">
                  <span>Grand Total</span>
                  <span>{formatINR(q.grandTotal)}</span>
                </div>
                {Number(q.advanceExpected) > 0 && (
                  <div className="flex justify-between text-xs text-slate-600">
                    <span>Advance Expected</span>
                    <span className="font-semibold">{formatINR(q.advanceExpected)}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* PDF Preview Modal */}
      {pdfUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="flex h-[90vh] w-full max-w-4xl flex-col rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
              <h3 className="text-sm font-bold text-slate-900">PDF Preview — {q?.quotationNumber}</h3>
              <div className="flex items-center gap-2">
                <button onClick={handleDownloadPdf} className="btn-primary py-1.5 text-xs">
                  <Download className="h-3.5 w-3.5" /> Download
                </button>
                <button
                  onClick={() => {
                    URL.revokeObjectURL(pdfUrl);
                    setPdfUrl(null);
                  }}
                  className="text-slate-400 hover:text-slate-700"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            <iframe src={pdfUrl} title="Quotation PDF" className="h-full w-full rounded-b-2xl" />
          </div>
        </div>
      )}

      {/* Rejection Reason Modal */}
      {rejectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-slate-900">Reject Quotation</h3>
            <p className="mt-1 text-xs text-slate-500">
              Rejected quotations are preserved permanently for reporting. Please enter a reason.
            </p>
            <form onSubmit={handleReject} className="mt-4 space-y-4">
              <textarea
                required
                rows={3}
                className="input-field"
                placeholder="Reason for rejection (e.g. Budget mismatch, timeline)"
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
              />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setRejectModal(false)} className="btn-secondary">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={acting}
                  className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
                >
                  Confirm Rejection
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </ShopShell>
  );
}
