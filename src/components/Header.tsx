import { Download, ShieldCheck, X } from 'lucide-react';
import type { LanguageCode } from '../types';
import type { TranslationPack } from '../i18n/types';
import { PWA_INSTALL_COPY } from '../i18n/pwa';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface HeaderProps {
  t: TranslationPack;
  language: LanguageCode;
  onOpenPricing: () => void;
}

export function Header({ t, language, onOpenPricing }: HeaderProps) {
  const { canInstall, install, dismiss } = usePWAInstall();
  const pwaCopy = PWA_INSTALL_COPY[language];

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Single-line brand wordmark */}
        <a
          href="#top"
          className="inline-flex items-center gap-2 text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
        >
          <ShieldCheck className="w-5 h-5 text-blue-700 shrink-0" aria-hidden="true" />
          <span>{t.brand}</span>
        </a>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
        >
          <a
            href="#check"
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            {t.nav.check}
          </a>
          <a
            href="#evaluation"
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            {t.nav.howItWorks}
          </a>
          <a
            href="#roadmap"
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            {t.nav.roadmap}
          </a>
          <a
            href="#history"
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            {t.nav.history}
          </a>
        </nav>

        {/* Zone 3: Optional dismissible Install App (only on beforeinstallprompt) + Pricing CTA */}
        <div className="flex items-center gap-2 shrink-0">
          {canInstall && (
            <div className="inline-flex items-center rounded-lg border border-slate-300 bg-slate-50 overflow-hidden shrink-0">
              <button
                type="button"
                onClick={() => void install()}
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] text-xs font-medium text-slate-800 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <Download className="w-3.5 h-3.5 text-blue-700 shrink-0" aria-hidden="true" />
                <span>{pwaCopy.installApp}</span>
              </button>
              <button
                type="button"
                onClick={dismiss}
                aria-label={pwaCopy.dismissInstall}
                title={pwaCopy.dismissInstall}
                className="px-1.5 py-2 min-h-[38px] text-slate-400 hover:text-slate-700 hover:bg-slate-100 border-s border-slate-200 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <X className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onOpenPricing}
            className="px-4 py-2 min-h-[40px] text-xs sm:text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
          >
            {t.nav.pricing}
          </button>
        </div>
      </div>
    </header>
  );
}
