/**
 * HUMAN SHIELD — Phase 1 Cloudflare Worker Backend
 *
 * Serves /api/inspect for GET and POST requests while passing all other
 * requests to the static dist assets binding.
 *
 * Privacy & security guarantees:
 * - Accepts only valid public domain hostnames (no localhost, raw IPs, private
 *   ranges, or non-http/https schemes).
 * - Never uploads or stores raw files; accepts only an optional 64-char SHA-256 hex string.
 * - Fetches exclusively from allowlisted public endpoints:
 *   1. https://rdap.org/domain/<encoded-hostname>
 *   2. https://cloudflare-dns.com/dns-query (Accept: application/dns-json)
 * - Validates RDAP redirect targets against private/loopback/IP hosts.
 * - Caches public domain lookup payloads per hostname in the Worker Cache API for 5 minutes.
 */

interface FetcherBinding {
  fetch(request: Request | string): Promise<Response>;
}

export interface WorkerEnv {
  ASSETS: FetcherBinding;
}

interface CfCacheStorage {
  default?: Cache;
}

interface RdapEvent {
  eventAction?: string;
  eventDate?: string;
}

interface RdapEntity {
  roles?: string[];
  vcardArray?: unknown[];
}

interface RdapPayload {
  events?: RdapEvent[];
  status?: string[];
  entities?: RdapEntity[];
}

interface DnsAnswer {
  name?: string;
  type?: number;
  TTL?: number;
  data?: string;
}

interface DnsJsonResponse {
  Status?: number;
  Answer?: DnsAnswer[];
}

export interface RdapSummary {
  available: boolean;
  reason?: 'not_found' | 'unsupported_tld' | 'timeout' | 'unavailable';
  createdAt?: string;
  updatedAt?: string;
  expiresAt?: string;
  ageDays?: number;
  isNewlyRegistered: boolean;
  status: string[];
  registrar?: string;
}

export interface TxtCheckSummary {
  available: boolean;
  present: boolean;
  record?: string;
  policy?: string;
}

export interface DnsSummary {
  available: boolean;
  status?: number;
  a: string[];
  aaaa: string[];
  mx: string[];
  hasMailRecords: boolean;
  privateIpDetected: boolean;
  spf: TxtCheckSummary;
  dmarc: TxtCheckSummary;
}

export interface InspectCoreData {
  domain: string;
  apexDomain: string;
  checkedAt: string;
  rdap: RdapSummary;
  dns: DnsSummary;
  riskSignals: string[];
  unavailableChecks: string[];
}

export interface InspectResponse extends InspectCoreData {
  ok: true;
  cached: boolean;
  fileCheck: {
    hashProvided: boolean;
    sha256?: string;
    rawFileUploaded: false;
  };
  privacyNote: string;
  disclaimer: string;
}

const CACHE_TTL_SECONDS = 300;
const RDAP_TIMEOUT_MS = 3500;
const DOH_TIMEOUT_MS = 3000;
const MAX_POST_BODY_BYTES = 8192;
const MAX_REDIRECT_HOPS = 3;
const MAX_DNS_RECORDS = 10;

const PRIVACY_NOTE =
  'Only the domain name is queried online. Raw files are never uploaded.';
const DISCLAIMER =
  'Automated checks explain risk signals before you act and cannot guarantee 100% security.';

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'ip6-localhost',
  'ip6-loopback',
  'metadata',
  'metadata.google.internal',
  'metadata.goog',
  'instance-data',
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

export function extractApexDomain(hostname: string): string {
  const clean = hostname.toLowerCase().trim().replace(/\.$/, '');
  const labels = clean.split('.').filter(Boolean);
  if (labels.length <= 2) return labels.join('.');
  const lastTwo = `${labels[labels.length - 2]}.${labels[labels.length - 1]}`;
  if (MULTI_PART_SUFFIXES.has(lastTwo) && labels.length >= 3) {
    return `${labels[labels.length - 3]}.${lastTwo}`;
  }
  return lastTwo;
}

const SHA256_REGEX = /^[a-fA-F0-9]{64}$/;
const DNS_LABEL_REGEX = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
const TLD_REGEX = /^(?:[a-z]{2,63}|xn--[a-z0-9-]{2,59})$/;

