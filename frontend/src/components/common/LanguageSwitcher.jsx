import { useLanguage } from '../../context/LanguageContext';

const LANG_OPTIONS = [
  { code: 'en', label: 'EN', title: 'English' },
  { code: 'te', label: 'తెలుగు', title: 'Telugu' },
  { code: 'hi', label: 'हिन्दी', title: 'Hindi' },
];

export default function LanguageSwitcher({ compact = false }) {
  const { lang, setLang } = useLanguage();

  return (
    <div
      className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5"
      role="group"
      aria-label="Language"
    >
      {LANG_OPTIONS.map((opt) => (
        <button
          key={opt.code}
          type="button"
          title={opt.title}
          onClick={() => setLang(opt.code)}
          className={`rounded-md px-2 py-1 text-[11px] font-bold transition ${
            lang === opt.code
              ? 'bg-brand-700 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          } ${compact ? 'px-1.5 py-0.5 text-[10px]' : ''}`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
