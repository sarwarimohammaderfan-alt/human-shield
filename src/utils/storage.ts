import type { CheckResult, LanguageCode, PlanId } from '../types';
import { SUPPORTED_LANGUAGES } from '../i18n/languages';

const KEYS = {
  lang: 'human_shield_lang_v1',
  history: 'human_shield_history_v1',
  plan: 'human_shield_plan_v1',
} as const;

const MAX_HISTORY = 40;
const VALID_LANGS = new Set<string>(SUPPORTED_LANGUAGES.map((l) => l.code));
const VALID_PLANS = new Set<string>(['free', 'pro', 'family', 'business']);

export function loadLanguage(): LanguageCode {
  try {
    const saved = window.localStorage.getItem(KEYS.lang);
    if (saved && VALID_LANGS.has(saved)) {
      return saved as LanguageCode;
    }
  } catch {
    // ignore storage errors
  }
  return 'en';
}

export function saveLanguage(lang: LanguageCode): void {
  try {
    window.localStorage.setItem(KEYS.lang, lang);
  } catch {
    // ignore storage errors
  }
}

export function loadPlan(): PlanId {
  try {
    const saved = window.localStorage.getItem(KEYS.plan);
    if (saved && VALID_PLANS.has(saved)) {
      return saved as PlanId;
    }
  } catch {
    // ignore storage errors
  }
  return 'free';
}

export function savePlan(plan: PlanId): void {
  try {
    window.localStorage.setItem(KEYS.plan, plan);
  } catch {
    // ignore storage errors
  }
}

export function loadHistory(): CheckResult[] {
  try {
    const raw = window.localStorage.getItem(KEYS.history);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, MAX_HISTORY) as CheckResult[];
  } catch {
    return [];
  }
}

export function saveHistory(items: CheckResult[]): void {
  try {
    window.localStorage.setItem(KEYS.history, JSON.stringify(items.slice(0, MAX_HISTORY)));
  } catch {
    // ignore storage errors
  }
}
