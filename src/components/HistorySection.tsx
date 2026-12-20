import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  HelpCircle,
  Search,
  ShieldCheck,
  ShieldX,
  Trash2,
  X,
} from 'lucide-react';
import type { CheckResult, LanguageCode, VerdictStatus } from '../types';
import type { TranslationPack } from '../i18n/types';
import { ACTION_COPY } from '../i18n/actions';

interface HistorySectionProps {
  t: TranslationPack;
  language: LanguageCode;
  items: CheckResult[];
  onReopen: (item: CheckResult) => void;
  onRemove: (id: string) => void;
  onClearAll: () => void;
}

const VERDICT_META: Record<
  VerdictStatus,
  { color: string; activeBg: string; Icon: typeof ShieldCheck }
> = {
  verified: {
    color: 'text-emerald-700',
    activeBg: 'bg-emerald-50 border-emerald-300 text-emerald-800',
    Icon: ShieldCheck,
  },
  not_yet_verified: {
    color: 'text-slate-700',
    activeBg: 'bg-slate-100 border-slate-400 text-slate-900',
    Icon: HelpCircle,
  },
  suspicious: {
    color: 'text-amber-700',
    activeBg: 'bg-amber-50 border-amber-300 text-amber-800',
    Icon: AlertTriangle,
  },
  dangerous: {
    color: 'text-red-700',
    activeBg: 'bg-red-50 border-red-300 text-red-800',
    Icon: ShieldX,
  },
};

const FILTER_ORDER: Array<VerdictStatus | 'all'> = [
  'all',
  'verified',
  'not_yet_verified',
  'suspicious',
  'dangerous',
];

export function HistorySection({
  t,
  language,
  items,
  onReopen,
  onRemove,
  onClearAll,
}: HistorySectionProps) {
  const [query, setQuery] = useState('');
  const [verdictFilter, setVerdictFilter] = useState<VerdictStatus | 'all'>('all');
  const [confirmingClear, setConfirmingClear] = useState(false);
  const actions = ACTION_COPY[language];

  const counts = useMemo(() => {
    const map: Record<VerdictStatus | 'all', number> = {
      all: items.length,
      verified: 0,
      not_yet_verified: 0,
      suspicious: 0,
      dangerous: 0,
    };
    for (const item of items) {
      map[item.verdict] += 1;
    }
    return map;
  }, [items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (verdictFilter !== 'all' && item.verdict !== verdictFilter) return false;
      if (!q) return true;
      return (
        item.inputSummary.toLowerCase().includes(q) ||
        t.cards[item.type].title.toLowerCase().includes(q) ||
        t.verdicts[item.verdict].toLowerCase().includes(q)
      );
    });
  }, [items, query, verdictFilter, t]);

  const handleClearClick = () => {
    if (!confirmingClear) {
      setConfirmingClear(true);
      window.setTimeout(() => setConfirmingClear(false), 3500);
      return;
    }
    setConfirmingClear(false);
    setQuery('');
    setVerdictFilter('all');
    onClearAll();
  };

  return (
    <section
      id="history"
      className="max-w-6xl mx-auto px-4 sm:px-6 py-14 border-t border-slate-200 print:hidden"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">
            {t.history.title}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {t.history.subtitle}
            {items.length > 0 && (
              <>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{items.length}</span>{' '}
                <span>{t.history.recordsCount}</span>
              </>
            )}
          </p>
        </div>

        {items.length > 0 && (
          <button
            type="button"
            onClick={handleClearClick}
            className={`self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
              confirmingClear
                ? 'bg-red-50 border-red-300 text-red-800 hover:bg-red-100'
                : 'bg-white border-slate-300 text-slate-700 hover:text-red-700 hover:border-red-300'
            }`}
          >
            <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{confirmingClear ? actions.confirmClear : actions.clearHistory}</span>
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-start">
          <p className="text-[15px] font-medium text-slate-900">{t.history.emptyTitle}</p>
          <p className="mt-1 text-sm text-slate-600 max-w-xl">{t.history.emptySubtitle}</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {/* Search & Verdict Filter Chips Toolbar */}
          <div className="p-4 border-b border-slate-100 flex flex-col gap-3">
            <div className="relative max-w-md w-full">
              <Search
                className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.history.searchPlaceholder}
                aria-label={t.history.searchPlaceholder}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg ps-9 pe-8 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="absolute end-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <div
              role="group"
              aria-label="Filter history by verdict"
              className="flex flex-wrap items-center gap-2"
            >
              {FILTER_ORDER.map((key) => {
                const isActive = verdictFilter === key;
                const activeClasses =
                  key === 'all'
                    ? 'bg-slate-900 border-slate-900 text-white'
                    : VERDICT_META[key].activeBg;
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setVerdictFilter(key)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] rounded-full text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                      isActive
                        ? activeClasses
                        : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900'
                    }`}
                  >
                    <span>{key === 'all' ? t.history.filterAll : t.verdicts[key]}</span>
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        isActive ? 'opacity-80' : 'text-slate-400'
                      }`}
                    >
                      {counts[key]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Rows */}
          {filtered.length === 0 ? (
            <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-sm text-slate-600">{actions.noMatchingHistory}</p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setVerdictFilter('all');
                }}
                className="self-start sm:self-auto px-3 py-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer whitespace-nowrap"
              >
                {actions.resetFilters}
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {filtered.map((item) => {
                const { color, Icon } = VERDICT_META[item.verdict];
                return (
                  <li
                    key={item.id}
                    className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-0.5">
                        <span className={`inline-flex items-center gap-1 font-semibold ${color}`}>
                          <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>{t.verdicts[item.verdict]}</span>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{t.cards[item.type].title}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {new Date(item.timestamp).toLocaleString([], {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <p className="text-sm text-slate-900 truncate font-mono text-[13px]">
                        {item.inputSummary}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onReopen(item)}
                        className="px-3 py-1.5 min-h-[34px] rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer whitespace-nowrap"
                      >
                        {t.history.reopen}
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemove(item.id)}
                        aria-label={t.history.remove}
                        className="p-2 min-h-[34px] min-w-[34px] rounded-md text-slate-400 hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer flex items-center justify-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
