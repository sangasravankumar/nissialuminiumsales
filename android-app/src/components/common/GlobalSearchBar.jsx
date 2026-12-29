import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Users, FileText, Receipt, CreditCard, X } from 'lucide-react';
import { shopApi } from '../../api/services';
import { formatINR } from '../../utils/format';
import { useLanguage } from '../../context/LanguageContext';

export default function GlobalSearchBar() {
  const { t } = useLanguage();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  useEffect(() => {
    if (!query.trim()) {
      setResults(null);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await shopApi.globalSearch(query.trim());
        setResults(res);
        setOpen(true);
      } catch {
        // Ignore transient search errors
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [query]);

  const hasAny =
    results &&
    (results.customers.length > 0 ||
      results.quotations.length > 0 ||
      results.invoices.length > 0 ||
      results.payments.length > 0);

  return (
    <div ref={wrapperRef} className="relative w-full md:w-72 lg:w-80">
      <div className="relative">
        <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-brand-600" />
        <input
          type="text"
          className="w-full rounded-full border border-slate-200 bg-slate-100/90 py-2 pl-10 pr-8 text-xs font-medium text-slate-900 placeholder:text-slate-500 transition focus:border-brand-600 focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand-100"
          placeholder={t('searchPlaceholder')}
          value={query}
          onFocus={() => results && setOpen(true)}
          onChange={(e) => setQuery(e.target.value)}
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setResults(null);
              setOpen(false);
            }}
            className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {open && results && (
        <div className="absolute left-0 right-0 md:left-auto md:right-0 md:w-96 mt-2 max-h-96 overflow-y-auto rounded-xl border border-slate-200 bg-white p-3 shadow-2xl z-50 text-xs">
          {!hasAny ? (
            <p className="py-4 text-center text-slate-500">No matches found for “{results.query}”</p>
          ) : (
            <div className="space-y-3">
              {results.customers.length > 0 && (
                <div>
                  <p className="mb-1 flex items-center gap-1 font-bold uppercase text-slate-400">
                    <Users className="h-3.5 w-3.5" /> Customers
                  </p>
                  {results.customers.map((c) => (
                    <Link
                      key={c.id}
                      to={`/shop/customers/${c.id}`}
                      onClick={() => setOpen(false)}
                      className="block rounded-lg px-2.5 py-2 hover:bg-brand-50"
                    >
                      <span className="font-semibold text-slate-900">{c.name}</span>{' '}
                      <span className="text-slate-500">({c.mobile})</span>
                    </Link>
                  ))}
                </div>
              )}

              {results.quotations.length > 0 && (
                <div>
                  <p className="mb-1 flex items-center gap-1 font-bold uppercase text-slate-400">
                    <FileText className="h-3.5 w-3.5" /> Quotations
                  </p>
                  {results.quotations.map((q) => (
                    <Link
                      key={q.id}
                      to={`/shop/quotations/${q.id}`}
                      onClick={() => setOpen(false)}
                      className="flex justify-between gap-2 rounded-lg px-2.5 py-2 hover:bg-brand-50"
                    >
                      <span className="truncate font-semibold text-brand-700">
                        {q.quotationNumber} • {q.customerName}
                      </span>
                      <span className="shrink-0 font-semibold">{formatINR(q.grandTotal)}</span>
                    </Link>
                  ))}
                </div>
              )}

              {results.invoices.length > 0 && (
                <div>
                  <p className="mb-1 flex items-center gap-1 font-bold uppercase text-slate-400">
                    <Receipt className="h-3.5 w-3.5" /> Invoices
                  </p>
                  {results.invoices.map((i) => (
                    <Link
                      key={i.id}
                      to={`/shop/invoices/${i.id}`}
                      onClick={() => setOpen(false)}
                      className="flex justify-between gap-2 rounded-lg px-2.5 py-2 hover:bg-brand-50"
                    >
                      <span className="truncate font-semibold text-brand-700">
                        {i.invoiceNumber} • {i.customerName}
                      </span>
                      <span className="shrink-0 font-semibold">{formatINR(i.grandTotal)}</span>
                    </Link>
                  ))}
                </div>
              )}

              {results.payments.length > 0 && (
                <div>
                  <p className="mb-1 flex items-center gap-1 font-bold uppercase text-slate-400">
                    <CreditCard className="h-3.5 w-3.5" /> Payments
                  </p>
                  {results.payments.map((p) => (
                    <Link
                      key={p.id}
                      to={`/shop/invoices/${p.invoiceId}`}
                      onClick={() => setOpen(false)}
                      className="flex justify-between gap-2 rounded-lg px-2.5 py-2 hover:bg-brand-50"
                    >
                      <span className="truncate font-semibold text-slate-800">
                        {p.receiptNumber} • {p.customerName}
                      </span>
                      <span className="shrink-0 font-semibold text-emerald-700">{formatINR(p.amount)}</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
