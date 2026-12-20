import {
  CreditCard,
  FileSearch,
  Link2,
  MessageSquareWarning,
  PhoneCall,
  QrCode,
} from 'lucide-react';
import type { CheckType } from '../types';
import type { TranslationPack } from '../i18n/types';

interface CheckerSelectorProps {
  t: TranslationPack;
  activeType: CheckType;
  onSelect: (type: CheckType) => void;
}

const CARD_ORDER: { type: CheckType; Icon: typeof Link2 }[] = [
  { type: 'link', Icon: Link2 },
  { type: 'message', Icon: MessageSquareWarning },
  { type: 'caller', Icon: PhoneCall },
  { type: 'payment', Icon: CreditCard },
  { type: 'qr', Icon: QrCode },
  { type: 'file', Icon: FileSearch },
];

export function CheckerSelector({ t, activeType, onSelect }: CheckerSelectorProps) {
  return (
    <section id="check" className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-6">
      <div className="max-w-2xl mb-6">
        <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">
          {t.selectorTitle}
        </h2>
        <p className="mt-1.5 text-sm sm:text-[15px] text-slate-600 leading-relaxed">
          {t.selectorSubtitle}
        </p>
      </div>

      <div
        role="tablist"
        aria-label={t.selectorTitle}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
      >
        {CARD_ORDER.map(({ type, Icon }) => {
          const isActive = activeType === type;
          const copy = t.cards[type];
          return (
            <button
              key={type}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelect(type)}
              className={`group text-start p-5 rounded-xl border transition-all duration-150 cursor-pointer flex flex-col justify-between min-h-[126px] focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                isActive
                  ? 'bg-white border-blue-700 ring-1 ring-blue-700'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-3 mb-3">
                  <span
                    className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors shrink-0 ${
                      isActive
                        ? 'bg-blue-700 text-white'
                        : 'bg-slate-100 text-slate-700 group-hover:bg-slate-200'
                    }`}
                  >
                    <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
                  </span>
                </div>
                <h3 className="text-[15px] font-semibold text-slate-900 leading-snug">
                  {copy.title}
                </h3>
                <p className="mt-1 text-xs sm:text-[13px] text-slate-600 leading-relaxed">
                  {copy.subtitle}
                </p>
              </div>
              {copy.note && (
                <p className="mt-2.5 pt-2.5 border-t border-slate-100 text-[11px] sm:text-xs text-slate-500 leading-snug">
                  {copy.note}
                </p>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
