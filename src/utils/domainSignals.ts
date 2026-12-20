import type { ScoreBreakdown, SignalSeverity, TriggeredSignal, VerdictStatus } from '../types';

/**
 * Common multi-part public suffixes (eTLD) for accurate registrable domain (eTLD+1)
 * extraction without shipping a multi-hundred-KB PSL database.
 */
const MULTI_PART_SUFFIXES = new Set([
  'co.uk', 'org.uk', 'gov.uk', 'ac.uk', 'me.uk', 'net.uk', 'ltd.uk', 'plc.uk',
  'com.au', 'net.au', 'org.au', 'gov.au', 'edu.au', 'id.au',
  'co.nz', 'org.nz', 'net.nz', 'gov.nz', 'ac.nz',
  'co.jp', 'or.jp', 'ne.jp', 'go.jp', 'ac.jp', 'gr.jp',
  'co.kr', 'or.kr', 'go.kr', 'ac.kr', 'ne.kr',
  'com.br', 'org.br', 'net.br', 'gov.br', 'edu.br',
  'co.in', 'net.in', 'org.in', 'gov.in', 'ac.in', 'nic.in',
  'com.tr', 'org.tr', 'net.tr', 'gov.tr', 'edu.tr', 'bel.tr',
  'com.mx', 'org.mx', 'net.mx', 'gov.mx', 'edu.mx',
  'com.cn', 'org.cn', 'net.cn', 'gov.cn', 'edu.cn',
  'com.sg', 'org.sg', 'net.sg', 'gov.sg', 'edu.sg',
  'co.za', 'org.za', 'net.za', 'gov.za', 'ac.za',
  'com.ar', 'org.ar', 'gov.ar', 'edu.ar',
  'co.il', 'org.il', 'gov.il', 'ac.il',
  'com.hk', 'org.hk', 'gov.hk', 'edu.hk',
  'com.tw', 'org.tw', 'gov.tw', 'edu.tw',
  'co.id', 'or.id', 'go.id', 'ac.id',
  'co.th', 'or.th', 'go.th', 'ac.th',
  'com.my', 'org.my', 'gov.my', 'edu.my',
  'com.ph', 'org.ph', 'gov.ph', 'edu.ph',
  'com.vn', 'org.vn', 'gov.vn', 'edu.vn',
  'com.eg', 'org.eg', 'gov.eg',
  'com.sa', 'org.sa', 'gov.sa',
  'com.ua', 'org.ua', 'gov.ua',
  'com.pl', 'org.pl', 'gov.pl',
  'co.ir', 'org.ir', 'gov.ir', 'ac.ir', 'net.ir',
  'eu.org',
]);

export interface BrandDefinition {
  key: string;
  aliases: string[];
  officialDomains: string[];
}