function jsonResponse(body: unknown, status = 200, extraHeaders?: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      ...extraHeaders,
    },
  });
}

function errorResponse(code: string, message: string, status: number): Response {
  return jsonResponse(
    {
      ok: false,
      error: code,
      message,
      privacyNote: PRIVACY_NOTE,
      disclaimer: DISCLAIMER,
    },
    status,
    { 'Cache-Control': 'no-store' }
  );
}

function parseIpv4Octets(host: string): number[] | null {
  const parts = host.split('.');
  if (parts.length !== 4) return null;
  const nums: number[] = [];
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const n = Number(part);
    if (n < 0 || n > 255) return null;
    nums.push(n);
  }
  return nums;
}

function isPrivateOrReservedIpv4(ip: string): boolean {
  const octets = parseIpv4Octets(ip);
  if (!octets) return false;
  const [a, b, c] = octets;

  // 0.0.0.0/8 (unspecified)
  if (a === 0) return true;
  // 10.0.0.0/8 (RFC1918 private)
  if (a === 10) return true;
  // 100.64.0.0/10 (CGNAT)
  if (a === 100 && b >= 64 && b <= 127) return true;
  // 127.0.0.0/8 (loopback)
  if (a === 127) return true;
  // 169.254.0.0/16 (link-local & cloud metadata)
  if (a === 169 && b === 254) return true;
  // 172.16.0.0/12 (RFC1918 private)
  if (a === 172 && b >= 16 && b <= 31) return true;
  // 192.0.0.0/24 & 192.0.2.0/24 (IETF/TEST-NET-1)
  if (a === 192 && b === 0 && (c === 0 || c === 2)) return true;
  // 192.168.0.0/16 (RFC1918 private)
  if (a === 192 && b === 168) return true;
  // 198.18.0.0/15 (benchmarking) & 198.51.100.0/24 (TEST-NET-2)
  if (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) return true;
  // 203.0.113.0/24 (TEST-NET-3)
  if (a === 203 && b === 0 && c === 113) return true;
  // 224.0.0.0/4 (multicast) & 240.0.0.0/4 (reserved)
  if (a >= 224) return true;

  return false;
}

