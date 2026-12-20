import type {
  CallerInput,
  CheckResult,
  FileInput,
  LanguageCode,
  LinkInput,
  MessageInput,
  PaymentInput,
  QrInput,
  ReasonEntry,
  RecommendationKey,
  TriggeredSignal,
  VerdictStatus,
} from '../types';
import type { TranslationPack } from '../i18n/types';
import { URL_SIGNAL_NOTES } from '../i18n/urlNotes';
import {
  computeWeightedVerdict,
  detectBrandDomainMismatch,
  detectMixedScriptOrHomograph,
  extractRegistrableDomain,
  isOfficialRegistrableDomain,
  makeSignal,
} from './domainSignals';

const URL_SHORTENERS = new Set([
  'bit.ly', 'bit.do', 'tinyurl.com', 't.co', 't.ly', 'goo.gl', 'ow.ly',
  'is.gd', 'v.gd', 'buff.ly', 'cutt.ly', 'rb.gy', 'shorturl.at', 'short.io',
  'tiny.cc', 'rebrand.ly', 'bl.ink', 'lnkd.in', 'youtu.be', 'amzn.to',
  'fb.me', 's.id', 'soo.gd', 'cli.gs', 'qr.ae', 'trib.al', 'dub.sh',
  'shorte.st', 'adf.ly', 'linktr.ee', 'x.co',
]);

const SUSPICIOUS_TLDS = new Set([
  'xyz', 'top', 'zip', 'mov', 'click', 'link', 'gq', 'tk', 'ml', 'cf', 'ga',
  'icu', 'cam', 'cfd', 'sbs', 'rest', 'monster', 'support', 'buzz', 'quest',
  'work', 'loan',
]);

const HIGH_RISK_FILE_EXTS = new Set([
  'exe', 'scr', 'bat', 'cmd', 'msi', 'ps1', 'vbs', 'js', 'jse', 'wsf',
  'hta', 'pif', 'com', 'jar', 'apk', 'ipa', 'dmg', 'pkg', 'sh', 'dll', 'reg', 'lnk',
]);

const MACRO_FILE_EXTS = new Set(['docm', 'xlsm', 'pptm', 'dotm', 'xltm', 'potm', 'xlsb']);
const ARCHIVE_FILE_EXTS = new Set(['zip', 'rar', '7z', 'tar', 'gz', 'iso', 'img', 'cab']);
const SAFE_DOC_EXTS = new Set([
  'pdf', 'txt', 'csv', 'jpg', 'jpeg', 'png', 'webp', 'gif', 'svg', 'mp3', 'mp4',
  'wav', 'docx', 'xlsx', 'pptx', 'odt', 'rtf', 'json', 'md', 'doc', 'xls', 'ppt',
]);

// Reusable multilingual social-engineering patterns
const OTP_REGEX = /\b(otp|one-time|verification code|security code|6-digit|pin code|2fa code|passcode|mfa code|کد تایید|کد یکبار|رمز التحقق|کوڈ|验证码|認証コード|인증번호|कोड)\b/i;
const SEED_PHRASE_REGEX = /\b(seed phrase|recovery phrase|mnemonic|12-word|24-word|private key|secret phrase|عبارت بازیابی|عبارة الاسترداد|ریکوری فریز|助记词|シードフレーズ|시드 구문|सीड वाक्यांश)\b/i;
const URGENCY_REGEX = /\b(urgent|immediately|within 24|24 hours|final notice|act now|suspended|locked|frozen|expires today|last chance|legal action|arrest|warrant|minutes|secret|do not tell|confidential|فوری|مسدود|تهدید|عاجل|فورا|acil|sofort|dringend|urgente|срочно|立即|至急|긴급|तुरंत)\b/i;
const MONEY_REGEX = /\b(transfer|wire|payment|fee|customs fee|tax due|refund|invoice|overdue|deposit|bank account|iban|پرداخت|حواله|تحويل|ادائیگی|ödeme|überweisung|virement|pago|платёж|转账|振込|송금|भुगतान)\b/i;
const CREDS_REGEX = /\b(password|login|sign in|card number|cvv|ssn|passport|verify your account|update billing|reset your password|remote access|anydesk|teamviewer|رمز عبور|كلمة المرور|پاس ورڈ|şifre|passwort|mot de passe|contraseña|пароль|密码|パスワード|비밀번호|पासवर्ड)\b/i;
const IRREVERSIBLE_PAY_REGEX = /\b(gift card|itunes card|steam card|google play card|bitcoin|btc|usdt|crypto|western union|moneygram|wire transfer|گیفت کارت|بطاقة هدايا|گفٹ کارڈ|hediye|geschenkkarte|carte cadeau|tarjeta regalo|крипт|礼品卡|ギフトカード|기프트카드|गिफ्ट कार्ड)\b/i;
const PRIZE_THREAT_REGEX = /\b(congratulations|you won|winner|lottery|prize|arrest|warrant|court summons|police|tax penalty|جایزه|فزت|انعام|gewonnen|gagné|ganaste|выиграли|中奖|当選|당첨|इनाम)\b/i;

function makeId(): string {
  return `hs_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function getRecommendationKey(verdict: VerdictStatus): RecommendationKey {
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

function getRiskFactorText(verdict: VerdictStatus, t: TranslationPack): string {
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

function normalizeUrl(raw: string): URL | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed)) {
      return new URL(trimmed);
    }
    return new URL(`https://${trimmed}`);
  } catch {
    return null;
  }
}

