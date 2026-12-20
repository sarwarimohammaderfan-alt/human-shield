import { Globe, Info } from 'lucide-react';
import type { LanguageCode } from '../types';
import { SUPPORTED_LANGUAGES } from '../i18n/languages';
import type { TranslationPack } from '../i18n/types';

interface NoticeBannerProps {
  t: TranslationPack;
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
}

export function NoticeBanner({ t, language, onLanguageChange }: NoticeBannerProps) {
  return (
    <div className="bg-slate-900 text-slate-100 border-b border-slate-800">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
        <div className="flex items-start sm:items-center gap-2.5 text-xs sm:text-[13px] leading-snug text-slate-200 max-w-3xl">
          <Info className="w-4 h-4 shrink-0 text-slate-300 mt-0.5 sm:mt-0" aria-hidden="true" />
          <p>{t.noticeBanner}</p>
        </div>

        <label className="inline-flex items-center gap-2 shrink-0 self-start sm:self-center">
          <Globe className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
          <span className="sr-only">{t.languageLabel}</span>
          <select
            value={language}
            onChange={(e) => onLanguageChange(e.target.value as LanguageCode)}
            aria-label={t.languageLabel}
            className="bg-slate-800 text-slate-100 text-xs font-medium border border-slate-700 rounded-md px-2.5 py-1.5 min-h-[34px] focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 cursor-pointer"
          >
            {SUPPORTED_LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.nativeName} — {lang.englishName}
              </option>
            ))}
          </select>
        </label>
      </div>
    </div>
  );
}
