import type { CheckResult, OnlineCheckIntel, RecommendationKey, VerdictStatus } from '../types';
import type { TranslationPack } from '../i18n/types';
import { computeWeightedVerdict, makeSignal } from './domainSignals';

const ONLINE_TIMEOUT_MS = 4500;

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'ip6-localhost',
  'ip6-loopback',
  'metadata',
  'metadata.google.internal',
]);

const BLOCKED_SUFFIXES = [
  '.localhost',
  '.local',
  '.localdomain',
  '.internal',
  '.home.arpa',
  '.arpa',
  '.test',
  '.invalid',
  '.example',
  '.onion',
];

function isIpOrNumericHost(host: string): boolean {
  const clean = host.toLowerCase().replace(/^\[|\]$/g, '');
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(clean)) return true;
  if (/^(?:0x[0-9a-f]+|0[0-7]*|\d+)(?:\.(?:0x[0-9a-f]+|0[0-7]*|\d+)){1,3}$/.test(clean)) return true;
  if (/^\d{1,12}$/.test(clean) || /^0x[0-9a-f]{1,10}$/.test(clean)) return true;
  if (clean.includes(':')) return true;
  return false;
}

/**
 * Extracts a public domain hostname from user input strictly for optional
 * /api/inspect lookup. Returns null for localhost, raw IPs, private suffixes,
 * non-http/https schemes, userinfo (@), or invalid hostnames.
 */
