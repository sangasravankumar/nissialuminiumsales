import { useEffect, useState } from 'react';
import { MessageCircle, CheckCircle2, XCircle, FileCheck2 } from 'lucide-react';
import ShopShell from './ShopShell';
import EmptyState from '../../components/common/EmptyState';
import Pagination from '../../components/common/Pagination';
import { usePagination } from '../../hooks/usePagination';
import { shopApi } from '../../api/services';
import { extractErrorMessage } from '../../api/axiosClient';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/format';

const REF_TABS = ['', 'QUOTATION', 'INVOICE', 'PAYMENT', 'FEEDBACK'];

export default function WhatsAppLogsPage() {
  const [refType, setRefType] = useState('');
  const [statusInfo, setStatusInfo] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  const pager = usePagination(messages, 10);

  const loadData = async () => {
    setLoading(true);
    try {
      const [cfg, list] = await Promise.all([
        shopApi.getWhatsAppStatus(),
        shopApi.listWhatsAppMessages(refType),
      ]);
      setStatusInfo(cfg);
      setMessages(list);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load WhatsApp logs'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [refType]);

  return (
    <ShopShell>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900 sm:text-xl">WhatsApp Delivery Logs</h2>
          <p className="text-xs text-slate-500 sm:text-sm">
            Track automated WhatsApp Business Cloud API &amp; share-link dispatches.
          </p>
        </div>

        {statusInfo && (
          <div
            className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold ${
              statusInfo.cloudApiEnabled && statusInfo.configured
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-amber-200 bg-amber-50 text-amber-800'
            }`}
          >
            {statusInfo.cloudApiEnabled && statusInfo.configured ? (
              <>
                <CheckCircle2 className="h-4 w-4 shrink-0" /> Cloud API Active ({statusInfo.phoneNumberIdMasked})
              </>
            ) : (
              <>
                <MessageCircle className="h-4 w-4 shrink-0" /> WA Link Fallback Mode
              </>
            )}
          </div>
        )}
      </div>

      <div className="card mb-5 flex flex-wrap gap-1.5 p-3.5 sm:gap-2 sm:p-4">
        {REF_TABS.map((t) => (
          <button
            key={t || 'ALL'}
            onClick={() => {
              setRefType(t);
              pager.setPage(1);
            }}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              refType === t
                ? 'bg-brand-700 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {t || 'ALL'}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="card p-10 text-center text-sm text-slate-500">Loading WhatsApp logs...</div>
      ) : !messages.length ? (
        <EmptyState
          icon={MessageCircle}
          title="No WhatsApp messages logged yet"
          description="Send a quotation, invoice, payment receipt, or feedback link to see delivery records here."
        />
      ) : (
        <div className="card overflow-hidden">
          {/* Mobile Card List */}
          <div className="divide-y divide-slate-200 md:hidden">
            {pager.paginatedItems.map((m) => (
              <div key={m.id} className="p-4 space-y-2 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-bold text-brand-800">{m.referenceType}</span>
                    <p className="text-sm font-semibold text-slate-900">{m.customerName || '-'}</p>
                    <p className="text-slate-500">+{m.recipientNumber} • {formatDate(m.sentAt)}</p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      m.status === 'SENT'
                        ? 'bg-emerald-50 text-emerald-700'
                        : m.status === 'FAILED'
                        ? 'bg-red-50 text-red-700'
                        : 'bg-blue-50 text-blue-700'
                    }`}
                  >
                    {m.status}
                  </span>
                </div>
                <p className="line-clamp-2 rounded-lg bg-slate-50 p-2 text-slate-600">{m.messageBody}</p>
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Customer / Recipient</th>
                  <th className="px-4 py-3">Channel</th>
                  <th className="px-4 py-3">PDF</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Message Preview</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {pager.paginatedItems.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 text-xs text-slate-600">{formatDate(m.sentAt)}</td>
                    <td className="px-4 py-3 text-xs font-semibold text-brand-800">{m.referenceType}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{m.customerName || '-'}</div>
                      <div className="text-xs text-slate-500">+{m.recipientNumber}</div>
                    </td>
                    <td className="px-4 py-3 text-xs font-medium">{m.channel}</td>
                    <td className="px-4 py-3 text-xs">
                      {m.pdfAttached ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                          <FileCheck2 className="h-3.5 w-3.5" /> Attached
                        </span>
                      ) : (
                        <span className="text-slate-400">Text/Link</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {m.status === 'SENT' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3 w-3" /> SENT
                        </span>
                      ) : m.status === 'FAILED' ? (
                        <span
                          className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700"
                          title={m.errorMessage || ''}
                        >
                          <XCircle className="h-3 w-3" /> FAILED
                        </span>
                      ) : (
                        <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                          {m.status}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 max-w-xs truncate text-xs text-slate-600" title={m.messageBody}>
                      {m.messageBody}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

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
      )}
    </ShopShell>
  );
}
