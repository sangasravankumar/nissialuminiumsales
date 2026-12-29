import { Volume2 } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';

export default function SpeakButton({ text, label, className = '' }) {
  const { t, speak } = useLanguage();
  const toast = useToast();

  const handleClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const ok = speak(text);
    if (!ok) {
      toast.error('Voice playback is not supported on this browser');
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      title={t('listen')}
      className={`inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-900 shadow-sm transition active:scale-95 hover:bg-amber-100 ${className}`}
    >
      <Volume2 className="h-4 w-4 shrink-0 text-amber-700" />
      <span>{label || t('listen')}</span>
    </button>
  );
}