export const BRAND_DEFINITIONS: BrandDefinition[] = [
  { key: 'paypal', aliases: ['paypal'], officialDomains: ['paypal.com', 'paypal.me'] },
  { key: 'apple', aliases: ['apple', 'icloud'], officialDomains: ['apple.com', 'icloud.com'] },
  { key: 'microsoft', aliases: ['microsoft', 'office365', 'outlook', 'onedrive'], officialDomains: ['microsoft.com', 'live.com', 'outlook.com', 'office.com', 'microsoftonline.com'] },
  { key: 'google', aliases: ['google', 'gmail', 'youtube'], officialDomains: ['google.com', 'google.co.uk', 'google.de', 'google.fr', 'gmail.com', 'youtube.com', 'gstatic.com'] },
  { key: 'amazon', aliases: ['amazon'], officialDomains: ['amazon.com', 'amazon.co.uk', 'amazon.de', 'amazon.fr', 'amazon.co.jp', 'amazon.ca', 'amazon.in', 'amazon.com.au'] },
  { key: 'netflix', aliases: ['netflix'], officialDomains: ['netflix.com'] },
  { key: 'chase', aliases: ['chase'], officialDomains: ['chase.com'] },
  { key: 'bankofamerica', aliases: ['bankofamerica', 'bofa', 'bank of america'], officialDomains: ['bankofamerica.com', 'bofa.com'] },
  { key: 'hsbc', aliases: ['hsbc'], officialDomains: ['hsbc.com', 'hsbc.co.uk', 'hsbc.com.hk'] },
  { key: 'citibank', aliases: ['citibank', 'citi'], officialDomains: ['citi.com', 'citibank.com'] },
  { key: 'barclays', aliases: ['barclays'], officialDomains: ['barclays.co.uk', 'barclays.com'] },
  { key: 'wellsfargo', aliases: ['wellsfargo', 'wells fargo'], officialDomains: ['wellsfargo.com'] },
  { key: 'stripe', aliases: ['stripe'], officialDomains: ['stripe.com'] },
  { key: 'dhl', aliases: ['dhl'], officialDomains: ['dhl.com', 'dhl.de'] },
  { key: 'fedex', aliases: ['fedex'], officialDomains: ['fedex.com'] },
  { key: 'ups', aliases: ['ups'], officialDomains: ['ups.com'] },
  { key: 'whatsapp', aliases: ['whatsapp'], officialDomains: ['whatsapp.com', 'wa.me'] },
  { key: 'telegram', aliases: ['telegram'], officialDomains: ['telegram.org', 't.me'] },
  { key: 'instagram', aliases: ['instagram'], officialDomains: ['instagram.com'] },
  { key: 'facebook', aliases: ['facebook', 'meta'], officialDomains: ['facebook.com', 'fb.com', 'meta.com'] },
  { key: 'binance', aliases: ['binance'], officialDomains: ['binance.com'] },
  { key: 'coinbase', aliases: ['coinbase'], officialDomains: ['coinbase.com'] },
  { key: 'irs', aliases: ['irs'], officialDomains: ['irs.gov'] },
  { key: 'hmrc', aliases: ['hmrc'], officialDomains: ['gov.uk'] },
  { key: 'github', aliases: ['github'], officialDomains: ['github.com'] },
  { key: 'wikipedia', aliases: ['wikipedia'], officialDomains: ['wikipedia.org'] },
  { key: 'bbc', aliases: ['bbc'], officialDomains: ['bbc.com', 'bbc.co.uk'] },
];

export const OFFICIAL_REGISTRABLE_DOMAINS = new Set<string>([
  ...BRAND_DEFINITIONS.flatMap((b) => b.officialDomains),
  'gov.uk',
  'usa.gov',
  'who.int',
  'un.org',
  'europa.eu',
]);

/**
 * Extracts the registrable domain (eTLD+1) from a normalized lowercase hostname.
 * Examples:
 * - "mail.bank.co.uk" -> "bank.co.uk"
 * - "paypal.com.attacker.xyz" -> "attacker.xyz"
 * - "www.irs.gov" -> "irs.gov"
 * - "www.service.gov.uk" -> "service.gov.uk"
 */
export function extractRegistrableDomain(rawHost: string): string {
  const host = rawHost.toLowerCase().trim().replace(/^\[|\]$/g, '').replace(/\.$/, '');
  if (!host) return '';
  if (host.includes(':') || /^\d{1,3}(?:\.\d{1,3}){3}$/.test(host)) {
    return host;
  }

  const labels = host.split('.').filter(Boolean);
  if (labels.length <= 2) return labels.join('.');

  const lastTwo = `${labels[labels.length - 2]}.${labels[labels.length - 1]}`;
  if (MULTI_PART_SUFFIXES.has(lastTwo) && labels.length >= 3) {
    return `${labels[labels.length - 3]}.${lastTwo}`;
  }
  return lastTwo;
}

export function isOfficialRegistrableDomain(host: string): boolean {
  const registrable = extractRegistrableDomain(host);
  if (!registrable) return false;
  if (OFFICIAL_REGISTRABLE_DOMAINS.has(registrable)) return true;
  if (registrable.endsWith('.gov') || registrable.endsWith('.gov.uk') || registrable.endsWith('.gov.au')) {
    return true;
  }
  return false;
}

export interface HomographDetection {
  kind: 'mixed_script' | 'punycode' | 'idn_non_ascii';
  scripts: string[];
  token: string;
}

/**
 * Detects Punycode (xn--) and mixed-script homographs (Latin mixed with Cyrillic
 * or Greek characters, or Cyrillic/Greek characters inside a dotted domain).
 */
