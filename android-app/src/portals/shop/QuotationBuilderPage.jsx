import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2, Ruler, Save } from 'lucide-react';
import ShopShell from './ShopShell';
import { shopApi } from '../../api/services';
import { extractErrorMessage } from '../../api/axiosClient';
import { useToast } from '../../context/ToastContext';
import { formatINR } from '../../utils/format';

const createEmptyItem = () => ({
  description: '',
  dimensionsLabel: '',
  unit: 'SFT',
  totalQuantity: '1',
  rate: '0',
  manualOverride: false,
  finalAmount: '0',
  measurements: [{ label: '', width: '', height: '', pieces: 1 }],
});

const todayIso = () => new Date().toISOString().slice(0, 10);

export default function QuotationBuilderPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const [searchParams] = useSearchParams();
  const preselectedCustomerId = searchParams.get('customerId') || '';

  const [customers, setCustomers] = useState([]);
  const [customerQuery, setCustomerQuery] = useState('');
  const [customerId, setCustomerId] = useState(preselectedCustomerId);
  const [quotationDate, setQuotationDate] = useState(todayIso());
  const [validUntil, setValidUntil] = useState('');
  const [discountAmount, setDiscountAmount] = useState('0');
  const [additionalCharges, setAdditionalCharges] = useState('0');
  const [advanceExpected, setAdvanceExpected] = useState('0');
  const [termsAndConditions, setTermsAndConditions] = useState(
    '1. Quotation validity is 15 days.\n2. 50% advance payment required on work confirmation.\n3. Final bill based on actual site measurement.'
  );
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState([createEmptyItem()]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();
  const toast = useToast();

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const paged = await shopApi.searchCustomersPaged({ page: 0, size: 50 });
        let initialCustomers = paged.items || [];
        let targetCustomerId = preselectedCustomerId;

        if (isEdit) {
          const q = await shopApi.getQuotation(id);
          targetCustomerId = String(q.customerId);
          setCustomerId(targetCustomerId);
          setQuotationDate(q.quotationDate);
          setValidUntil(q.validUntil || '');
          setDiscountAmount(String(q.discountAmount || 0));
          setAdditionalCharges(String(q.additionalCharges || 0));
          setAdvanceExpected(String(q.advanceExpected || 0));
          setTermsAndConditions(q.termsAndConditions || '');
          setNotes(q.notes || '');
          setItems(
            q.items.map((it) => ({
              description: it.description,
              dimensionsLabel: it.dimensionsLabel || '',
              unit: it.unit,
              totalQuantity: String(it.totalQuantity),
              rate: String(it.rate),
              manualOverride: it.manualOverride,
              finalAmount: String(it.finalAmount),
              measurements:
                it.measurements && it.measurements.length > 0
                  ? it.measurements.map((m) => ({
                      label: m.label || '',
                      width: String(m.width),
                      height: String(m.height),
                      pieces: m.pieces || 1,
                    }))
                  : [],
            }))
          );
        }

        if (targetCustomerId && !initialCustomers.some((c) => String(c.id) === String(targetCustomerId))) {
          try {
            const hist = await shopApi.getCustomerHistory(targetCustomerId);
            if (hist?.customer) {
              initialCustomers = [hist.customer, ...initialCustomers];
            }
          } catch {
            // Ignore missing preselected customer
          }
        }
        setCustomers(initialCustomers);
      } catch (err) {
        toast.error(extractErrorMessage(err, 'Failed to load quotation form'));
      } finally {
        setLoading(false);
      }
    })();
  }, [id, isEdit]);

  useEffect(() => {
    if (loading) return;
    const timer = setTimeout(async () => {
      try {
        const paged = await shopApi.searchCustomersPaged({
          q: customerQuery.trim() || undefined,
          page: 0,
          size: 50,
        });
        const nextList = paged.items || [];
        setCustomers((prev) => {
          const selected = prev.find((c) => String(c.id) === String(customerId));
          if (selected && !nextList.some((c) => c.id === selected.id)) {
            return [selected, ...nextList];
          }
          return nextList;
        });
      } catch {
        // Ignore transient customer lookup errors
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [customerQuery, loading, customerId]);

  const computeItem = (item) => {
    const validMeasurements = (item.measurements || []).filter(
      (m) => Number(m.width) > 0 && Number(m.height) > 0
    );
    let qty = Number(item.totalQuantity || 0);
    if (validMeasurements.length > 0) {
      qty = validMeasurements.reduce((sum, m) => {
        const pcs = Math.max(1, Number(m.pieces || 1));
        return sum + Number(m.width) * Number(m.height) * pcs;
      }, 0);
    }
    const rate = Number(item.rate || 0);
    const calculated = Math.round(qty * rate * 100) / 100;
    const finalAmt = item.manualOverride ? Number(item.finalAmount || 0) : calculated;
    return { qty: Math.round(qty * 100) / 100, calculated, finalAmt };
  };

  const totals = useMemo(() => {
    const subtotal = items.reduce((sum, it) => sum + computeItem(it).finalAmt, 0);
    const discount = Number(discountAmount || 0);
    const extra = Number(additionalCharges || 0);
    const grandTotal = Math.max(0, subtotal - discount + extra);
    return { subtotal, discount, extra, grandTotal };
  }, [items, discountAmount, additionalCharges]);

  const updateItemField = (index, field, value) => {
    setItems((prev) => prev.map((it, i) => (i === index ? { ...it, [field]: value } : it)));
  };

  const addMeasurement = (itemIndex) => {
    setItems((prev) =>
      prev.map((it, i) =>
        i === itemIndex
          ? { ...it, measurements: [...(it.measurements || []), { label: '', width: '', height: '', pieces: 1 }] }
          : it
      )
    );
  };

  const updateMeasurement = (itemIndex, mIndex, field, value) => {
    setItems((prev) =>
      prev.map((it, i) =>
        i === itemIndex
          ? {
              ...it,
              measurements: it.measurements.map((m, j) => (j === mIndex ? { ...m, [field]: value } : m)),
            }
          : it
      )
    );
  };

  const removeMeasurement = (itemIndex, mIndex) => {
    setItems((prev) =>
      prev.map((it, i) =>
        i === itemIndex
          ? { ...it, measurements: it.measurements.filter((_, j) => j !== mIndex) }
          : it
      )
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!customerId) {
      toast.error('Please select a customer');
      return;
    }

    const payload = {
      customerId: Number(customerId),
      quotationDate,
      validUntil: validUntil || null,
      discountAmount: Number(discountAmount || 0),
      additionalCharges: Number(additionalCharges || 0),
      advanceExpected: Number(advanceExpected || 0),
      termsAndConditions,
      notes,
      items: items.map((it) => {
        const validMeasurements = (it.measurements || [])
          .filter((m) => Number(m.width) > 0 && Number(m.height) > 0)
          .map((m) => ({
            label: m.label || null,
            width: Number(m.width),
            height: Number(m.height),
            pieces: Math.max(1, Number(m.pieces || 1)),
          }));
        const comp = computeItem(it);
        return {
          description: it.description,
          dimensionsLabel: it.dimensionsLabel || null,
          unit: it.unit || 'SFT',
          totalQuantity: validMeasurements.length > 0 ? comp.qty : Number(it.totalQuantity || 1),
          rate: Number(it.rate || 0),
          manualOverride: Boolean(it.manualOverride),
          finalAmount: it.manualOverride ? Number(it.finalAmount || 0) : comp.calculated,
          measurements: validMeasurements,
        };
      }),
    };

    setSaving(true);
    try {
      const saved = isEdit
        ? await shopApi.updateQuotation(id, payload)
        : await shopApi.createQuotation(payload);
      toast.success(isEdit ? 'Quotation updated' : 'Quotation generated!');
      navigate(`/shop/quotations/${saved.id}`);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to save quotation'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ShopShell>
      <div className="mb-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link to="/shop/quotations" className="btn-secondary px-3 py-2">
            <ArrowLeft className="h-4 w-4" /> Back
          </Link>
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              {isEdit ? 'Edit Quotation' : 'New Cash-Bill Quotation'}
            </h2>
            <p className="text-xs text-slate-500">
              Add multiple items &amp; measurements; SFT and totals are computed automatically.
            </p>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="card p-10 text-center text-sm text-slate-500">Loading quotation builder...</div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Customer & Metadata */}
          <div className="card grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="sm:col-span-2">
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-600">Select Customer *</label>
                <Link to="/shop/customers" className="text-xs font-semibold text-brand-700 hover:underline">
                  + Register New Customer
                </Link>
              </div>
              <input
                type="text"
                className="input-field mb-2 text-xs"
                placeholder="Filter customer by name, mobile, or site..."
                value={customerQuery}
                onChange={(e) => setCustomerQuery(e.target.value)}
              />
              <select
                required
                className="input-field"
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
              >
                <option value="">-- Choose Customer --</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.mobile}){c.siteName ? ` — ${c.siteName}` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Quotation Date *</label>
              <input
                type="date"
                required
                className="input-field"
                value={quotationDate}
                onChange={(e) => setQuotationDate(e.target.value)}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Valid Until</label>
              <input
                type="date"
                className="input-field"
                value={validUntil}
                onChange={(e) => setValidUntil(e.target.value)}
              />
            </div>
          </div>

          {/* Items Builder */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Quotation Items ({items.length})</h3>
              <button
                type="button"
                onClick={() => setItems((prev) => [...prev, createEmptyItem()])}
                className="btn-secondary"
              >
                <Plus className="h-4 w-4" /> Add Item
              </button>
            </div>

            {items.map((item, idx) => {
              const comp = computeItem(item);
              const hasMeasurements = item.measurements && item.measurements.length > 0;
              return (
                <div key={idx} className="card p-5">
                  <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-3">
                    <span className="text-sm font-bold text-brand-800">Item #{idx + 1}</span>
                    {items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:underline"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Remove Item
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
                    <div className="lg:col-span-2">
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Product / Work Description *
                      </label>
                      <input
                        required
                        className="input-field"
                        placeholder="e.g. Three Track Partition, Mesh Frames"
                        value={item.description}
                        onChange={(e) => updateItemField(idx, 'description', e.target.value)}
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">Unit *</label>
                      <select
                        className="input-field"
                        value={item.unit}
                        onChange={(e) => updateItemField(idx, 'unit', e.target.value)}
                      >
                        <option value="SFT">SFT</option>
                        <option value="NOS">Nos</option>
                        <option value="RFT">RFT</option>
                        <option value="SET">Set</option>
                        <option value="LS">Lump Sum</option>
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        {hasMeasurements ? 'Total Qty (Auto)' : 'Quantity'}
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        readOnly={item.measurements?.some((m) => Number(m.width) > 0 && Number(m.height) > 0)}
                        className="input-field bg-slate-50 font-semibold"
                        value={
                          item.measurements?.some((m) => Number(m.width) > 0 && Number(m.height) > 0)
                            ? comp.qty
                            : item.totalQuantity
                        }
                        onChange={(e) => updateItemField(idx, 'totalQuantity', e.target.value)}
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">Rate (₹) *</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        required
                        className="input-field"
                        value={item.rate}
                        onChange={(e) => updateItemField(idx, 'rate', e.target.value)}
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">Item Amount</label>
                      <div className="flex h-[38px] items-center justify-end rounded-lg border border-slate-200 bg-brand-50 px-3 text-sm font-bold text-brand-900">
                        {formatINR(comp.finalAmt)}
                      </div>
                    </div>
                  </div>

                  {/* Measurements Section */}
                  <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                        <Ruler className="h-3.5 w-3.5 text-brand-700" />
                        Measurements (Width × Height × Pcs) — Optional for fixed/Nos items
                      </span>
                      <button
                        type="button"
                        onClick={() => addMeasurement(idx)}
                        className="text-xs font-semibold text-brand-700 hover:underline"
                      >
                        + Add Measurement Row
                      </button>
                    </div>

                    {item.measurements?.length > 0 ? (
                      <div className="space-y-2">
                        {item.measurements.map((m, mIdx) => {
                          const area =
                            Number(m.width) > 0 && Number(m.height) > 0
                              ? Math.round(Number(m.width) * Number(m.height) * Math.max(1, Number(m.pieces || 1)) * 100) / 100
                              : 0;
                          return (
                            <div key={mIdx} className="grid grid-cols-2 gap-2 sm:grid-cols-6 items-center">
                              <input
                                className="input-field py-1.5 text-xs sm:col-span-2"
                                placeholder="Label (e.g. Hall / Window 1)"
                                value={m.label}
                                onChange={(e) => updateMeasurement(idx, mIdx, 'label', e.target.value)}
                              />
                              <input
                                type="number"
                                step="0.01"
                                min="0"
                                className="input-field py-1.5 text-xs"
                                placeholder="Width"
                                value={m.width}
                                onChange={(e) => updateMeasurement(idx, mIdx, 'width', e.target.value)}
                              />
                              <input
                                type="number"
                                step="0.01"
                                min="0"
                                className="input-field py-1.5 text-xs"
                                placeholder="Height"
                                value={m.height}
                                onChange={(e) => updateMeasurement(idx, mIdx, 'height', e.target.value)}
                              />
                              <input
                                type="number"
                                min="1"
                                className="input-field py-1.5 text-xs"
                                placeholder="Pcs"
                                value={m.pieces}
                                onChange={(e) => updateMeasurement(idx, mIdx, 'pieces', e.target.value)}
                              />
                              <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-700">
                                <span>= {area} {item.unit}</span>
                                <button
                                  type="button"
                                  onClick={() => removeMeasurement(idx, mIdx)}
                                  className="text-red-500 hover:text-red-700"
                                  title="Remove row"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <input
                          className="input-field py-1.5 text-xs"
                          placeholder="Custom dimensions text (e.g. 57 × 190)"
                          value={item.dimensionsLabel}
                          onChange={(e) => updateItemField(idx, 'dimensionsLabel', e.target.value)}
                        />
                      </div>
                    )}

                    {/* Optional Manual Override */}
                    <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-slate-200 pt-2.5 text-xs">
                      <label className="inline-flex items-center gap-2 font-medium text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={item.manualOverride}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            updateItemField(idx, 'manualOverride', checked);
                            if (checked && Number(item.finalAmount) === 0) {
                              updateItemField(idx, 'finalAmount', String(comp.calculated));
                            }
                          }}
                        />
                        Override / Round Item Amount Manually
                      </label>
                      {item.manualOverride && (
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          className="input-field w-40 py-1 text-xs font-semibold"
                          placeholder="Final ₹ amount"
                          value={item.finalAmount}
                          onChange={(e) => updateItemField(idx, 'finalAmount', e.target.value)}
                        />
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Totals, Charges & Terms */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="card space-y-3 p-5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Terms &amp; Conditions</label>
                <textarea
                  rows={4}
                  className="input-field text-xs"
                  value={termsAndConditions}
                  onChange={(e) => setTermsAndConditions(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Notes</label>
                <textarea
                  rows={2}
                  className="input-field text-xs"
                  placeholder="Optional customer / site remarks"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
            </div>

            <div className="card space-y-3 p-5">
              <div className="flex justify-between text-sm">
                <span className="text-slate-600">Subtotal</span>
                <span className="font-semibold text-slate-900">{formatINR(totals.subtotal)}</span>
              </div>
              <div className="grid grid-cols-2 items-center gap-3">
                <label className="text-xs font-semibold text-slate-600">Discount (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  className="input-field text-right"
                  value={discountAmount}
                  onChange={(e) => setDiscountAmount(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 items-center gap-3">
                <label className="text-xs font-semibold text-slate-600">Additional Charges (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  className="input-field text-right"
                  value={additionalCharges}
                  onChange={(e) => setAdditionalCharges(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 items-center gap-3">
                <label className="text-xs font-semibold text-slate-600">Advance Expected (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  className="input-field text-right"
                  value={advanceExpected}
                  onChange={(e) => setAdvanceExpected(e.target.value)}
                />
              </div>
              <div className="flex items-center justify-between border-t border-slate-200 pt-3 text-base font-bold text-brand-900">
                <span>Grand Total</span>
                <span>{formatINR(totals.grandTotal)}</span>
              </div>

              <button type="submit" disabled={saving} className="btn-primary w-full py-2.5">
                <Save className="h-4 w-4" />
                {saving ? 'Saving Quotation...' : isEdit ? 'Update Quotation' : 'Generate Quotation & PDF'}
              </button>
            </div>
          </div>
        </form>
      )}
    </ShopShell>
  );
}
