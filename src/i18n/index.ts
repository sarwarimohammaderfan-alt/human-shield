import type { LanguageCode } from '../types';
import type { TranslationPack } from './types';
import { en } from './packs/en';
import { fa, ar, ur } from './packs/rtl';
import { tr, de, fr, es } from './packs/eu1';
import { pt, it, ru } from './packs/eu2';
import { zh, ja, ko, hi } from './packs/asia';

export const TRANSLATIONS: Record<LanguageCode, TranslationPack> = {
  en,
  fa,
  ar,
  ur,
  tr,
  de,
  fr,
  es,
  pt,
  it,
  ru,
  zh,
  ja,
  ko,
  hi,
};

export function getTranslations(code: LanguageCode): TranslationPack {
  return TRANSLATIONS[code] ?? en;
}

export type { TranslationPack };
export { SUPPORTED_LANGUAGES, RTL_LANGUAGES, getLanguageMeta } from './languages';
