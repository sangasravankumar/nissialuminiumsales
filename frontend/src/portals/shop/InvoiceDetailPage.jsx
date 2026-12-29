import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Download, Eye, MessageCircle, FileText, CreditCard, CheckCircle2, Star, X } from 'lucide-react';
import ShopShell from './ShopShell';
import StatusBadge from '../../components/common/StatusBadge';
import SpeakButton from '../../components/common/SpeakButton';
import RecordPaymentModal from '../../components/payment/RecordPaymentModal';
import { shopApi } from '../../api/services';
import { extractErrorMessage } from '../../api/axiosClient';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import { formatDate, formatINR } from '../../utils/format';
import { handleWhatsAppDispatchResult } from '../../utils/whatsappDispatch';

export default function InvoiceDetailPage() {
  const { id } = useParams();
  const [inv, setInv] = useState(null);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState(null);
  const [payModalOpen, setPayModalOpen] = useState(false);
  const toast = useToast();
  const { t } = useLanguage();

  const loadInvoice = async () => {
    setLoading(true);
    try {
      const [invData, payData] = await Promise.all([
        shopApi.getInvoice(id),
        shopApi.listInvoicePayments(id),
      ]);
      setInv(invData);
      setPayments(payData);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load invoice'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInvoice();
    return () => {
      if (pdfPreviewUrl) URL.revokeObjectURL(pdfPreviewUrl);
    };
  }, [id]);

  const handlePreviewPdf = async () => {
    try {
      const blob = await shopApi.fetchInvoicePdfBlob(id, false);
      const url = URL.createObjectURL(blob);
      setPdfPreviewUrl(url);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not load PDF preview'));
    }
  };

  const handleDownloadPdf = async () => {
    try {
      const blob = await shopApi.fetchInvoicePdfBlob(id, true);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${inv.invoiceNumber}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not download PDF'));
    }
  };

  const handleShareWhatsApp = async () => {
    try {
      const res = await shopApi.shareInvoiceWhatsApp(id);
      handleWhatsAppDispatchResult(res, toast, 'Invoice');
      loadInvoice();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not prepare WhatsApp message'));
    }
  };

  const handleCompleteWork = async () => {
    try {
      await shopApi.completeInvoiceWork(id);
      toast.success('Work marked as completed');
      loadInvoice();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not mark work completed'));
    }
  };

  const handleSendFeedbackLink = async () => {
    try {
      const res = await shopApi.sendInvoiceFeedbackLink(id);
      handleWhatsAppDispatchResult(res, toast, 'Customer feedback link');
      loadInvoice();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not send feedback link'));
    }
  };

  const handleDownloadReceipt = async (payment) => {
    try {
      const blob = await shopApi.fetchPaymentReceiptPdfBlob(payment.id, true);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${payment.receiptNumber}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not download receipt PDF'));
    }
  };

  const handleSharePaymentWhatsApp = async (payment) => {
    try {
      const res = await shopApi.sharePaymentWhatsApp(payment.id);
      handleWhatsAppDispatchResult(
        res,
        toast,
        res.finalSettlement ? 'Final settlement receipt' : 'Payment confirmation'
      );
      loadInvoice();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not prepare WhatsApp message'));
    }
  };

  return (
    <ShopShell>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link to="/shop/invoices" className="btn-secondary px-3 py-2">
            <ArrowLeft className="h-4 w-4" /> Back
          </Link>
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-xl font-bold text-slate-900">{inv?.invoiceNumber || 'Invoice'}</h2>
              {inv && <StatusBadge status={inv.paymentStatus} />}
            </div>
            {inv && (
              <p className="text-xs text-slate-500">
                Date: {formatDate(inv.invoiceDate)} • Ref Quotation:{' '}
                <Link to={`/shop/quotations/${inv.quotationId}`} className="font-semibold text-brand-700 hover:underline">
                  {inv.quotationNumber}
                </Link>
              </p>
            )}
          </div>
        </div>

        {inv && (
          <div className="flex flex-wrap gap-2">
            <SpeakButton
              text={`${inv.customerName}. Total ${Math.round(Number(inv.grandTotal || 0))} rupees. Received ${Math.round(Number(inv.amountReceived || 0))} rupees. Pending ${Math.round(Number(inv.remainingBalance || 0))} rupees.`}
              label={t('readAmount')}
            />
            {inv.paymentStatus !== 'FULLY_PAID' && Number(inv.remainingBalance) > 0 && (
              <button
                onClick={() => setPayModalOpen(true)}
                className="btn-primary bg-emerald-700 hover:bg-emerald-800"
              >
                <CreditCard className="h-4 w-4" /> {t('addPayment')}
              </button>
            )}
            <Link to={`/shop/quotations/${inv.quotationId}`} className="btn-secondary">
              <FileText className="h-4 w-4" /> {t('navQuotations')}
            </Link>
            <button onClick={handlePreviewPdf} className="btn-secondary">
              <Eye className="h-4 w-4" /> {t('previewPdf')}
            </button>
            <button onClick={handleDownloadPdf} className="btn-secondary">
              <Download className="h-4 w-4" /> {t('downloadPdf')}
            </button>
            <button
              onClick={handleShareWhatsApp}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-emerald-700"
            >
              <MessageCircle className="h-4 w-4" /> {t('sendWhatsApp')}
            </button>
            {!inv.workCompleted && (
              <button onClick={handleCompleteWork} className="btn-secondary">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" /> {t('markWorkDone')}
              </button>
            )}
            {inv.workCompleted && inv.paymentStatus === 'FULLY_PAID' && (
              <button
                onClick={handleSendFeedbackLink}
                className="btn-primary bg-indigo-700 hover:bg-indigo-800"
              >
                <Star className="h-4 w-4" /> {t('sendFeedback')}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Simple Visual Progress Bar */}
      {inv && (
        <div className="mb-5 grid grid-cols-4 gap-1.5 rounded-xl border border-slate-200 bg-white p-2 text-center text-[11px] font-bold sm:gap-2 sm:p-3 sm:text-xs">
          <div className="rounded-lg bg-emerald-50 px-2 py-1.5 text-emerald-800">✅ {t('stepBilled').replace(/^4\.\s*/, '')}</div>
          <div className={`rounded-lg px-2 py-1.5 ${inv.whatsappSentAt ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-500'}`}>
            {inv.whatsappSentAt ? '✅' : '2.'} {t('sendWhatsApp')}
          </div>
          <div className={`rounded-lg px-2 py-1.5 ${inv.workCompleted ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-500'}`}>
            {inv.workCompleted ? '✅' : '3.'} {t('markWorkDone')}
          </div>
          <div className={`rounded-lg px-2 py-1.5 ${inv.paymentStatus === 'FULLY_PAID' ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'}`}>
            {inv.paymentStatus === 'FULLY_PAID' ? '✅' : '⏳'} {t('stepPaid').replace(/^4\.\s*/, '')}
          </div>
        </div>
      )}

      {loading ? (
        <div className="card p-10 text-center text-sm text-slate-500">Loading invoice...</div>
      ) : inv ? (
        <div className="space-y-6">
          {/* Payment Progress Strip */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="card p-4">
              <p className="text-xs font-semibold uppercase text-slate-400">Invoice Total</p>
              <p className="mt-1 text-lg font-bold text-slate-900">{formatINR(inv.grandTotal)}</p>
            </div>
            <div className="card p-4">
              <p className="text-xs font-semibold uppercase text-slate-400">Advance Paid</p>
              <p className="mt-1 text-lg font-bold text-blue-700">{formatINR(inv.advancePayment)}</p>
            </div>
            <div className="card p-4">
              <p className="text-xs font-semibold uppercase text-slate-400">Total Received</p>
              <p className="mt-1 text-lg font-bold text-emerald-700">{formatINR(inv.amountReceived)}</p>
            </div>
            <div className="card p-4">
              <p className="text-xs font-semibold uppercase text-slate-400">Remaining Balance</p>
              <p className={`mt-1 text-lg font-bold ${Number(inv.remainingBalance) === 0 ? 'text-emerald-700' : 'text-red-700'}`}>
                {formatINR(inv.remainingBalance)}
              </p>
            </div>
          </div>

          <div className="card grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
            <div>
              <p className="text-xs font-semibold uppercase text-slate-400">Billed To</p>
              <Link
                to={`/shop/customers/${inv.customerId}`}
                className="mt-1 block text-base font-bold text-brand-700 hover:underline"
              >
                {inv.customerName}
              </Link>
              <p className="text-xs text-slate-600">
                Mobile: {inv.customerMobile} | WhatsApp: {inv.customerWhatsapp}
              </p>
              <p className="mt-1 text-xs text-slate-600">Site: {inv.siteName || '-'}</p>
              <p className="text-xs text-slate-500">{inv.customerAddress || ''}</p>
            </div>
            <div className="sm:text-right">
              <p className="text-xs font-semibold uppercase text-slate-400">Business</p>
              <p className="mt-1 text-base font-bold text-slate-900">{inv.shopName}</p>
              <p className="text-xs text-slate-600">{inv.shopAddress}</p>
              <p className="text-xs text-slate-500">Contact: {inv.shopMobile}</p>
              {inv.whatsappSentAt && (
                <p className="mt-2 text-xs font-medium text-emerald-700">
                  Invoice shared: {formatDate(inv.whatsappSentAt)}
                </p>
              )}
            </div>
          </div>

          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">#</th>
                    <th className="px-4 py-3">Description</th>
                    <th className="px-4 py-3">Measurements</th>
                    <th className="px-4 py-3 text-right">Qty</th>
                    <th className="px-4 py-3 text-right">Rate</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {inv.items.map((item) => (
                    <tr key={item.id}>
                      <td className="px-4 py-3 font-medium">{item.serialNo}</td>
                      <td className="px-4 py-3 font-semibold text-slate-900">{item.description}</td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {item.measurements?.length ? (
                          <ul className="space-y-0.5">
                            {item.measurements.map((m) => (
                              <li key={m.id}>
                                {m.label ? `${m.label}: ` : ''}
                                {m.width} × {m.height}
                                {m.pieces > 1 ? ` × ${m.pieces}` : ''} ={' '}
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
                      <td className="px-4 py-3 text-right">
                        {item.totalQuantity} {item.unit}
                      </td>
                      <td className="px-4 py-3 text-right">{formatINR(item.rate)}</td>
                      <td className="px-4 py-3 text-right font-bold">{formatINR(item.finalAmount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid grid-cols-1 gap-4 border-t border-slate-200 bg-slate-50/70 p-5 sm:grid-cols-2">
              <div className="text-xs text-slate-600 whitespace-pre-line">
                <strong className="mb-1 block uppercase text-slate-700">Terms &amp; Conditions</strong>
                {inv.termsAndConditions || '-'}
                {inv.notes && (
                  <div className="mt-2">
                    <strong>Notes:</strong> {inv.notes}
                  </div>
                )}
              </div>
              <div className="space-y-1.5 text-sm sm:ml-auto sm:w-72">
                <div className="flex justify-between">
                  <span className="text-slate-600">Subtotal</span>
                  <span className="font-semibold">{formatINR(inv.subtotal)}</span>
                </div>
                {Number(inv.discountAmount) > 0 && (
                  <div className="flex justify-between text-red-700">
                    <span>Discount</span>
                    <span>- {formatINR(inv.discountAmount)}</span>
                  </div>
                )}
                {Number(inv.additionalCharges) > 0 && (
                  <div className="flex justify-between">
                    <span>Additional Charges</span>
                    <span>+ {formatINR(inv.additionalCharges)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-slate-300 pt-2 text-base font-bold text-brand-800">
                  <span>Grand Total</span>
                  <span>{formatINR(inv.grandTotal)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Payment History Table */}
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h3 className="text-sm font-bold text-slate-900">
                Payment Transactions ({payments.length})
              </h3>
              {inv.paymentStatus !== 'FULLY_PAID' && Number(inv.remainingBalance) > 0 && (
                <button
                  onClick={() => setPayModalOpen(true)}
                  className="btn-primary bg-emerald-700 px-3 py-1.5 text-xs hover:bg-emerald-800"
                >
                  + Record Payment
                </button>
              )}
            </div>

            {!payments.length ? (
              <div className="p-6 text-center text-xs text-slate-500">
                No payments recorded for this invoice yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Receipt #</th>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3">Mode</th>
                      <th className="px-4 py-3">Ref #</th>
                      <th className="px-4 py-3 text-right">Amount</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {payments.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-semibold text-brand-800">
                          {p.receiptNumber}
                          <div className="text-[11px] font-normal text-slate-500">{p.paymentNumber}</div>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">{formatDate(p.paymentDate)}</td>
                        <td className="px-4 py-3 text-xs font-semibold">{p.paymentType}</td>
                        <td className="px-4 py-3 text-xs text-slate-600">{p.paymentMode.replace('_', ' ')}</td>
                        <td className="px-4 py-3 text-xs text-slate-600">{p.referenceNumber || '-'}</td>
                        <td className="px-4 py-3 text-right font-bold text-emerald-700">
                          {formatINR(p.amount)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex gap-1.5">
                            <button
                              onClick={() => handleDownloadReceipt(p)}
                              className="btn-secondary px-2.5 py-1 text-xs"
                            >
                              <Download className="h-3.5 w-3.5" /> Receipt
                            </button>
                            <button
                              onClick={() => handleSharePaymentWhatsApp(p)}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                            >
                              <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : null}

      {payModalOpen && inv && (
        <RecordPaymentModal
          invoice={inv}
          onClose={() => setPayModalOpen(false)}
          onSuccess={() => {
            setPayModalOpen(false);
            loadInvoice();
          }}
        />
      )}

      {pdfPreviewUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="flex h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
              <h3 className="text-sm font-bold text-slate-900">PDF Preview – {inv?.invoiceNumber}</h3>
              <div className="flex items-center gap-2">
                <button onClick={handleDownloadPdf} className="btn-primary py-1.5 text-xs">
                  <Download className="h-3.5 w-3.5" /> Download
                </button>
                <button
                  onClick={() => {
                    URL.revokeObjectURL(pdfPreviewUrl);
                    setPdfPreviewUrl(null);
                  }}
                  className="text-slate-500 hover:text-slate-800"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            <iframe title="Invoice PDF Preview" src={pdfPreviewUrl} className="flex-1 w-full" />
          </div>
        </div>
      )}
    </ShopShell>
  );
}