export function detectMixedScriptOrHomograph(
  rawAuthority: string,
  normalizedHost: string
): HomographDetection | null {
  const authorityNoUser = rawAuthority.includes('@')
    ? rawAuthority.slice(rawAuthority.lastIndexOf('@') + 1)
    : rawAuthority;
  const rawHost = (authorityNoUser.startsWith('[')
    ? authorityNoUser
    : authorityNoUser.split(':')[0] ?? ''
  ).toLowerCase();

  // Inspect raw Unicode characters for mixed scripts (Latin + Cyrillic / Greek)
  const hasLatin = /\p{Script=Latin}/u.test(rawHost);
  const hasCyrillic = /\p{Script=Cyrillic}/u.test(rawHost);
  const hasGreek = /\p{Script=Greek}/u.test(rawHost);

  const scripts: string[] = [];
  if (hasLatin) scripts.push('Latin');
  if (hasCyrillic) scripts.push('Cyrillic');
  if (hasGreek) scripts.push('Greek');

  if (hasLatin && (hasCyrillic || hasGreek)) {
    return {
      kind: 'mixed_script',
      scripts,
      token: rawHost,
    };
  }

  // Check explicit Punycode labels (xn--)
  const labels = normalizedHost.toLowerCase().split('.');
  const punyLabel = labels.find((label) => label.startsWith('xn--') || label.includes('xn--'));
  if (punyLabel) {
    return {
      kind: 'punycode',
      scripts: scripts.length > 0 ? scripts : ['Punycode'],
      token: punyLabel,
    };
  }

  // Raw non-ASCII hostname characters (e.g. Cyrillic/Greek letters without xn--)
  if (/[^\x00-\x7f]/.test(rawHost)) {
    return {
      kind: 'idn_non_ascii',
      scripts: scripts.length > 0 ? scripts : ['Non-ASCII'],
      token: rawHost,
    };
  }

  return null;
}

export interface BrandMismatchResult {
  brand: string;
  registrableDomain: string;
  kind: 'subdomain_spoof' | 'sender_mismatch' | 'lookalike_domain';
  detail: string;
}

function aliasMatchesToken(text: string, alias: string): boolean {
  const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, 'i').test(text);
}

function matchesOfficialBrandDomain(registrable: string, brand: BrandDefinition): boolean {
  return brand.officialDomains.some(
    (d) => registrable === d || registrable.endsWith(`.${d}`)
  );
}

/**
 * Flags brand-to-domain mismatches across two vectors:
 * 1. Claimed sender / brand text doesn't match the link's registrable domain (eTLD+1)
 * 2. Brand name appears inside a subdomain or disguised registrable domain
 *    (e.g. paypal.com.attacker.xyz or chase-verify.xyz)
 */
export function detectBrandDomainMismatch(
  normalizedHost: string,
  claimedSender?: string
): BrandMismatchResult | null {
  const registrable = extractRegistrableDomain(normalizedHost);
  if (!registrable) return null;

  const lowerHost = normalizedHost.toLowerCase();
  const hostLabels = lowerHost.split('.').filter(Boolean);
  const regLabelsCount = registrable.split('.').filter(Boolean).length;
  const subdomainPart = hostLabels.slice(0, Math.max(0, hostLabels.length - regLabelsCount)).join('.');
  const regBase = registrable.split('.')[0] ?? '';

  // 1. Check claimed sender / brand name against registrable domain
  if (claimedSender && claimedSender.trim().length >= 2) {
    const senderLower = claimedSender.toLowerCase();
    for (const brand of BRAND_DEFINITIONS) {
      const mentioned = brand.aliases.some((alias) => aliasMatchesToken(senderLower, alias));
      if (mentioned && !matchesOfficialBrandDomain(registrable, brand)) {
        return {
          brand: brand.key,
          registrableDomain: registrable,
          kind: 'sender_mismatch',
          detail: `${brand.key} → ${registrable}`,
        };
      }
    }
  }

  // 2. Check brand name spoofed in subdomain labels (e.g. paypal.com.attacker.xyz)
  if (subdomainPart) {
    for (const brand of BRAND_DEFINITIONS) {
      if (matchesOfficialBrandDomain(registrable, brand)) continue;
      // Avoid noisy generic short match for 'meta' or 'ups' inside unrelated subdomains unless standalone
      const hit = brand.aliases.some((alias) => aliasMatchesToken(subdomainPart, alias));
      if (hit) {
        return {
          brand: brand.key,
          registrableDomain: registrable,
          kind: 'subdomain_spoof',
          detail: `${subdomainPart} → ${registrable}`,
        };
      }
    }
  }

  // 3. Check lookalike registrable domain (e.g. paypal-login.xyz, chase123.com, appleverify.top)
  for (const brand of BRAND_DEFINITIONS) {
    if (matchesOfficialBrandDomain(registrable, brand)) continue;
    for (const alias of brand.aliases) {
      const cleanAlias = alias.replace(/\s+/g, '');
      if (cleanAlias.length < 3 || !regBase.includes(cleanAlias)) continue;
      // Skip unrelated short substring matches like "ups" in "groups" or "meta" in "metadata"
      const isRiskyPattern =
        regBase.includes(`${cleanAlias}-`) ||
        regBase.includes(`-${cleanAlias}`) ||
        regBase.includes(`${cleanAlias}verify`) ||
        regBase.includes(`${cleanAlias}login`) ||
        regBase.includes(`${cleanAlias}secure`) ||
        regBase.includes(`${cleanAlias}support`) ||
        regBase.includes(`${cleanAlias}update`) ||
        regBase.includes(`${cleanAlias}pay`) ||
        regBase.includes(`${cleanAlias}auth`) ||
        regBase.includes(`${cleanAlias}id`) ||
        regBase === cleanAlias ||
        /\d/.test(regBase);
      if (isRiskyPattern) {
        return {
          brand: brand.key,
          registrableDomain: registrable,
          kind: 'lookalike_domain',
          detail: `${brand.key} → ${registrable}`,
        };
      }
    }
  }

  return null;
}