export function extractLookupDomain(rawInput: string): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed || trimmed.length > 2048 || /[\s\x00-\x1f\x7f]/.test(trimmed)) {
    return null;
  }

  const hasExplicitHostScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed);
  if (hasExplicitHostScheme) {
    const scheme = trimmed.split('://')[0]?.toLowerCase();
    if (scheme !== 'http' && scheme !== 'https') return null;
  } else {
    const colonMatch = trimmed.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):/);
    if (colonMatch && !colonMatch[1]?.includes('.')) return null;
  }

  const withoutScheme = hasExplicitHostScheme
    ? trimmed.replace(/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//, '')
    : trimmed;
  const authEnd = withoutScheme.search(/[/?#]/);
  const authority = authEnd === -1 ? withoutScheme : withoutScheme.slice(0, authEnd);
  if (authority.includes('@') || authority.toLowerCase().includes('%40')) {
    return null;
  }

  try {
    const parsed = new URL(hasExplicitHostScheme ? trimmed : `https://${trimmed}`);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    if (parsed.username || parsed.password) return null;

    const host = parsed.hostname.toLowerCase();
    if (host.endsWith('.') || host.length < 4 || host.length > 253) return null;
    if (BLOCKED_HOSTNAMES.has(host) || BLOCKED_SUFFIXES.some((s) => host.endsWith(s))) return null;
    if (isIpOrNumericHost(host)) return null;

    const labels = host.split('.');
    if (labels.length < 2) return null;
    const tld = labels[labels.length - 1] ?? '';
    if (!/^(?:[a-z]{2,63}|xn--[a-z0-9-]{2,59})$/.test(tld)) return null;

    return host;
  } catch {
    return null;
  }
}

export function extractFirstUrlFromMessage(text: string): string | null {
  const match = text.match(/https?:\/\/[^\s]+|www\.[^\s]+|(?<![@a-z0-9.-])(?:xn--)?[a-z0-9.-]+\.[a-z]{2,63}(?:\/[^\s]*)?/i);
  return match?.[0] ?? null;
}

/**
 * Calls the optional Cloudflare Worker /api/inspect endpoint.
 * Never uploads raw files (only accepts domain name + optional SHA-256 hex).
 * Returns null cleanly whenever the backend is unreachable or unavailable
 * so callers fall back seamlessly to local browser checks.
 */
export async function inspectDomainOnline(
  domain: string,
  sha256?: string
): Promise<OnlineCheckIntel | null> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), ONLINE_TIMEOUT_MS);

  try {
    const body: { domain: string; sha256?: string } = { domain };
    if (sha256 && /^[a-fA-F0-9]{64}$/.test(sha256.trim())) {
      body.sha256 = sha256.trim().toLowerCase();
    }

    const response = await fetch('/api/inspect', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!response.ok) return null;
    const contentType = (response.headers.get('Content-Type') ?? '').toLowerCase();
    if (!contentType.includes('application/json')) return null;

    const data = (await response.json()) as {
      ok?: boolean;
      domain?: string;
      apexDomain?: string;
      checkedAt?: string;
      cached?: boolean;
      rdap?: OnlineCheckIntel['rdap'];
      dns?: OnlineCheckIntel['dns'];
      riskSignals?: string[];
      unavailableChecks?: string[];
      privacyNote?: string;
      disclaimer?: string;
    };

    if (!data?.ok || typeof data.domain !== 'string' || !data.rdap || !data.dns) {
      return null;
    }

    return {
      domain: data.domain,
      apexDomain: typeof data.apexDomain === 'string' ? data.apexDomain : undefined,
      checkedAt: data.checkedAt ?? new Date().toISOString(),
      cached: Boolean(data.cached),
      rdap: data.rdap,
      dns: data.dns,
      riskSignals: Array.isArray(data.riskSignals) ? data.riskSignals : [],
      unavailableChecks: Array.isArray(data.unavailableChecks) ? data.unavailableChecks : [],
      privacyNote: data.privacyNote,
      disclaimer: data.disclaimer,
    };
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

function verdictToRec(verdict: VerdictStatus): RecommendationKey {
  switch (verdict) {
    case 'verified':
      return 'rec_verified';
    case 'not_yet_verified':
      return 'rec_not_yet_verified';
    case 'suspicious':
      return 'rec_suspicious';
    case 'dangerous':
      return 'rec_dangerous';
  }
}

function verdictToRiskText(verdict: VerdictStatus, t: TranslationPack): string {
  switch (verdict) {
    case 'verified':
      return t.factorText.riskLow;
    case 'not_yet_verified':
      return t.factorText.riskUnknown;
    case 'suspicious':
      return t.factorText.riskElevated;
    case 'dangerous':
      return t.factorText.riskCritical;
  }
}

export function mergeOnlineIntelIntoResult(
  local: CheckResult,
  intel: OnlineCheckIntel,
  t: TranslationPack
): CheckResult {
  const baseSignals = [...(local.scoreBreakdown?.signals ?? [])];
  const baseUnavailable = (local.scoreBreakdown?.unavailableChecks ?? []).filter(
    (item) => item !== 'online_rdap_dns'
  );
  const unavailableChecks = Array.from(
    new Set([...baseUnavailable, ...(intel.unavailableChecks ?? [])])
  );

  if (intel.rdap.isNewlyRegistered) {
    baseSignals.push(
      makeSignal(
        'rdap_new_domain',
        'moderate',
        34,
        'Domain registered under 30 days ago',
        intel.rdap.ageDays !== undefined ? `${intel.rdap.ageDays}d` : undefined
      )
    );
  }

  if (intel.dns.privateIpDetected) {
    baseSignals.push(
      makeSignal('dns_private_ip', 'strong', 45, 'DNS resolves to private or loopback IP')
    );
  }

  if (intel.dns.available && intel.dns.a.length === 0 && intel.dns.aaaa.length === 0) {
    baseSignals.push(
      makeSignal('dns_no_address_records', 'weak', 15, 'No A/AAAA address records found')
    );
  }

  // Weak email-authentication signals only — never produce Dangerous alone
  if (intel.dns.spf?.available && !intel.dns.spf.present) {
    baseSignals.push(makeSignal('spf_missing', 'weak', 10, 'Missing SPF (v=spf1) TXT record'));
  }
  if (intel.dns.dmarc?.available && !intel.dns.dmarc.present) {
    baseSignals.push(makeSignal('dmarc_missing', 'weak', 10, 'Missing DMARC (v=DMARC1) TXT record'));
  } else if (intel.dns.dmarc?.available && intel.dns.dmarc.policy === 'none') {
    baseSignals.push(makeSignal('dmarc_policy_none', 'weak', 8, 'DMARC policy is p=none'));
  }

  const isOfficialBase = local.verdict === 'verified';
  const mergedBreakdown = computeWeightedVerdict(baseSignals, isOfficialBase, unavailableChecks);
  const nextVerdict: VerdictStatus = mergedBreakdown.verdict;

  return {
    ...local,
    verdict: nextVerdict,
    factors: {
      ...local.factors,
      likelyRisk: verdictToRiskText(nextVerdict, t),
    },
    recommendationKey: verdictToRec(nextVerdict),
    registrableDomain: intel.apexDomain ?? local.registrableDomain,
    scoreBreakdown: mergedBreakdown,
    onlineIntel: intel,
    onlineFallback: false,
  };
}
