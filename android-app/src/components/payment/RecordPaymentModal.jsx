import { useState } from 'react';
import { X, IndianRupee } from 'lucide-react';
import { shopApi } from '../../api/services';
import { extractErrorMessage } from '../../api/axiosClient';
import { useToast } from '../../context/ToastContext';
import { formatINR } from '../../utils/format';

export default function RecordPaymentModal({ invoice, onClose, onSuccess }) {
  const remaining = Number(invoice?.remainingBalance || 0);
  const defaultType = Number(invoice?.amountReceived || 0) === 0 ? 'ADVANCE' : 'PARTIAL';

  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [paymentType, setPaymentType] = useState(defaultType);
  const [paymentMode, setPaymentMode] = useState('UPI');
  const [amount, setAmount] = useState(remaining > 0 ? String(remaining) : '');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const toast = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const saved = await shopApi.recordPayment({
        invoiceId: invoice.id,
        paymentDate,
        paymentType,
        paymentMode,
        amount: Number(amount),
        referenceNumber: referenceNumber.trim() || null,
        notes: notes.trim() || null,
      });
      toast.success(
        saved.invoicePaymentStatus === 'FULLY_PAID'
          ? `Final payment recorded! ${invoice.invoiceNumber} is now FULLY PAID.`
          : `Payment ${saved.paymentNumber} recorded (${saved.receiptNumber})`
      );
      onSuccess(saved);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to record payment'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-[2px] sm:items-center sm:p-4">
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-2xl sm:p-6">
        <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-slate-200 sm:hidden" />
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Record Payment</h3>
            <p className="text-xs text-slate-500">
              {invoice.invoiceNumber} • {invoice.customerName}
            </p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-4 grid grid-cols-3 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-center text-xs">
          <div>
            <p className="text-slate-500">Invoice Total</p>
            <p className="font-bold text-slate-900">{formatINR(invoice.grandTotal)}</p>
          </div>
          <div>
            <p className="text-slate-500">Received</p>
            <p className="font-bold text-emerald-700">{formatINR(invoice.amountReceived)}</p>
          </div>
          <div>
            <p className="text-slate-500">Pending</p>
            <p className="font-bold text-red-700">{formatINR(invoice.remainingBalance)}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Payment Date *</label>
              <input
                type="date"
                required
                className="input-field"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Payment Type *</label>
              <select
                className="input-field"
                value={paymentType}
                onChange={(e) => {
                  const next = e.target.value;
                  setPaymentType(next);
                  if (next === 'FINAL') setAmount(String(remaining));
                }}
              >
                <option value="ADVANCE">Advance Payment</option>
                <option value="PARTIAL">Partial Payment</option>
                <option value="FINAL">Final Payment</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Payment Mode *</label>
              <select
                className="input-field"
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value)}
              >
                <option value="UPI">UPI</option>
                <option value="CASH">Cash</option>
                <option value="BANK_TRANSFER">Bank Transfer</option>
                <option value="OTHER">Other</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Amount (₹) *</label>
              <div className="relative">
                <IndianRupee className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  max={remaining}
                  required
                  className="input-field pl-9 font-bold"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Transaction Reference Number <span className="font-normal text-slate-400">(UTR / Cheque / Ref)</span>
            </label>
            <input
              className="input-field"
              placeholder="e.g. UTR4098123456"
              value={referenceNumber}
              onChange={(e) => setReferenceNumber(e.target.value)}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Notes</label>
            <textarea
              rows={2}
              className="input-field"
              placeholder="Optional payment remarks"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary bg-emerald-700 hover:bg-emerald-800">
              {saving ? 'Saving...' : 'Save Payment & Receipt'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
