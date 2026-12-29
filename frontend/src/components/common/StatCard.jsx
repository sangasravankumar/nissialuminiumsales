export default function StatCard({ title, value, subtitle, icon: Icon, accent = 'blue' }) {
  const accentMap = {
    blue: 'bg-blue-50 text-blue-700 ring-1 ring-blue-100',
    emerald: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100',
    amber: 'bg-amber-50 text-amber-700 ring-1 ring-amber-100',
    red: 'bg-rose-50 text-rose-700 ring-1 ring-rose-100',
    indigo: 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100',
    slate: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200',
  };

  return (
    <div className="card p-4 transition hover:shadow-md sm:p-5">
      <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0">
          <p className="truncate text-[11px] font-bold uppercase tracking-wide text-slate-500">
            {title}
          </p>
          <p className="mt-1.5 truncate text-xl font-extrabold tracking-tight text-slate-900 sm:mt-2 sm:text-2xl">
            {value}
          </p>
          {subtitle && <p className="mt-1 truncate text-xs font-medium text-slate-500">{subtitle}</p>}
        </div>
        {Icon && (
          <div className={`shrink-0 rounded-2xl p-2.5 ${accentMap[accent] || accentMap.blue}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
}