function detectRawIpKind(host: string): 'IPv4' | 'IPv6' | 'Numeric IP' | null {
  const clean = host.replace(/^\[|\]$/g, '');
  const ipv4Match = clean.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const octets = ipv4Match.slice(1).map((n) => Number(n));
    if (octets.every((n) => n >= 0 && n <= 255)) return 'IPv4';
  }
  if (/^(0x[0-9a-f]+|0[0-7]*|\d+)(\.(0x[0-9a-f]+|0[0-7]*|\d+)){1,3}$/i.test(clean) && !/^[a-z]/i.test(clean)) {
    return 'IPv4';
  }
  if (/^\d{8,10}$/.test(clean) || /^0x[0-9a-f]{7,8}$/i.test(clean)) {
    return 'Numeric IP';
  }
  if (clean.includes(':') && /^[0-9a-fA-F:.]+$/.test(clean)) {
    return 'IPv6';
  }
  return null;
}

function isIpHost(host: string): boolean {
  return detectRawIpKind(host) !== null;
}

function extractAuthorityPart(rawUrl: string): string {
  const withoutScheme = rawUrl.trim().replace(/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//, '');
  const endIdx = withoutScheme.search(/[/?#]/);
  return endIdx === -1 ? withoutScheme : withoutScheme.slice(0, endIdx);
}

function detectUserinfoTrick(rawUrl: string, parsed: URL): { decoyPrefix: string } | null {
  const authority = extractAuthorityPart(rawUrl);
  const rawAtIndex = authority.lastIndexOf('@');
  const encodedAtIndex = authority.toLowerCase().lastIndexOf('%40');

  if (parsed.username || parsed.password) {
    const decoy = parsed.password ? `${parsed.username}:${parsed.password}` : parsed.username;
    return { decoyPrefix: decoy || authority.slice(0, Math.max(0, rawAtIndex)) };
  }
  if (rawAtIndex !== -1) {
    return { decoyPrefix: authority.slice(0, rawAtIndex) };
  }
  if (encodedAtIndex !== -1) {
    return { decoyPrefix: authority.slice(0, encodedAtIndex) };
  }
  return null;
}

function getTld(host: string): string {
  const parts = host.toLowerCase().split('.').filter(Boolean);
  return parts.length > 1 ? parts[parts.length - 1] ?? '' : '';
}

interface UrlInspectionOutput {
  parsed: URL | null;
  registrableDomain: string;
  isOfficial: boolean;
  isShortener: boolean;
  userinfoDecoy: string | null;
  rawIpKind: 'IPv4' | 'IPv6' | 'Numeric IP' | null;
  signals: TriggeredSignal[];
  reasons: ReasonEntry[];
  details: { label: string; value: string }[];
}

function inspectUrlSignals(rawUrl: string, claimedSender?: string): UrlInspectionOutput {
  const signals: TriggeredSignal[] = [];
  const reasons: ReasonEntry[] = [];
  const details: { label: string; value: string }[] = [];

  const trimmed = rawUrl.trim();
  const hasExplicitScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed);
  const authority = extractAuthorityPart(trimmed);
  const parsed = normalizeUrl(trimmed);

  if (!parsed || (!parsed.hostname.includes('.') && !isIpHost(parsed.hostname))) {
    return {
      parsed: null,
      registrableDomain: '',
      isOfficial: false,
      isShortener: false,
      userinfoDecoy: null,
      rawIpKind: null,
      signals: [makeSignal('url_invalid', 'weak', 20, 'Invalid or incomplete URL')],
      reasons: [{ code: 'url_invalid' }],
      details: [{ label: 'Input', value: trimmed.slice(0, 80) }],
    };
  }

  const host = parsed.hostname.toLowerCase();
  const protocol = parsed.protocol;
  const rawIpKind = detectRawIpKind(host);
  const registrableDomain = rawIpKind ? host : extractRegistrableDomain(host);
  const tld = rawIpKind ? '' : getTld(host);
  const userinfo = detectUserinfoTrick(trimmed, parsed);
  const homograph = detectMixedScriptOrHomograph(authority, host);
  const isShortener = !rawIpKind && URL_SHORTENERS.has(registrableDomain);
  const brandMismatch = !rawIpKind ? detectBrandDomainMismatch(host, claimedSender) : null;
  const official =
    !userinfo &&
    !rawIpKind &&
    !homograph &&
    !isShortener &&
    !brandMismatch &&
    isOfficialRegistrableDomain(host);

  details.push({
    label: 'Protocol',
    value: hasExplicitScheme ? protocol.replace(':', '').toUpperCase() : 'Default HTTPS (assumed)',
  });
  details.push({ label: 'Host', value: host });
  if (registrableDomain && !rawIpKind) {
    details.push({ label: 'Registrable domain', value: registrableDomain });
  }
  if (rawIpKind) details.push({ label: 'Host type', value: rawIpKind });
  if (userinfo) details.push({ label: 'Decoy before @', value: userinfo.decoyPrefix.slice(0, 48) });
  if (homograph) {
    details.push({
      label: homograph.kind === 'mixed_script' ? 'Mixed scripts' : 'IDN / Punycode',
      value: `${homograph.scripts.join(' + ')} (${homograph.token.slice(0, 36)})`,
    });
  }
  if (brandMismatch) details.push({ label: 'Brand mismatch', value: brandMismatch.detail });
  if (tld) details.push({ label: 'TLD', value: `.${tld}` });
  if (parsed.pathname && parsed.pathname !== '/') {
    details.push({ label: 'Path', value: parsed.pathname.slice(0, 64) });
  }

  // 0. Protocol encryption
  if (hasExplicitScheme && protocol === 'http:') {
    reasons.push({ code: 'http_insecure' });
    signals.push(makeSignal('http_insecure', 'weak', 28, 'Unencrypted HTTP link'));
  } else {
    reasons.push({ code: 'https_present' });
  }

  // 1. Punycode / mixed-script homographs (Latin + Cyrillic / Greek)
  if (homograph) {
    if (homograph.kind === 'mixed_script') {
      const detail = `${homograph.scripts.join(' + ')}: ${homograph.token}`;
      reasons.push({ code: 'punycode_idn', detail });
      signals.push(makeSignal('mixed_script_homograph', 'critical', 62, 'Mixed-script homograph domain', detail));
    } else {
      reasons.push({ code: 'punycode_idn', detail: homograph.token });
      signals.push(makeSignal('punycode_idn', 'strong', 50, 'Punycode / IDN domain', homograph.token));
    }
  }

  // 2. Raw IPv4 / IPv6 / numeric IP hostnames
  if (rawIpKind) {
    const detail = `${rawIpKind}: ${host}`;
    reasons.push({ code: 'ip_address_host', detail });
    signals.push(makeSignal('raw_ip_host', 'strong', 48, 'Direct IP address host', detail));
  }

  // 3. Userinfo @ deception strictly inside the authority section
  if (userinfo) {
    const detail = `${userinfo.decoyPrefix.slice(0, 28)} → ${host}`;
    reasons.push({ code: 'embedded_credentials', detail });
    signals.push(makeSignal('userinfo_at', 'critical', 62, 'Userinfo @ destination trick', detail));
  }

  // 4. Excessive subdomain depth (4+ labels on non-IP hosts)
  if (!rawIpKind) {
    const labels = host.split('.').filter(Boolean);
    if (labels.length >= 4) {
      const isSimpleOfficial = official && labels.length === 4 && labels[0] === 'www';
      if (!isSimpleOfficial) {
        details.push({ label: 'Domain depth', value: `${labels.length} labels` });
        reasons.push({ code: 'excessive_subdomains', detail: `${labels.length} labels` });
        signals.push(
          makeSignal(
            'excessive_subdomains',
            'weak',
            labels.length >= 5 ? 30 : 20,
            'Excessive subdomain depth',
            `${labels.length} labels`
          )
        );
      }
    }
  }

  // 5. URL shorteners (hidden destination — moderate single signal, never Dangerous alone)
  if (isShortener) {
    reasons.push({ code: 'url_shortener', detail: registrableDomain });
    signals.push(makeSignal('url_shortener', 'moderate', 32, 'URL shortener hides destination', registrableDomain));
  }

  // 6. Suspicious TLD
  if (tld && SUSPICIOUS_TLDS.has(tld)) {
    reasons.push({ code: 'suspicious_tld', detail: `.${tld}` });
    signals.push(makeSignal('suspicious_tld', 'moderate', 28, 'High-abuse TLD', `.${tld}`));
  }

  // 7. Brand-to-domain mismatch (subdomain spoof, lookalike, or claimed sender mismatch)
  if (brandMismatch) {
    reasons.push({ code: 'lookalike_domain', detail: brandMismatch.detail });
    signals.push(
      makeSignal(
        'brand_mismatch',
        'strong',
        50,
        brandMismatch.kind === 'sender_mismatch'
          ? 'Claimed sender does not match registrable domain'
          : 'Brand name spoofed in non-official domain',
        brandMismatch.detail
      )
    );
  }

  // 8. Suspicious path / query keywords
  const pathAndQuery = `${parsed.pathname}${parsed.search}`.toLowerCase();
  if (
    /(verify|login|signin|password|wallet|seed|suspend|unlock|confirm-card|otp|refund-claim|urgent)/.test(pathAndQuery) &&
    !official
  ) {
    reasons.push({ code: 'suspicious_path_keywords' });
    signals.push(makeSignal('suspicious_path', 'moderate', 22, 'Sensitive action keywords in link path'));
  }

  if (official && signals.length === 0) {
    reasons.push({ code: 'known_official_domain', detail: registrableDomain });
  } else if (!official && !isShortener && signals.length === 0) {
    reasons.push({ code: 'unverified_domain', detail: registrableDomain });
  }

  return {
    parsed,
    registrableDomain,
    isOfficial: official,
    isShortener,
    userinfoDecoy: userinfo ? userinfo.decoyPrefix : null,
    rawIpKind,
    signals,
    reasons,
    details,
  };
}

export async function computeSha256Hex(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  const bytes = new Uint8Array(digest);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

const CORE_URL_ATTACK_CODES = new Set<ReasonEntry['code']>([
  'punycode_idn',
  'ip_address_host',
  'embedded_credentials',
  'excessive_subdomains',
  'url_shortener',
  'lookalike_domain',
]);

function formatWhereGoesForUrl(
  parsed: URL | null,
  fallback: string,
  info: { isShortener: boolean; userinfoDecoy: string | null; rawIpKind: 'IPv4' | 'IPv6' | 'Numeric IP' | null },
  notes: (typeof URL_SIGNAL_NOTES)[LanguageCode]
): string {
  if (!parsed) return fallback;
  if (info.isShortener) {
    return `${parsed.hostname} → ${notes.hiddenShortener}`;
  }
  if (info.userinfoDecoy) {
    return `${notes.userinfoRealHost} ${parsed.hostname} (${parsed.protocol}//${parsed.hostname}${parsed.pathname})`;
  }
  if (info.rawIpKind) {
    return `${parsed.hostname} — ${notes.rawIpLabel}`;
  }
  return parsed.href;
}

function localizeUrlReasons(
  reasons: ReasonEntry[],
  notes: (typeof URL_SIGNAL_NOTES)[LanguageCode]
): ReasonEntry[] {
  return reasons.map((reason) => {
    if (reason.code === 'excessive_subdomains' && reason.detail) {
      const count = reason.detail.match(/\d+/)?.[0];
      if (count) {
        return { ...reason, detail: `${count} ${notes.excessiveLabelsSuffix}` };
      }
    }
    return reason;
  });
}

export function analyzeLink(
  input: LinkInput,
  t: TranslationPack,
  language: LanguageCode = 'en'
): CheckResult {
  const urlAnalysis = inspectUrlSignals(input.url, input.claimedSender);
  const scoreBreakdown = computeWeightedVerdict(
    urlAnalysis.signals,
    urlAnalysis.isOfficial,
    ['online_rdap_dns']
  );
  const verdict = scoreBreakdown.verdict;
  const sender = input.claimedSender?.trim();
  const notes = URL_SIGNAL_NOTES[language];
  const whereGoes = formatWhereGoesForUrl(urlAnalysis.parsed, input.url.trim(), urlAnalysis, notes);

  return {
    id: makeId(),
    type: 'link',
    timestamp: new Date().toISOString(),
    verdict,
    inputSummary: input.url.trim().slice(0, 90),
    rawInput: { url: input.url, claimedSender: input.claimedSender },
    factors: {
      whoSent: sender ? `${t.factorText.claimedSender} ${sender}` : t.factorText.unknownSender,
      whatAsked: urlAnalysis.parsed ? `${urlAnalysis.parsed.hostname}${urlAnalysis.parsed.pathname}` : t.factorText.noClearRequest,
      whereGoes,
      likelyRisk: getRiskFactorText(verdict, t),
    },
    reasonKeys: localizeUrlReasons(urlAnalysis.reasons, notes),
    recommendationKey: getRecommendationKey(verdict),
    technicalDetails: urlAnalysis.details,
    registrableDomain: urlAnalysis.registrableDomain || undefined,
    scoreBreakdown,
  };
}

export function analyzeMessage(
  input: MessageInput,
  t: TranslationPack,
  language: LanguageCode = 'en'
): CheckResult {
  const text = input.text.trim();
  const lower = text.toLowerCase();
  const sender = input.sender.trim();
  const notes = URL_SIGNAL_NOTES[language];
  const reasons: ReasonEntry[] = [];
  const signals: TriggeredSignal[] = [];
  const details: { label: string; value: string }[] = [];

  if (sender) details.push({ label: 'Sender', value: sender });
  details.push({ label: 'Length', value: `${text.length} chars` });

  const hasOtp = OTP_REGEX.test(text);
  const hasSeedPhrase = SEED_PHRASE_REGEX.test(text);
  const hasUrgency = URGENCY_REGEX.test(text);
  const hasMoney = MONEY_REGEX.test(text);
  const hasCreds = CREDS_REGEX.test(text);
  const hasGiftCrypto = IRREVERSIBLE_PAY_REGEX.test(text);
  const hasPrizeThreat = PRIZE_THREAT_REGEX.test(text);

  const urlMatches =
    text.match(
      /https?:\/\/[^\s]+|www\.[^\s]+|\b(?:bit\.ly|bit\.do|tinyurl\.com|t\.co|t\.ly|goo\.gl|ow\.ly|is\.gd|v\.gd|buff\.ly|cutt\.ly|rb\.gy|shorturl\.at|short\.io|tiny\.cc|rebrand\.ly|dub\.sh|s\.id|x\.co)(?:\/[^\s]*)?|\b\d{1,3}(?:\.\d{1,3}){3}(?::\d+)?(?:\/[^\s]*)?|\b(?:[a-z0-9-]+\.(?:com|net|org|gov|edu|io|co|bank|app|xyz|top|info|biz|uk|de|fr|ir|ru|cn|jp)|[a-z0-9._-]+:[a-z0-9._-]+)@[a-z0-9.-]+\.[a-z]{2,}(?:\/[^\s]*)?|\b[a-z0-9._-]+@[a-z0-9.-]+\.[a-z]{2,}\/[^\s]*|(?<![@a-z0-9.-])(?:xn--)?[a-z0-9-]+\.(?:xyz|top|click|link|tk|ml|gq|com|net|org|gov)(?:\/[^\s]*)?/gi
    ) ?? [];

  if (hasSeedPhrase) {
    reasons.push({ code: 'msg_gift_crypto', detail: 'seed phrase' });
    signals.push(makeSignal('seed_phrase_request', 'critical', 65, 'Seed / recovery phrase request'));
  }
  if (hasOtp) {
    reasons.push({ code: 'msg_otp_request' });
    signals.push(makeSignal('otp_pin_request', 'strong', 42, 'OTP / PIN / verification code request'));
  }
  if (hasUrgency) {
    reasons.push({ code: 'msg_urgency' });
    signals.push(makeSignal('urgency_pressure', 'moderate', 26, 'Urgency or deadline pressure'));
  }
  if (hasMoney) {
    reasons.push({ code: 'msg_money_transfer' });
    signals.push(makeSignal('money_request', 'weak', 18, 'Payment or wire transfer request'));
  }
  if (hasCreds) {
    reasons.push({ code: 'msg_credential_request' });
    signals.push(makeSignal('credential_request', 'strong', 38, 'Credential or sensitive data request'));
  }
  if (hasGiftCrypto) {
    reasons.push({ code: 'msg_gift_crypto' });
    signals.push(makeSignal('irreversible_payment', 'strong', 48, 'Irreversible payment (gift card / crypto / wire)'));
  }
  if (hasPrizeThreat) {
    reasons.push({ code: 'msg_prize_threat' });
    signals.push(makeSignal('prize_threat', 'moderate', 30, 'Threat or unexpected prize lure'));
  }

  let firstLinkTarget = '';
  let firstLinkWhereGoes = '';
  let registrableDomain: string | undefined;
  let linkIsOfficial = false;
  if (urlMatches.length > 0 && urlMatches[0]) {
    firstLinkTarget = urlMatches[0];
    details.push({ label: 'Detected link', value: firstLinkTarget.slice(0, 72) });
    reasons.push({ code: 'msg_embedded_link', detail: firstLinkTarget.slice(0, 48) });
    const linkCheck = inspectUrlSignals(firstLinkTarget, sender || text);
    registrableDomain = linkCheck.registrableDomain || undefined;
    firstLinkWhereGoes = formatWhereGoesForUrl(linkCheck.parsed, firstLinkTarget, linkCheck, notes);
    const urlAttackReasons = localizeUrlReasons(
      linkCheck.reasons.filter((r) => CORE_URL_ATTACK_CODES.has(r.code)),
      notes
    );
    if (urlAttackReasons.length > 0) {
      reasons.push(...urlAttackReasons);
    }
    signals.push(...linkCheck.signals);
    linkIsOfficial = linkCheck.isOfficial;
  }

  if (
    sender &&
    /@(gmail|yahoo|hotmail|outlook|proton)\./i.test(sender) &&
    /\b(bank|irs|hmrc|tax|support|paypal|apple|microsoft|dhl|fedex)\b/i.test(`${sender} ${lower}`)
  ) {
    reasons.push({ code: 'msg_sender_mismatch', detail: sender });
    signals.push(makeSignal('sender_mismatch', 'strong', 38, 'Free webmail claiming official organization', sender));
  }

  if (text.length < 25) {
    reasons.push({ code: 'msg_short_context' });
  }

  if (reasons.filter((r) => r.code !== 'msg_short_context').length === 0) {
    reasons.push({ code: 'msg_no_red_flags' });
  }

  const unavailableChecks = firstLinkTarget ? ['online_rdap_dns'] : [];
  const scoreBreakdown = computeWeightedVerdict(signals, linkIsOfficial, unavailableChecks);
  const verdict = scoreBreakdown.verdict;

  const requestedItems: string[] = [];
  if (hasSeedPhrase) requestedItems.push('seed / recovery phrase');
  if (hasOtp) requestedItems.push('OTP / code');
  if (hasCreds) requestedItems.push('credentials / personal data');
  if (hasMoney || hasGiftCrypto) requestedItems.push('payment / transfer');
  if (urlMatches.length > 0) requestedItems.push('opening an external link');

  return {
    id: makeId(),
    type: 'message',
    timestamp: new Date().toISOString(),
    verdict,
    inputSummary: (sender ? `${sender}: ` : '') + text.slice(0, 70),
    rawInput: { sender: input.sender, text: input.text },
    factors: {
      whoSent: sender || t.factorText.unknownSender,
      whatAsked: requestedItems.length > 0 ? requestedItems.join(', ') : t.factorText.noClearRequest,
      whereGoes: firstLinkWhereGoes || firstLinkTarget || (sender || t.factorText.unknownSender),
      likelyRisk: getRiskFactorText(verdict, t),
    },
    reasonKeys: reasons,
    recommendationKey: getRecommendationKey(verdict),
    technicalDetails: details,
    registrableDomain,
    scoreBreakdown,
  };
}

export function analyzeCaller(input: CallerInput, t: TranslationPack): CheckResult {
  const num = input.callerNumber.trim();
  const identity = input.claimedIdentity.trim();
  const req = input.requestSummary.trim();
  const reasons: ReasonEntry[] = [];
  const signals: TriggeredSignal[] = [];
  const details: { label: string; value: string }[] = [];

  if (num) details.push({ label: 'Number', value: num });
  if (identity) details.push({ label: 'Claimed identity', value: identity });

  const digits = num.replace(/\D/g, '');
  if (digits.length > 0 && digits.length < 7) {
    reasons.push({ code: 'caller_short_number', detail: num });
    signals.push(makeSignal('short_caller_number', 'weak', 20, 'Short or incomplete caller number', num));
  }

  const combined = `${identity} ${req}`.toLowerCase();
  const hasSeed = SEED_PHRASE_REGEX.test(combined);
  const asksSensitive =
    input.askedForCodeOrMoney ||
    OTP_REGEX.test(combined) ||
    CREDS_REGEX.test(combined) ||
    IRREVERSIBLE_PAY_REGEX.test(combined) ||
    MONEY_REGEX.test(combined) ||
    hasSeed;
  const urgent = input.hasUrgency || URGENCY_REGEX.test(combined);

  if (hasSeed) {
    reasons.push({ code: 'caller_code_or_money', detail: 'seed phrase' });
    signals.push(makeSignal('seed_phrase_request', 'critical', 65, 'Caller asked for seed/recovery phrase'));
  } else if (asksSensitive) {
    reasons.push({ code: 'caller_code_or_money' });
    signals.push(makeSignal('caller_code_or_money', 'strong', 50, 'Caller asked for security code, access, or payment'));
  }

  if (urgent) {
    reasons.push({ code: 'caller_urgency' });
    signals.push(makeSignal('urgency_pressure', 'moderate', 28, 'High-pressure urgency or threat'));
  }

  if (
    identity &&
    /(bank|police|tax|irs|hmrc|government|court|microsoft|apple|support|customs|paypal|amazon|بانک|پلیس|مالیات|البنك|الشرطة|بینک|پولیس|銀行|警察|은행|पुलिस)/i.test(identity)
  ) {
    reasons.push({ code: 'caller_spoof_risk' });
    reasons.push({ code: 'caller_official_unconfirmed', detail: identity });
    signals.push(makeSignal('caller_spoof_risk', 'weak', 18, 'Claimed official identity unverified on incoming call', identity));
  } else if (!asksSensitive && !urgent) {
    reasons.push({ code: 'caller_no_red_flags' });
  }

  // Always remind honestly about future backend voice-clone detection
  reasons.push({ code: 'caller_future_audio' });

  const scoreBreakdown = computeWeightedVerdict(signals, false, ['live_voice_clone_audio']);
  const verdict = scoreBreakdown.verdict;

  return {
    id: makeId(),
    type: 'caller',
    timestamp: new Date().toISOString(),
    verdict,
    inputSummary: `${identity || num || 'Caller'}${req ? ` — ${req.slice(0, 48)}` : ''}`,
    rawInput: {
      callerNumber: input.callerNumber,
      claimedIdentity: input.claimedIdentity,
      requestSummary: input.requestSummary,
      hasUrgency: input.hasUrgency,
      askedForCodeOrMoney: input.askedForCodeOrMoney,
    },
    factors: {
      whoSent: identity ? `${t.factorText.claimedSender} ${identity}${num ? ` (${num})` : ''}` : num || t.factorText.unknownSender,
      whatAsked: req || t.factorText.noClearRequest,
      whereGoes: asksSensitive ? 'Direct phone disclosure / transfer' : num || t.factorText.unknownSender,
      likelyRisk: getRiskFactorText(verdict, t),
    },
    reasonKeys: reasons,
    recommendationKey: getRecommendationKey(verdict),
    technicalDetails: details,
    scoreBreakdown,
  };
}

export function analyzePayment(input: PaymentInput, t: TranslationPack): CheckResult {
  const recipient = input.recipient.trim();
  const amountNum = Number.parseFloat(input.amount.replace(/[^0-9.]/g, ''));
  const ref = input.reference.trim();
  const reasons: ReasonEntry[] = [];
  const signals: TriggeredSignal[] = [];
  const details: { label: string; value: string }[] = [];

  details.push({ label: 'Method', value: t.form.payment.methods[input.method] });
  if (!Number.isNaN(amountNum)) {
    details.push({ label: 'Amount', value: `${input.currency} ${amountNum.toLocaleString(undefined, { maximumFractionDigits: 2 })}` });
  }
  if (recipient) details.push({ label: 'Recipient', value: recipient });

  if (!recipient) {
    reasons.push({ code: 'pay_missing_recipient' });
    signals.push(makeSignal('missing_recipient', 'weak', 20, 'Incomplete recipient details'));
  }

  if (input.method === 'gift_card') {
    reasons.push({ code: 'pay_gift_card' });
    signals.push(makeSignal('irreversible_payment', 'critical', 65, 'Gift card payment (non-recoverable)'));
  } else if (input.method === 'crypto') {
    reasons.push({ code: 'pay_crypto' });
    signals.push(makeSignal('irreversible_payment', 'strong', 48, 'Irreversible cryptocurrency transfer'));
  } else if (input.method === 'wire' || input.method === 'wallet') {
    reasons.push({ code: 'pay_irreversible_method' });
    signals.push(makeSignal('limited_chargeback', 'weak', 22, 'Limited chargeback protection'));
  } else {
    reasons.push({ code: 'pay_bank_standard' });
  }

  if (input.isFirstTimeRecipient) {
    const isLarge = !Number.isNaN(amountNum) && amountNum >= 250;
    if (isLarge || input.method === 'crypto' || input.method === 'wire' || input.method === 'gift_card') {
      reasons.push({ code: 'pay_first_time_large' });
      signals.push(makeSignal('first_time_recipient', 'moderate', 22, 'First-time payment recipient'));
    }
  }

  const combinedRef = `${recipient} ${ref}`;
  if (URGENCY_REGEX.test(combinedRef)) {
    reasons.push({ code: 'pay_urgency_reference' });
    signals.push(makeSignal('urgency_pressure', 'moderate', 28, 'Urgency or secrecy pressure in payment note'));
  }
  if (OTP_REGEX.test(combinedRef) || SEED_PHRASE_REGEX.test(combinedRef)) {
    reasons.push({ code: 'pay_urgency_reference', detail: 'OTP/seed' });
    signals.push(makeSignal('otp_or_seed_request', 'critical', 60, 'Payment note references OTP or seed phrase'));
  }

  const looksOfficialUtility =
    (input.method === 'card' || input.method === 'bank_transfer') &&
    !input.isFirstTimeRecipient &&
    signals.length === 0 &&
    recipient.length >= 3;

  if (signals.length === 0) {
    reasons.push({ code: 'pay_verified_note' });
  }

  const scoreBreakdown = computeWeightedVerdict(signals, looksOfficialUtility, []);
  const verdict = scoreBreakdown.verdict;

  return {
    id: makeId(),
    type: 'payment',
    timestamp: new Date().toISOString(),
    verdict,
    inputSummary: `${recipient || 'Payment'}${!Number.isNaN(amountNum) ? ` · ${input.currency} ${amountNum}` : ''}`,
    rawInput: {
      recipient: input.recipient,
      amount: input.amount,
      currency: input.currency,
      method: input.method,
      reference: input.reference,
      isFirstTimeRecipient: input.isFirstTimeRecipient,
    },
    factors: {
      whoSent: recipient || t.factorText.unknownSender,
      whatAsked: !Number.isNaN(amountNum)
        ? `${input.currency} ${amountNum.toLocaleString(undefined, { maximumFractionDigits: 2 })} via ${t.form.payment.methods[input.method]}`
        : t.form.payment.methods[input.method],
      whereGoes: recipient ? `${recipient} (${t.form.payment.methods[input.method]})` : t.factorText.unknownSender,
      likelyRisk: getRiskFactorText(verdict, t),
    },
    reasonKeys: reasons,
    recommendationKey: getRecommendationKey(verdict),
    technicalDetails: details,
    scoreBreakdown,
  };
}

export function analyzeQr(
  input: QrInput,
  t: TranslationPack,
  language: LanguageCode = 'en'
): CheckResult {
  const payload = input.payload.trim();
  const context = input.context.trim();
  const notes = URL_SIGNAL_NOTES[language];
  const reasons: ReasonEntry[] = [];
  const signals: TriggeredSignal[] = [];
  const details: { label: string; value: string }[] = [];
  let isOfficial = false;
  let isPlainTextSafe = false;
  let registrableDomain: string | undefined;
  let whereGoes = payload.slice(0, 90);
  const unavailableChecks: string[] = [];

  if (!payload) {
    const scoreBreakdown = computeWeightedVerdict([], false, []);
    return {
      id: makeId(),
      type: 'qr',
      timestamp: new Date().toISOString(),
      verdict: 'not_yet_verified',
      inputSummary: 'Empty QR',
      rawInput: { payload, context },
      factors: {
        whoSent: context || t.factorText.unknownSender,
        whatAsked: t.factorText.noClearRequest,
        whereGoes: t.factorText.unknownSender,
        likelyRisk: t.factorText.riskUnknown,
      },
      reasonKeys: [{ code: 'qr_invalid_empty' }],
      recommendationKey: 'rec_not_yet_verified',
      scoreBreakdown,
    };
  }

  const lower = payload.toLowerCase();
  const isPaymentUri = /^(upi|bitcoin|ethereum|litecoin|payto|solana|paypal|venmo|cashapp|pix):/i.test(lower);
  const isBareIpUrl =
    /^\d{1,3}(?:\.\d{1,3}){3}(?::\d+)?(?:\/|$)/i.test(payload) ||
    /^\[[0-9a-fA-F:.]+\](?::\d+)?(?:\/|$)/.test(payload);
  const isUserinfoUrl =
    /^(?:[^\s/?#@:]+\.(?:com|net|org|gov|edu|io|co|bank|app|xyz|top|info|biz|uk|de|fr|ir|ru|cn|jp)|[^\s/?#@]+:[^\s/?#@]+)@[^\s/?#]+\.[^\s/?#]+/i.test(payload) ||
    /^[^\s/?#]+@[^\s/?#]+\.[^\s/?#]+\//i.test(payload);
  const isIdnBareUrl = !/\s/.test(payload) && /[^\x00-\x7f]/.test(payload) && /^[^\s/?#]+\.[a-z]{2,}(?::\d+)?(?:\/|$)/i.test(payload);
  const isUrl =
    /^https?:\/\//i.test(lower) ||
    isBareIpUrl ||
    isUserinfoUrl ||
    isIdnBareUrl ||
    /^(?:xn--)?[a-z0-9.-]+\.[a-z]{2,}(?::\d+)?(?:\/|$)/i.test(lower);
  const isAppDownload = /\.(apk|exe|scr|dmg|msi|ipa)(\?|$)/i.test(lower);

  if (isPaymentUri) {
    const scheme = (lower.split(':')[0] ?? 'payment').toUpperCase();
    details.push({ label: 'URI scheme', value: scheme });
    reasons.push({ code: 'qr_payment_uri', detail: scheme });
    const isCrypto = ['BITCOIN', 'ETHEREUM', 'SOLANA', 'LITECOIN'].includes(scheme);
    signals.push(
      makeSignal(
        isCrypto ? 'irreversible_payment' : 'qr_payment_uri',
        isCrypto ? 'strong' : 'moderate',
        isCrypto ? 48 : 30,
        isCrypto ? 'Irreversible crypto payment QR' : 'Direct payment QR request',
        scheme
      )
    );
  } else if (isUrl) {
    unavailableChecks.push('online_rdap_dns');
    const urlRes = inspectUrlSignals(payload, context);
    details.push(...urlRes.details);
    registrableDomain = urlRes.registrableDomain || undefined;
    signals.push(...urlRes.signals);
    isOfficial = urlRes.isOfficial;
    whereGoes = formatWhereGoesForUrl(urlRes.parsed, payload.slice(0, 90), urlRes, notes);

    if (lower.startsWith('http://')) {
      reasons.push({ code: 'qr_http_insecure' });
    }
    if (urlRes.isShortener) {
      reasons.push({ code: 'qr_shortener' });
    }
    const localizedUrlAttacks = localizeUrlReasons(
      urlRes.reasons.filter((r) => CORE_URL_ATTACK_CODES.has(r.code) && r.code !== 'url_shortener'),
      notes
    );
    if (localizedUrlAttacks.length > 0) {
      reasons.push(...localizedUrlAttacks);
    }
    if (
      urlRes.reasons.some(
        (r) =>
          r.code === 'lookalike_domain' ||
          r.code === 'suspicious_tld' ||
          r.code === 'ip_address_host' ||
          r.code === 'punycode_idn' ||
          r.code === 'embedded_credentials'
      )
    ) {
      reasons.push({ code: 'qr_suspicious_domain' });
    }
    if (urlRes.isOfficial) {
      reasons.push({ code: 'qr_official_domain' });
    }
  } else {
    details.push({ label: 'Type', value: 'Plain text / non-URL' });
    reasons.push({ code: 'qr_plain_text' });
    isPlainTextSafe = true;
  }

  if (isAppDownload) {
    reasons.push({ code: 'qr_app_download' });
    signals.push(makeSignal('qr_app_download', 'strong', 50, 'Direct app installer download via QR'));
  }

  if (context && /(parking|poster|street|metro|flyer|sticker|public|table|restaurant|cafe|park|خیابان|موقف|پارک|پبلک|парк|停车|駐車|주차|पार्किंग)/i.test(context)) {
    reasons.push({ code: 'qr_public_context' });
    if (!isOfficial) {
      signals.push(makeSignal('public_qr_sticker', 'weak', 15, 'Public surface QR sticker replacement risk'));
    }
  }

  const scoreBreakdown = computeWeightedVerdict(
    signals,
    isOfficial || (isPlainTextSafe && signals.length === 0),
    unavailableChecks
  );
  const verdict = scoreBreakdown.verdict;

  return {
    id: makeId(),
    type: 'qr',
    timestamp: new Date().toISOString(),
    verdict,
    inputSummary: payload.slice(0, 80),
    rawInput: { payload, context },
    factors: {
      whoSent: context || t.factorText.unknownSender,
      whatAsked: isPaymentUri ? 'Direct payment authorization' : isAppDownload ? 'Direct app installation' : isUrl ? 'Open website link' : 'Display text',
      whereGoes,
      likelyRisk: getRiskFactorText(verdict, t),
    },
    reasonKeys: reasons,
    recommendationKey: getRecommendationKey(verdict),
    technicalDetails: details,
    registrableDomain,
    scoreBreakdown,
  };
}

export function analyzeFile(input: FileInput, t: TranslationPack): CheckResult {
  const fileName = input.fileName.trim();
  const source = input.source?.trim() ?? '';
  const reasons: ReasonEntry[] = [];
  const signals: TriggeredSignal[] = [];
  const details: { label: string; value: string }[] = [];

  details.push({ label: 'Filename', value: fileName });
  if (input.fileSize !== undefined) {
    const kb = input.fileSize / 1024;
    details.push({
      label: 'Size',
      value: kb >= 1024 ? `${(kb / 1024).toFixed(2)} MB` : `${Math.max(1, Math.round(kb))} KB`,
    });
  }
  if (input.mimeType) details.push({ label: 'MIME type', value: input.mimeType });
  if (input.sha256) details.push({ label: 'SHA-256', value: `${input.sha256.slice(0, 16)}…${input.sha256.slice(-12)}` });

  const parts = fileName.toLowerCase().split('.').filter(Boolean);
  const ext = parts.length > 1 ? parts[parts.length - 1] ?? '' : '';
  const prevExt = parts.length > 2 ? parts[parts.length - 2] ?? '' : '';

  const isDoubleExt =
    parts.length >= 3 &&
    HIGH_RISK_FILE_EXTS.has(ext) &&
    (SAFE_DOC_EXTS.has(prevExt) || ['invoice', 'photo', 'receipt', 'statement'].includes(prevExt));

  if (isDoubleExt) {
    reasons.push({ code: 'file_double_extension', detail: `.${prevExt}.${ext}` });
    signals.push(makeSignal('double_extension', 'critical', 68, 'Double disguised file extension', `.${prevExt}.${ext}`));
  }

  if (HIGH_RISK_FILE_EXTS.has(ext)) {
    reasons.push({ code: 'file_high_risk_ext', detail: `.${ext}` });
    signals.push(makeSignal('executable_file', 'strong', 48, 'Executable or script file type', `.${ext}`));
  } else if (MACRO_FILE_EXTS.has(ext)) {
    reasons.push({ code: 'file_macro_ext', detail: `.${ext}` });
    signals.push(makeSignal('macro_file', 'moderate', 36, 'Macro-enabled office document', `.${ext}`));
  } else if (ARCHIVE_FILE_EXTS.has(ext)) {
    reasons.push({ code: 'file_archive_ext', detail: `.${ext}` });
    signals.push(makeSignal('archive_file', 'weak', 22, 'Compressed archive file', `.${ext}`));
  } else if (SAFE_DOC_EXTS.has(ext)) {
    reasons.push({ code: 'file_safe_document', detail: `.${ext}` });
  } else {
    reasons.push({ code: 'file_unknown_ext', detail: ext ? `.${ext}` : 'none' });
    signals.push(makeSignal('unknown_extension', 'weak', 18, 'Uncommon or missing file extension', ext ? `.${ext}` : 'none'));
  }

  if (
    source &&
    /(chat|whatsapp|telegram|unknown|email|spam|dm|stranger|message|forum|torrent|تلگرام|واتساپ|چت|پیام|مجهول|بريد|чат|陌生|メール|채팅|चैट)/i.test(source)
  ) {
    reasons.push({ code: 'file_untrusted_source', detail: source });
    signals.push(makeSignal('untrusted_source', 'weak', 20, 'File received from untrusted or direct-message source', source));
  }

  if (URGENCY_REGEX.test(`${fileName} ${source}`)) {
    signals.push(makeSignal('urgency_pressure', 'moderate', 22, 'Urgency lure in filename or delivery context'));
  }

  if (input.sha256) {
    reasons.push({ code: 'file_sha256_computed' });
  }

  const fromOfficialStore = /(official store|app store|google play|github release|company portal|official website)/i.test(source);
  const scoreBreakdown = computeWeightedVerdict(
    signals,
    fromOfficialStore && SAFE_DOC_EXTS.has(ext) && signals.length === 0,
    ['cloud_malware_sandbox']
  );
  const verdict = scoreBreakdown.verdict;

  return {
    id: makeId(),
    type: 'file',
    timestamp: new Date().toISOString(),
    verdict,
    inputSummary: fileName.slice(0, 80),
    rawInput: {
      fileName: input.fileName,
      fileSize: input.fileSize,
      mimeType: input.mimeType,
      source: input.source,
    },
    factors: {
      whoSent: source || t.factorText.unknownSender,
      whatAsked: HIGH_RISK_FILE_EXTS.has(ext)
        ? `Execute or install .${ext} file`
        : MACRO_FILE_EXTS.has(ext)
        ? `Open macro-capable .${ext} document`
        : `Open .${ext || 'unknown'} file`,
      whereGoes: t.factorText.localOnlyFile,
      likelyRisk: getRiskFactorText(verdict, t),
    },
    reasonKeys: reasons,
    recommendationKey: getRecommendationKey(verdict),
    technicalDetails: details,
    sha256Hash: input.sha256,
    scoreBreakdown,
  };
}