function isPrivateOrReservedIpv6(rawIp: string): boolean {
  const lower = rawIp.toLowerCase().replace(/^\[|\]$/g, '');
  if (!lower.includes(':')) return false;

  // Unspecified (::) or loopback (::1)
  if (lower === '::' || lower === '::1' || /^0+:0+:0+:0+:0+:0+:0+:[01]$/.test(lower)) {
    return true;
  }

  // IPv4-mapped (::ffff:a.b.c.d or ::ffff:hhll:hhll)
  const v4Mapped = lower.match(/::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/);
  if (v4Mapped && v4Mapped[1]) {
    return isPrivateOrReservedIpv4(v4Mapped[1]);
  }
  const v4MappedHex = lower.match(/::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
  if (v4MappedHex && v4MappedHex[1] && v4MappedHex[2]) {
    const hi = parseInt(v4MappedHex[1], 16);
    const lo = parseInt(v4MappedHex[2], 16);
    const dotted = `${(hi >> 8) & 255}.${hi & 255}.${(lo >> 8) & 255}.${lo & 255}`;
    return isPrivateOrReservedIpv4(dotted);
  }

  // Unique local addresses fc00::/7 (fc.. / fd..)
  if (/^f[cd][0-9a-f]{2}:/.test(lower)) return true;
  // Link-local fe80::/10 (fe80..febf)
  if (/^fe[89ab][0-9a-f]:/.test(lower)) return true;
  // Multicast ff00::/8
  if (/^ff[0-9a-f]{2}:/.test(lower)) return true;
  // Documentation 2001:db8::/32
  if (lower.startsWith('2001:db8:') || lower.startsWith('2001:0db8:')) return true;

  return false;
}

function isRawOrNumericIpHost(host: string): boolean {
  const clean = host.toLowerCase().replace(/^\[|\]$/g, '');

  // Standard dotted IPv4
  if (parseIpv4Octets(clean) !== null) return true;

  // Hex / octal / shortened IPv4 (e.g. 0x7f.0.0.1, 0177.0.0.1, 127.1)
  if (/^(?:0x[0-9a-f]+|0[0-7]*|\d+)(?:\.(?:0x[0-9a-f]+|0[0-7]*|\d+)){1,3}$/.test(clean)) {
    return true;
  }

  // Single integer decimal or hex IP (e.g. 2130706433, 0x7f000001)
  if (/^\d{1,12}$/.test(clean) || /^0x[0-9a-f]{1,10}$/.test(clean)) {
    return true;
  }

  // IPv6 literal
  if (clean.includes(':')) return true;

  return false;
}

export function validatePublicDomainInput(rawInput: string): {
  ok: true;
  domain: string;
} | {
  ok: false;
  code: string;
  message: string;
} {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { ok: false, code: 'missing_domain', message: 'A domain or URL is required.' };
  }
  if (trimmed.length > 2048) {
    return { ok: false, code: 'input_too_long', message: 'Input exceeds maximum length.' };
  }
  if (/[\x00-\x1f\x7f\s]/.test(trimmed)) {
    return { ok: false, code: 'invalid_characters', message: 'Input contains invalid whitespace or control characters.' };
  }

  // Reject any explicit non-http/https scheme (e.g. file:, ftp:, javascript:, data:)
  const schemeMatch = trimmed.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):/);
  const hasExplicitHostScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed);
  if (hasExplicitHostScheme) {
    const scheme = schemeMatch?.[1]?.toLowerCase();
    if (scheme !== 'http' && scheme !== 'https') {
      return {
        ok: false,
        code: 'unsupported_scheme',
        message: 'Only http:// and https:// URLs or plain domain hostnames are accepted.',
      };
    }
  } else if (schemeMatch) {
    // Handles values like "javascript:alert(1)", "data:text/html,...", "mailto:user@example.com", "bitcoin:..."
    // Distinguish from domain:port (e.g. example.com:8080)
    const beforeColon = schemeMatch[1] ?? '';
    if (!beforeColon.includes('.') && beforeColon.toLowerCase() !== 'localhost') {
      return {
        ok: false,
        code: 'unsupported_scheme',
        message: 'Only http:// and https:// URLs or plain domain hostnames are accepted.',
      };
    }
  }

  // Reject userinfo "@" tricks inside the authority section before parsing
  const withoutScheme = hasExplicitHostScheme
    ? trimmed.replace(/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//, '')
    : trimmed;
  const authorityEnd = withoutScheme.search(/[/?#]/);
  const authority = authorityEnd === -1 ? withoutScheme : withoutScheme.slice(0, authorityEnd);
  if (authority.includes('@') || authority.toLowerCase().includes('%40')) {
    return {
      ok: false,
      code: 'userinfo_not_allowed',
      message: 'Embedded userinfo (@) is not accepted for domain lookup.',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(hasExplicitHostScheme ? trimmed : `https://${trimmed}`);
  } catch {
    return { ok: false, code: 'invalid_domain', message: 'Invalid domain or URL format.' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return {
      ok: false,
      code: 'unsupported_scheme',
      message: 'Only http:// and https:// URLs or plain domain hostnames are accepted.',
    };
  }

  if (parsed.username || parsed.password) {
    return {
      ok: false,
      code: 'userinfo_not_allowed',
      message: 'Embedded credentials are not accepted for domain lookup.',
    };
  }

  let host = parsed.hostname.toLowerCase();
  if (host.endsWith('.')) {
    return { ok: false, code: 'invalid_domain', message: 'Trailing-dot hostnames are not accepted.' };
  }

  if (BLOCKED_HOSTNAMES.has(host) || BLOCKED_SUFFIXES.some((s) => host.endsWith(s))) {
    return {
      ok: false,
      code: 'blocked_host',
      message: 'Local, internal, and reserved hostnames are blocked.',
    };
  }

  if (isRawOrNumericIpHost(host)) {
    return {
      ok: false,
      code: 'ip_not_allowed',
      message: 'Raw IPv4, IPv6, and numeric IP addresses are blocked.',
    };
  }

  if (host.length < 4 || host.length > 253) {
    return { ok: false, code: 'invalid_domain', message: 'Hostname length is invalid.' };
  }

  const labels = host.split('.');
  if (labels.length < 2) {
    return { ok: false, code: 'invalid_domain', message: 'A fully qualified public domain name is required.' };
  }

  for (const label of labels) {
    if (!DNS_LABEL_REGEX.test(label)) {
      return { ok: false, code: 'invalid_domain', message: 'Hostname contains invalid DNS label characters.' };
    }
  }

  const tld = labels[labels.length - 1] ?? '';
  if (!TLD_REGEX.test(tld)) {
    return { ok: false, code: 'invalid_tld', message: 'Top-level domain is invalid.' };
  }

  return { ok: true, domain: host };
}

function isSafeRedirectTarget(targetUrl: string): boolean {
  try {
    const u = new URL(targetUrl);
    if (u.protocol !== 'https:') return false;
    const host = u.hostname.toLowerCase();
    if (BLOCKED_HOSTNAMES.has(host) || BLOCKED_SUFFIXES.some((s) => host.endsWith(s))) return false;
    if (isRawOrNumericIpHost(host)) return false;
    if (host.length < 4 || !host.includes('.')) return false;
    return true;
  } catch {
    return false;
  }
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function extractRegistrarName(entities?: RdapEntity[]): string | undefined {
  if (!Array.isArray(entities)) return undefined;
  const registrar = entities.find((e) => Array.isArray(e.roles) && e.roles.includes('registrar'));
  if (!registrar || !Array.isArray(registrar.vcardArray) || !Array.isArray(registrar.vcardArray[1])) {
    return undefined;
  }
  const fields = registrar.vcardArray[1] as unknown[];
  for (const field of fields) {
    if (Array.isArray(field) && field[0] === 'fn' && typeof field[3] === 'string') {
      return field[3].slice(0, 120);
    }
  }
  return undefined;
}

async function fetchRdapInfo(domain: string): Promise<RdapSummary> {
  const initialUrl = `https://rdap.org/domain/${encodeURIComponent(domain)}`;
  let currentUrl = initialUrl;

  try {
    let response: Response | null = null;
    for (let hop = 0; hop <= MAX_REDIRECT_HOPS; hop++) {
      if (!isSafeRedirectTarget(currentUrl)) {
        return { available: false, reason: 'unavailable', isNewlyRegistered: false, status: [] };
      }

      response = await fetchWithTimeout(
        currentUrl,
        {
          method: 'GET',
          headers: { Accept: 'application/rdap+json, application/json' },
          redirect: 'manual',
        },
        RDAP_TIMEOUT_MS
      );

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('Location');
        if (!location) {
          return { available: false, reason: 'unavailable', isNewlyRegistered: false, status: [] };
        }
        currentUrl = new URL(location, currentUrl).toString();
        continue;
      }
      break;
    }

    if (!response) {
      return { available: false, reason: 'unavailable', isNewlyRegistered: false, status: [] };
    }

    if (response.status === 404) {
      return { available: false, reason: 'not_found', isNewlyRegistered: false, status: [] };
    }

    if (response.status === 400 || response.status === 422 || response.status === 501) {
      return { available: false, reason: 'unsupported_tld', isNewlyRegistered: false, status: [] };
    }

    if (!response.ok) {
      return { available: false, reason: 'unavailable', isNewlyRegistered: false, status: [] };
    }

    const data = (await response.json()) as RdapPayload;
    const events = Array.isArray(data.events) ? data.events : [];
    const createdEvent = events.find((e) => e.eventAction?.toLowerCase() === 'registration');
    const updatedEvent = events.find((e) => e.eventAction?.toLowerCase() === 'last changed');
    const expiresEvent = events.find((e) => e.eventAction?.toLowerCase() === 'expiration');

    let ageDays: number | undefined;
    let isNewlyRegistered = false;
    if (createdEvent?.eventDate) {
      const createdMs = Date.parse(createdEvent.eventDate);
      if (Number.isFinite(createdMs)) {
        const diffDays = Math.floor((Date.now() - createdMs) / (1000 * 60 * 60 * 24));
        if (diffDays >= 0) {
          ageDays = diffDays;
          isNewlyRegistered = diffDays < 30;
        }
      }
    }

    const status = Array.isArray(data.status)
      ? data.status.filter((s): s is string => typeof s === 'string').slice(0, 8)
      : [];

    return {
      available: true,
      createdAt: createdEvent?.eventDate,
      updatedAt: updatedEvent?.eventDate,
      expiresAt: expiresEvent?.eventDate,
      ageDays,
      isNewlyRegistered,
      status,
      registrar: extractRegistrarName(data.entities),
    };
  } catch (err) {
    const isTimeout =
      typeof err === 'object' &&
      err !== null &&
      'name' in err &&
      (err as { name?: string }).name === 'AbortError';
    return {
      available: false,
      reason: isTimeout ? 'timeout' : 'unavailable',
      isNewlyRegistered: false,
      status: [],
    };
  }
}

async function queryDohType(domain: string, type: 'A' | 'AAAA' | 'MX' | 'TXT'): Promise<DnsJsonResponse | null> {
  const url = `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(domain)}&type=${type}`;
  try {
    const response = await fetchWithTimeout(
      url,
      {
        method: 'GET',
        headers: { Accept: 'application/dns-json' },
        redirect: 'manual',
      },
      DOH_TIMEOUT_MS
    );
    if (!response.ok) return null;
    return (await response.json()) as DnsJsonResponse;
  } catch {
    return null;
  }
}

function unquoteTxtData(raw: string): string {
  // Cloudflare DoH TXT answers may contain segmented quoted strings: "v=spf1 " "include:..."
  const matches = raw.match(/"((?:\\.|[^"\\])*)"/g);
  if (matches && matches.length > 0) {
    return matches
      .map((seg) => seg.slice(1, -1).replace(/\\"/g, '"').replace(/\\\\/g, '\\'))
      .join('');
  }
  return raw.replace(/^"|"$/g, '').trim();
}

function parseSpfFromTxt(res: DnsJsonResponse | null): TxtCheckSummary {
  if (!res) {
    return { available: false, present: false };
  }
  const records = (res.Answer ?? [])
    .filter((rec) => rec.type === 16 && typeof rec.data === 'string')
    .map((rec) => unquoteTxtData(rec.data!));
  const spf = records.find((txt) => /^v=spf1(?:\s|$)/i.test(txt.trim()));
  if (!spf) {
    return { available: true, present: false };
  }
  return {
    available: true,
    present: true,
    record: spf.trim().slice(0, 220),
  };
}

function parseDmarcFromTxt(res: DnsJsonResponse | null): TxtCheckSummary {
  if (!res) {
    return { available: false, present: false };
  }
  const records = (res.Answer ?? [])
    .filter((rec) => rec.type === 16 && typeof rec.data === 'string')
    .map((rec) => unquoteTxtData(rec.data!));
  const dmarc = records.find((txt) => /^v=DMARC1(?:\s|;|$)/i.test(txt.trim()));
  if (!dmarc) {
    return { available: true, present: false };
  }
  const policyMatch = dmarc.match(/(?:^|;)\s*p\s*=\s*(none|quarantine|reject)\b/i);
  return {
    available: true,
    present: true,
    record: dmarc.trim().slice(0, 220),
    policy: policyMatch?.[1]?.toLowerCase(),
  };
}

async function fetchDnsInfo(domain: string, apexDomain: string): Promise<DnsSummary> {
  const [aRes, aaaaRes, mxRes, spfRes, dmarcRes] = await Promise.all([
    queryDohType(domain, 'A'),
    queryDohType(domain, 'AAAA'),
    queryDohType(domain, 'MX'),
    queryDohType(apexDomain, 'TXT'),
    queryDohType(`_dmarc.${apexDomain}`, 'TXT'),
  ]);

  const spf = parseSpfFromTxt(spfRes);
  const dmarc = parseDmarcFromTxt(dmarcRes);

  if (!aRes && !aaaaRes && !mxRes && !spfRes && !dmarcRes) {
    return {
      available: false,
      a: [],
      aaaa: [],
      mx: [],
      hasMailRecords: false,
      privateIpDetected: false,
      spf,
      dmarc,
    };
  }

  const a = (aRes?.Answer ?? [])
    .filter((rec) => rec.type === 1 && typeof rec.data === 'string')
    .map((rec) => rec.data!.trim())
    .slice(0, MAX_DNS_RECORDS);

  const aaaa = (aaaaRes?.Answer ?? [])
    .filter((rec) => rec.type === 28 && typeof rec.data === 'string')
    .map((rec) => rec.data!.trim())
    .slice(0, MAX_DNS_RECORDS);

  const mx = (mxRes?.Answer ?? [])
    .filter((rec) => rec.type === 15 && typeof rec.data === 'string')
    .map((rec) => rec.data!.trim())
    .slice(0, MAX_DNS_RECORDS);

  const privateIpDetected =
    a.some((ip) => isPrivateOrReservedIpv4(ip)) ||
    aaaa.some((ip) => isPrivateOrReservedIpv6(ip));

  return {
    available: Boolean(aRes || aaaaRes || mxRes),
    status: aRes?.Status ?? aaaaRes?.Status ?? mxRes?.Status,
    a,
    aaaa,
    mx,
    hasMailRecords: mx.length > 0,
    privateIpDetected,
    spf,
    dmarc,
  };
}

function buildRiskSignals(rdap: RdapSummary, dns: DnsSummary): {
  riskSignals: string[];
  unavailableChecks: string[];
} {
  const riskSignals: string[] = [];
  const unavailableChecks: string[] = [];

  if (rdap.isNewlyRegistered) {
    riskSignals.push('rdap_new_domain');
  } else if (!rdap.available) {
    riskSignals.push('rdap_unavailable');
    unavailableChecks.push('rdap');
  }

  if (!dns.available) {
    unavailableChecks.push('dns_a_aaaa_mx');
  } else {
    if (dns.privateIpDetected) {
      riskSignals.push('dns_private_ip');
    }
    if (dns.a.length === 0 && dns.aaaa.length === 0) {
      riskSignals.push('dns_no_address_records');
    }
    if (dns.hasMailRecords) {
      riskSignals.push('dns_mx_present');
    }
  }

  if (!dns.spf.available) {
    unavailableChecks.push('dns_spf');
  } else if (dns.spf.present) {
    riskSignals.push('spf_present');
  } else {
    riskSignals.push('spf_missing');
  }

  if (!dns.dmarc.available) {
    unavailableChecks.push('dns_dmarc');
  } else if (dns.dmarc.present) {
    riskSignals.push('dmarc_present');
    if (dns.dmarc.policy === 'none') {
      riskSignals.push('dmarc_policy_none');
    }
  } else {
    riskSignals.push('dmarc_missing');
  }

  return { riskSignals, unavailableChecks };
}

function getDefaultCache(): Cache | null {
  try {
    const cfCaches = caches as unknown as CfCacheStorage;
    return cfCaches?.default ?? null;
  } catch {
    return null;
  }
}

async function readInspectParams(request: Request): Promise<{
  ok: true;
  domainRaw: string;
  sha256Raw?: string;
} | {
  ok: false;
  response: Response;
}> {
  if (request.method === 'GET') {
    const reqUrl = new URL(request.url);
    const domainRaw = reqUrl.searchParams.get('domain') ?? reqUrl.searchParams.get('url') ?? '';
    const sha256Raw = reqUrl.searchParams.get('sha256') ?? undefined;
    return { ok: true, domainRaw, sha256Raw };
  }

  if (request.method === 'POST') {
    const contentType = (request.headers.get('Content-Type') ?? '').toLowerCase();
    // Explicitly reject file/multipart/binary uploads
    if (!contentType.includes('application/json')) {
      return {
        ok: false,
        response: errorResponse(
          'json_required',
          'Send application/json with a domain name and optional SHA-256 hex string. Raw file uploads are not accepted.',
          415
        ),
      };
    }

    const contentLength = Number(request.headers.get('Content-Length') ?? '0');
    if (Number.isFinite(contentLength) && contentLength > MAX_POST_BODY_BYTES) {
      return {
        ok: false,
        response: errorResponse('payload_too_large', 'Request body is too large.', 413),
      };
    }

    let rawText = '';
    try {
      rawText = await request.text();
    } catch {
      return {
        ok: false,
        response: errorResponse('invalid_body', 'Unable to read request body.', 400),
      };
    }

    if (rawText.length > MAX_POST_BODY_BYTES) {
      return {
        ok: false,
        response: errorResponse('payload_too_large', 'Request body is too large.', 413),
      };
    }

    let body: Record<string, unknown>;
    try {
      const parsed: unknown = JSON.parse(rawText);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return {
          ok: false,
          response: errorResponse('invalid_json', 'JSON object expected.', 400),
        };
      }
      body = parsed as Record<string, unknown>;
    } catch {
      return {
        ok: false,
        response: errorResponse('invalid_json', 'Malformed JSON body.', 400),
      };
    }

    const domainVal = typeof body.domain === 'string'
      ? body.domain
      : typeof body.url === 'string'
      ? body.url
      : '';
    const shaVal = typeof body.sha256 === 'string' ? body.sha256 : undefined;

    return { ok: true, domainRaw: domainVal, sha256Raw: shaVal };
  }

  return {
    ok: false,
    response: errorResponse('method_not_allowed', 'Use GET or POST for /api/inspect.', 405),
  };
}

async function handleInspectRequest(request: Request): Promise<Response> {
  const params = await readInspectParams(request);
  if (!params.ok) return params.response;

  // Validate optional client-computed SHA-256 hex digest (no raw files ever uploaded)
  let cleanSha256: string | undefined;
  if (params.sha256Raw !== undefined && params.sha256Raw.trim() !== '') {
    const candidate = params.sha256Raw.trim().toLowerCase();
    if (!SHA256_REGEX.test(candidate)) {
      return errorResponse(
        'invalid_sha256',
        'Optional sha256 must be a 64-character hexadecimal string.',
        400
      );
    }
    cleanSha256 = candidate;
  }

  const validation = validatePublicDomainInput(params.domainRaw);
  if (!validation.ok) {
    return errorResponse(validation.code, validation.message, 400);
  }

  const domain = validation.domain;
  const cacheKey = new Request(
    `https://cache.human-shield.internal/api/inspect?domain=${encodeURIComponent(domain)}`,
    { method: 'GET' }
  );
  const cache = getDefaultCache();

  let coreData: InspectCoreData | null = null;
  let cached = false;

  if (cache) {
    try {
      const hit = await cache.match(cacheKey);
      if (hit) {
        coreData = (await hit.json()) as InspectCoreData;
        cached = true;
      }
    } catch {
      // Cache read failure should never break live lookup
    }
  }

  if (!coreData) {
    const apexDomain = extractApexDomain(domain);
    const [rdap, dns] = await Promise.all([
      fetchRdapInfo(apexDomain),
      fetchDnsInfo(domain, apexDomain),
    ]);
    const { riskSignals, unavailableChecks } = buildRiskSignals(rdap, dns);
    coreData = {
      domain,
      apexDomain,
      checkedAt: new Date().toISOString(),
      rdap,
      dns,
      riskSignals,
      unavailableChecks,
    };

    if (cache) {
      try {
        const cacheResp = new Response(JSON.stringify(coreData), {
          status: 200,
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': `public, max-age=${CACHE_TTL_SECONDS}`,
          },
        });
        await cache.put(cacheKey, cacheResp);
      } catch {
        // Ignore cache write errors
      }
    }
  }

  const payload: InspectResponse = {
    ok: true,
    ...coreData,
    cached,
    fileCheck: cleanSha256
      ? { hashProvided: true, sha256: cleanSha256, rawFileUploaded: false }
      : { hashProvided: false, rawFileUploaded: false },
    privacyNote: PRIVACY_NOTE,
    disclaimer: DISCLAIMER,
  };

  return jsonResponse(payload, 200, {
    'Cache-Control': cleanSha256 ? 'no-store' : `public, max-age=${CACHE_TTL_SECONDS}`,
  });
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/inspect') {
      return handleInspectRequest(request);
    }

    if (url.pathname.startsWith('/api/')) {
      return errorResponse('not_found', 'API route not found.', 404);
    }

    return env.ASSETS.fetch(request);
  },
};
