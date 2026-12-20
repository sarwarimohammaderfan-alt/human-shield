import { useEffect } from 'react';
import { Check, Landmark, Mail, X } from 'lucide-react';
import type { LanguageCode, PlanId } from '../types';
import type { TranslationPack } from '../i18n/types';
import { POLICY_COPY } from '../i18n/policies';

interface PricingModalProps {
  t: TranslationPack;
  language: LanguageCode;
  isOpen: boolean;
  selectedPlan: PlanId;
  onSelectPlan: (plan: PlanId) => void;
  onClose: () => void;
}

const PLAN_ORDER: PlanId[] = ['free', 'pro', 'family', 'business'];

export function PricingModal({
  t,
  language,
  isOpen,
  selectedPlan,
  onSelectPlan,
  onClose,
}: PricingModalProps) {
  const policy = POLICY_COPY[language];
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="hs-pricing-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-5xl max-h-[90vh] overflow-y-auto p-6 sm:p-8 shadow-xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-5 border-b border-slate-200">
          <div className="max-w-2xl">
            <h2
              id="hs-pricing-title"
              className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900"
            >
              {t.pricing.title}
            </h2>
            <p className="mt-1 text-sm text-slate-600 leading-relaxed">
              {t.pricing.subtitle}
            </p>
            <p className="mt-2 text-xs text-slate-500">{t.pricing.localNotice}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.pricing.close}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* 4 Plans grid */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
          {PLAN_ORDER.map((planId) => {
            const plan = t.pricing.plans[planId];
            const isSelected = selectedPlan === planId;
            return (
              <div
                key={planId}
                className={`rounded-xl border p-5 flex flex-col justify-between transition-colors ${
                  isSelected
                    ? 'border-blue-700 ring-1 ring-blue-700 bg-blue-50/20'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div>
                  <p className="text-xs text-slate-500 mb-1">{plan.audience}</p>
                  <h3 className="text-base font-semibold text-slate-900 leading-snug">
                    {plan.name}
                  </h3>

                  <div className="mt-4 flex items-baseline gap-1.5">
                    <span className="text-2xl font-bold font-mono tabular-nums text-slate-900">
                      {plan.price}
                    </span>
                    <span className="text-xs text-slate-500">{plan.cadence}</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{plan.limitSummary}</p>

                  <ul className="mt-4 pt-4 border-t border-slate-100 space-y-2 text-xs text-slate-700">
                    {plan.features.map((feat, i) => (
                      <li key={i} className="flex items-start gap-2 leading-snug">
                        <Check
                          className="w-3.5 h-3.5 text-blue-700 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{feat}</span>
                      </li>
                    ))}
                    {planId === 'pro' && (
                      <li className="flex items-start gap-2 leading-snug font-medium text-slate-900">
                        <Mail
                          className="w-3.5 h-3.5 text-blue-700 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{policy.proSupportFeature}</span>
                      </li>
                    )}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectPlan(planId)}
                  className={`mt-5 w-full px-3.5 py-2.5 min-h-[40px] rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? 'bg-slate-900 text-white'
                      : planId === 'pro'
                      ? 'bg-blue-700 hover:bg-blue-800 text-white'
                      : 'border border-slate-300 bg-white hover:bg-slate-50 text-slate-900'
                  }`}
                >
                  {isSelected ? t.pricing.currentPlan : plan.cta}
                </button>
              </div>
            );
          })}
        </div>

        {/* Comparison matrix */}
        <div className="mt-8 pt-6 border-t border-slate-200">
          <h3 className="text-sm font-semibold text-slate-900 mb-3">
            {t.pricing.comparisonTitle}
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse text-xs sm:text-[13px]">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2.5 pe-4 text-start font-medium">
                    {t.pricing.comparisonCols.feature}
                  </th>
                  <th className="py-2.5 px-3 text-start font-medium">
                    {t.pricing.comparisonCols.free}
                  </th>
                  <th className="py-2.5 px-3 text-start font-medium">
                    {t.pricing.comparisonCols.pro}
                  </th>
                  <th className="py-2.5 px-3 text-start font-medium">
                    {t.pricing.comparisonCols.family}
                  </th>
                  <th className="py-2.5 ps-3 text-start font-medium">
                    {t.pricing.comparisonCols.business}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {t.pricing.comparisonRows.map((row, idx) => (
                  <tr key={idx}>
                    <td className="py-2.5 pe-4 font-medium text-slate-900 whitespace-nowrap">
                      {row.label}
                    </td>
                    <td className="py-2.5 px-3">{row.free}</td>
                    <td className="py-2.5 px-3">{row.pro}</td>
                    <td className="py-2.5 px-3">{row.family}</td>
                    <td className="py-2.5 ps-3">{row.business}</td>
                  </tr>
                ))}
                <tr>
                  <td className="py-2.5 pe-4 font-medium text-slate-900 whitespace-nowrap">
                    {policy.supportRowLabel}
                  </td>
                  <td className="py-2.5 px-3">{policy.supportFree}</td>
                  <td className="py-2.5 px-3 font-medium text-slate-900">{policy.supportPro}</td>
                  <td className="py-2.5 px-3">{policy.supportFamily}</td>
                  <td className="py-2.5 ps-3">{policy.supportBusiness}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Official verification & settlement terms */}
        <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 p-4 flex items-start gap-3">
          <Landmark className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="text-xs leading-relaxed text-slate-700">
            <p className="font-semibold text-slate-900 mb-0.5">{policy.settlementHeading}</p>
            <p>{policy.settlementText}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
