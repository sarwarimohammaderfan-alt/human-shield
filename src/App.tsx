/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import type { CheckResult, CheckType, LanguageCode, PlanId } from './types';
import { getLanguageMeta, getTranslations } from './i18n';
import { analyzeLink, analyzeMessage } from './utils/analyzer';
import {
  parseShareTargetSearch,
  stripShareTargetParams,
  type SharedTargetPayload,
} from './utils/shareTarget';
import {
  loadHistory,
  loadLanguage,
  loadPlan,
  saveHistory,
  saveLanguage,
  savePlan,
} from './utils/storage';
import { NoticeBanner } from './components/NoticeBanner';
import { Header } from './components/Header';
import { CheckerSelector } from './components/CheckerSelector';
import { CheckerWorkspace } from './components/CheckerWorkspace';
import { EvaluationPanel } from './components/EvaluationPanel';
import { RoadmapSection } from './components/RoadmapSection';
import { HistorySection } from './components/HistorySection';
import { Mail } from 'lucide-react';
import { FEEDBACK_EMAIL, POLICY_COPY } from './i18n/policies';
import { PricingModal } from './components/PricingModal';

export default function App() {
  const [language, setLanguage] = useState<LanguageCode>(() => loadLanguage());
  const [activeType, setActiveType] = useState<CheckType>('link');
  const [currentResult, setCurrentResult] = useState<CheckResult | null>(null);
  const [history, setHistory] = useState<CheckResult[]>(() => loadHistory());
  const [selectedPlan, setSelectedPlan] = useState<PlanId>(() => loadPlan());
  const [isPricingOpen, setIsPricingOpen] = useState(false);
  const [sharedPayload, setSharedPayload] = useState<SharedTargetPayload | null>(null);
  const handledShareRef = useRef(false);

  const langMeta = getLanguageMeta(language);
  const t = getTranslations(language);
  const policy = POLICY_COPY[language];

  useEffect(() => {
    document.documentElement.dir = langMeta.dir;
    document.documentElement.lang = langMeta.code;
    saveLanguage(language);
  }, [langMeta.code, langMeta.dir, language]);

  // Handle Web Share Target launch params safely as plain text once on load
  useEffect(() => {
    if (handledShareRef.current) return;
    handledShareRef.current = true;

    const payload = parseShareTargetSearch(window.location.search);
    if (!payload) return;

    const cleanedUrl = stripShareTargetParams(
      window.location.pathname,
      window.location.search,
      window.location.hash
    );
    window.history.replaceState(null, '', cleanedUrl);

    setActiveType(payload.type);
    setSharedPayload(payload);

    const checkResult =
      payload.type === 'link'
        ? analyzeLink({ url: payload.url, claimedSender: payload.claimedSender }, t, language)
        : analyzeMessage({ sender: payload.sender, text: payload.text }, t, language);

    handleResult(checkResult);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectPlan = (plan: PlanId) => {
    setSelectedPlan(plan);
    savePlan(plan);
  };

  const handleResult = (result: CheckResult) => {
    setCurrentResult(result);
    setHistory((prev) => {
      const next = [result, ...prev.filter((item) => item.id !== result.id)].slice(0, 40);
      saveHistory(next);
      return next;
    });
  };

  const handleReopenHistory = (item: CheckResult) => {
    setActiveType(item.type);
    setCurrentResult(item);
    document.getElementById('evaluation')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const handleRemoveHistory = (id: string) => {
    setHistory((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveHistory(next);
      return next;
    });
    if (currentResult?.id === id) {
      setCurrentResult(null);
    }
  };

  const handleClearHistory = () => {
    setHistory([]);
    saveHistory([]);
  };

  return (
    <div id="top" className="min-h-screen flex flex-col bg-slate-50 text-slate-900 print:bg-white">
      {/* 1. Top notice banner + 15-language selector (auto RTL for fa/ar/ur) */}
      <div className="print:hidden">
        <NoticeBanner t={t} language={language} onLanguageChange={setLanguage} />
      </div>

      {/* Clean 3-zone top bar */}
      <Header
        t={t}
        language={language}
        onOpenPricing={() => setIsPricingOpen(true)}
      />

      <main className="flex-1">
        {/* Focused editorial hero */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 sm:pt-14 pb-4 print:hidden">
          <div className="max-w-3xl">
            <p className="text-xs sm:text-[13px] font-medium text-blue-700 mb-3">
              {t.hero.kicker}
            </p>
            <h1 className="text-[clamp(1.9rem,3.6vw,2.9rem)] font-bold tracking-tight text-slate-900 leading-[1.14]">
              {t.hero.title}
            </h1>
            <p className="mt-4 text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
              {t.hero.subtitle}
            </p>
            <p className="mt-3 text-xs text-slate-500">
              {t.hero.localPrivacyNote}
            </p>
          </div>
        </section>

        {/* 2. "What do you want to check?" exact 6-card selector */}
        <div className="print:hidden">
          <CheckerSelector
            t={t}
            activeType={activeType}
            onSelect={(type) => {
              setActiveType(type);
              setCurrentResult(null);
            }}
          />
        </div>

        {/* Active checker workspace + 3. 4-factor evaluation panel + 4. Verdict badge */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-14 print:max-w-full print:px-0 print:pb-0">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch print:block">
            <div className="lg:col-span-7 print:hidden">
              <CheckerWorkspace
                t={t}
                language={language}
                activeType={activeType}
                sharedPayload={sharedPayload}
                onResult={handleResult}
                onClearResult={() => setCurrentResult(null)}
              />
            </div>
            <div className="lg:col-span-5 print:w-full">
              <EvaluationPanel t={t} language={language} result={currentResult} />
            </div>
          </div>
        </section>

        {/* 5. Three-level roadmap section */}
        <div className="print:hidden">
          <RoadmapSection t={t} onOpenPricing={() => setIsPricingOpen(true)} />
        </div>

        {/* Local check history backed by localStorage */}
        <HistorySection
          t={t}
          language={language}
          items={history}
          onReopen={handleReopenHistory}
          onRemove={handleRemoveHistory}
          onClearAll={handleClearHistory}
        />
      </main>

      {/* Quiet footer */}
      <footer className="border-t border-slate-200 bg-white mt-auto print:hidden">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row sm:items-start justify-between gap-6 text-xs text-slate-500">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-slate-700 font-medium">{t.brand}</p>
            <p>{t.footer.disclaimer}</p>
            <p>{t.footer.localStorageNote}</p>
            <p className="text-slate-600">{policy.settlementText}</p>
          </div>
          <div className="flex flex-col sm:items-end gap-2.5 shrink-0">
            <a
              href={`mailto:${FEEDBACK_EMAIL}?subject=HUMAN%20SHIELD%20Feedback`}
              className="inline-flex items-center gap-1.5 text-slate-800 hover:text-blue-700 font-medium hover:underline underline-offset-4 whitespace-nowrap"
            >
              <Mail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{policy.feedbackEmailLabel}</span>
            </a>
            <p className="text-[11px] text-slate-500">{policy.feedbackEmailNote}</p>
            <div className="flex items-center gap-5 pt-1">
              <button
                type="button"
                onClick={() => setIsPricingOpen(true)}
                className="text-slate-700 hover:text-slate-900 hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
              >
                {t.footer.openPricing}
              </button>
              <a
                href="#top"
                className="text-slate-700 hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap"
              >
                {t.footer.backToTop}
              </a>
            </div>
          </div>
        </div>
      </footer>

      {/* Pricing modal backed by localStorage */}
      <PricingModal
        t={t}
        language={language}
        isOpen={isPricingOpen}
        selectedPlan={selectedPlan}
        onSelectPlan={handleSelectPlan}
        onClose={() => setIsPricingOpen(false)}
      />
    </div>
  );
}
