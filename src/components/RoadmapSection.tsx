import { Building2, Shield, Users } from 'lucide-react';
import type { TranslationPack } from '../i18n/types';

interface RoadmapSectionProps {
  t: TranslationPack;
  onOpenPricing: () => void;
}

const LEVEL_ICONS = [Shield, Users, Building2];

export function RoadmapSection({ t, onOpenPricing }: RoadmapSectionProps) {
  return (
    <section id="roadmap" className="max-w-6xl mx-auto px-4 sm:px-6 py-14 border-t border-slate-200">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div className="max-w-2xl">
          <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">
            {t.roadmap.title}
          </h2>
          <p className="mt-1.5 text-sm sm:text-[15px] text-slate-600 leading-relaxed">
            {t.roadmap.subtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenPricing}
          className="self-start sm:self-auto text-sm font-medium text-blue-700 hover:text-blue-800 hover:underline underline-offset-4 whitespace-nowrap cursor-pointer"
        >
          {t.footer.openPricing}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
        {t.roadmap.levels.map((lvl, idx) => {
          const Icon = LEVEL_ICONS[idx] ?? Shield;
          return (
            <div
              key={lvl.step}
              className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500 mb-4">
                  <span>{lvl.step}</span>
                  <span aria-hidden="true">·</span>
                  <span className={idx === 0 ? 'font-medium text-emerald-700' : ''}>
                    {lvl.status}
                  </span>
                </div>

                <span className="w-9 h-9 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center mb-4">
                  <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
                </span>

                <h3 className="text-base font-semibold text-slate-900 leading-snug">
                  {lvl.title}
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  {lvl.description}
                </p>
              </div>

              <ul className="mt-5 pt-4 border-t border-slate-100 space-y-2 text-xs sm:text-[13px] text-slate-700 list-disc ps-4">
                {lvl.capabilities.map((cap, cIdx) => (
                  <li key={cIdx} className="leading-snug">
                    {cap}
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </section>
  );
}
