import { useLanguage } from '../../context/LanguageContext';

const STATUS_META = {
  DRAFT: { cls: 'bg-slate-100 text-slate-700 border-slate-200', icon: '📝', key: 'statusDRAFT' },
  SENT: { cls: 'bg-blue-50 text-blue-700 border-blue-200', icon: '📤', key: 'statusSENT' },
  ACCEPTED: { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: '✅', key: 'statusACCEPTED' },
  REJECTED: { cls: 'bg-red-50 text-red-700 border-red-200', icon: '❌', key: 'statusREJECTED' },
  EXPIRED: { cls: 'bg-amber-50 text-amber-700 border-amber-200', icon: '⌛', key: 'statusEXPIRED' },
  ACTIVE: { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: '✅', key: 'statusACTIVE' },
  INACTIVE: { cls: 'bg-red-50 text-red-700 border-red-200', icon: '⛔', key: 'statusINACTIVE' },
  UNPAID: { cls: 'bg-red-50 text-red-700 border-red-200', icon: '🔴', key: 'statusUNPAID' },
  PARTIALLY_PAID: { cls: 'bg-amber-50 text-amber-700 border-amber-200', icon: '⏳', key: 'statusPARTIALLY_PAID' },
  FULLY_PAID: { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: '✅', key: 'statusFULLY_PAID' },
};

export default function StatusBadge({ status }) {
  const { t } = useLanguage() || {};
  const key = String(status || '').toUpperCase();
  const meta = STATUS_META[key];
  const cls = meta?.cls || 'bg-slate-100 text-slate-700 border-slate-200';
  const label = meta && t ? `${meta.icon} ${t(meta.key)}` : key;

  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${cls}`}>
      {label}
    </span>
  );
}