export const DANGEROUS_THRESHOLD = 70;
export const SUSPICIOUS_THRESHOLD = 30;
export const SINGLE_WEAK_CAP = 42;
export const NO_STRONG_COMBO_CAP = 64;

/**
 * Computes a transparent, weighted multi-signal score with clear safety caps:
 * - A single weak signal (e.g. missing SPF/DMARC or URL shortener alone) can
 *   never produce Dangerous (capped <= 42).
 * - Reaching Dangerous (>= 70) requires either a critical signal combined with
 *   risk evidence, a strong signal combined with another risk signal, or 3+
 *   independent signals totaling >= 70.
 */
export function computeWeightedVerdict(
  signals: TriggeredSignal[],
  isOfficialContext: boolean,
  unavailableChecks: string[] = []
): ScoreBreakdown {
  const rawScore = signals.reduce((sum, s) => sum + Math.max(0, s.weight), 0);
  const weakCount = signals.filter((s) => s.severity === 'weak').length;
  const moderateCount = signals.filter((s) => s.severity === 'moderate').length;
  const strongCount = signals.filter((s) => s.severity === 'strong').length;
  const criticalCount = signals.filter((s) => s.severity === 'critical').length;

  let score = rawScore;
  let cappedBy: ScoreBreakdown['cappedBy'];

  // Cap 1: Only a single weak/moderate signal cannot ever escalate to Dangerous
  if (signals.length === 1 && (weakCount === 1 || moderateCount === 1) && score > SINGLE_WEAK_CAP) {
    score = SINGLE_WEAK_CAP;
    cappedBy = 'single_weak_signal';
  }
  // Cap 2: Weak-only signals combined (e.g. missing SPF + DMARC) cannot reach Dangerous
  else if (signals.length > 0 && criticalCount === 0 && strongCount === 0 && moderateCount === 0 && score > SINGLE_WEAK_CAP) {
    score = SINGLE_WEAK_CAP;
    cappedBy = 'single_weak_signal';
  }
  // Cap 3: Even strong/critical alone without corroborating signals stays below Dangerous unless
  // there is a critical combo or >= 2 strong/critical/moderate signals or 3+ total signals.
  else if (
    score >= DANGEROUS_THRESHOLD &&
    !(
      (criticalCount >= 1 && signals.length >= 2) ||
      (strongCount >= 1 && signals.length >= 2) ||
      signals.length >= 3
    )
  ) {
    score = NO_STRONG_COMBO_CAP;
    cappedBy = 'requires_multi_signal';
  }

  score = Math.max(0, Math.min(100, Math.round(score)));

  let verdict: VerdictStatus;
  if (score >= DANGEROUS_THRESHOLD) {
    verdict = 'dangerous';
  } else if (score >= SUSPICIOUS_THRESHOLD) {
    verdict = 'suspicious';
  } else if (isOfficialContext && strongCount === 0 && criticalCount === 0 && moderateCount === 0) {
    verdict = 'verified';
  } else {
    verdict = 'not_yet_verified';
  }

  return {
    score,
    rawScore,
    cappedBy,
    verdict,
    signals,
    unavailableChecks: Array.from(new Set(unavailableChecks)),
  };
}

export function makeSignal(
  id: string,
  severity: SignalSeverity,
  weight: number,
  label: string,
  detail?: string
): TriggeredSignal {
  return detail ? { id, severity, weight, label, detail } : { id, severity, weight, label };
}
