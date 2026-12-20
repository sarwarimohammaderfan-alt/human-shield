import type {
  CallerInput,
  CheckResult,
  FileInput,
  LinkInput,
  MessageInput,
  PaymentInput,
  QrInput,
  ReasonEntry,
  RecommendationKey,
  VerdictStatus,
} from '../types';
import type { TranslationPack } from '../i18n/types';

const KNOWN_OFFICIAL_DOMAINS = [
  'gov',
  'gov.uk',
  'usa.gov',
  'irs.gov',
  'paypal.com',
  'apple.com',
  'microsoft.com',
  'google.com',
  'amazon.com',
  'github.com',
  'wikipedia.org',
  'stripe.com',
  'who.int',
  'un.org',
  'bbc.com',
  'bankofamerica.com',
  'chase.com',
  'hsbc.com',
  'dhl.com',
  'fedex.com',
  'ups.com',
];

const URL_SHORTENERS = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'goo.gl',
  'ow.ly',
  'is.gd',
  'buff.ly',
  'cutt.ly',
  'rb.gy',
  'shorturl.at',
  'tiny.cc',
  'rebrand.ly',
]);

const SUSPICIOUS_TLDS = new Set([
  'xyz',
  'top',
  'zip',
  'mov',
  'click',
  'link',
  'gq',
  'tk',
  'ml',
  'cf',
  'ga',
  'icu',
  'cam',
  'cfd',
  'sbs',
  'rest',
  'monster',
  'support',
  'buzz',
  'quest',
  'work',
  'loan',
]);

const BRAND_KEYWORDS = [
  'paypal',
  'apple',
  'microsoft',
  'google',
  'amazon',
  'netflix',
  'chase',
  'hsbc',
  'citibank',
  'barclays',
  'wellsfargo',
  'dhl',
  'fedex',
  'ups',
  'whatsapp',
  'telegram',
  'instagram',
  'facebook',
  'binance',
  'coinbase',
  'bank',
  'tax',
  'irs',
  'hmrc',
];

const HIGH_RISK_FILE_EXTS = new Set([
  'exe', 'scr', 'bat', 'cmd', 'msi', 'ps1', 'vbs', 'js', 'jse', 'wsf',
  'hta', 'pif', 'com', 'jar', 'apk', 'ipa', 'dmg', 'pkg', 'sh', 'dll', 'reg', 'lnk',
]);

const MACRO_FILE_EXTS = new Set(['docm', 'xlsm', 'pptm', 'dotm', 'xltm', 'potm', 'xlsb']);
const ARCHIVE_FILE_EXTS = new Set(['zip', 'rar', '7z', 'tar', 'gz', 'iso', 'img', 'cab']);
const SAFE_DOC_EXTS = new Set([
  'pdf', 'txt', 'csv', 'jpg', 'jpeg', 'png', 'webp', 'gif', 'svg', 'mp3', 'mp4',
  'wav', 'docx', 'xlsx', 'pptx', 'odt', 'rtf', 'json', 'md',
]);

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

function isIpHost(host: string): boolean {
  const ipv4 = /^(\d{1,3}\.){3}\d{1,3}$/;
  const ipv6 = /^\[?[0-9a-fA-F:]+\]?$/;
  return ipv4.test(host) || (host.includes(':') && ipv6.test(host));
}

function isOfficialDomain(host: string): boolean {
  const lower = host.toLowerCase().replace(/^www\./, '');
  return KNOWN_OFFICIAL_DOMAINS.some((official) => {
    if (official === 'gov') {
      return lower.endsWith('.gov') || lower.includes('.gov.');
    }
    return lower === official || lower.endsWith(`.${official}`);
  });
}

function getTld(host: string): string {
  const parts = host.toLowerCase().split('.').filter(Boolean);
  return parts.length > 1 ? parts[parts.length - 1] : '';
}

function looksLikeBrandSpoof(host: string): boolean {
  const lower = host.toLowerCase();
  if (isOfficialDomain(lower)) return false;
  return BRAND_KEYWORDS.some((kw) => {
    if (!lower.includes(kw)) return false;
    return (
      lower.includes(`${kw}-`) ||
      lower.includes(`-${kw}`) ||
      lower.includes(`${kw}verify`) ||
      lower.includes(`${kw}login`) ||
      lower.includes(`${kw}secure`) ||
      lower.includes(`${kw}support`) ||
      lower.includes(`${kw}update`) ||
      lower.includes(`alert-${kw}`) ||
      /\d/.test(lower.replace(/\.\w+$/, ''))
    );
  });
}

function inspectUrlSignals(rawUrl: string): {
  parsed: URL | null;
  riskPoints: number;
  isOfficial: boolean;
  reasons: ReasonEntry[];
  details: { label: string; value: string }[];
} {
  const reasons: ReasonEntry[] = [];
  const details: { label: string; value: string }[] = [];
  let riskPoints = 0;

  const trimmed = rawUrl.trim();
  const hasExplicitScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed);
  const parsed = normalizeUrl(trimmed);

  if (!parsed || !parsed.hostname.includes('.') && !isIpHost(parsed.hostname)) {
    return {
      parsed: null,
      riskPoints: 30,
      isOfficial: false,
      reasons: [{ code: 'url_invalid' }],
      details: [{ label: 'Input', value: trimmed.slice(0, 80) }],
    };
  }

  const host = parsed.hostname.toLowerCase();
  const protocol = parsed.protocol;
  const tld = getTld(host);
  const official = isOfficialDomain(host);

  details.push({ label: 'Protocol', value: hasExplicitScheme ? protocol.replace(':', '').toUpperCase() : 'Default HTTPS (assumed)' });
  details.push({ label: 'Host', value: host });
  if (tld) details.push({ label: 'TLD', value: `.${tld}` });
  if (parsed.pathname && parsed.pathname !== '/') {
    details.push({ label: 'Path', value: parsed.pathname.slice(0, 64) });
  }

  if (hasExplicitScheme && protocol === 'http:') {
    reasons.push({ code: 'http_insecure' });
    riskPoints += 35;
  } else {
    reasons.push({ code: 'https_present' });
  }

  if (trimmed.includes('@')) {
    reasons.push({ code: 'embedded_credentials' });
    riskPoints += 55;
  }

  if (isIpHost(host)) {
    reasons.push({ code: 'ip_address_host' });
    riskPoints += 55;
  }

  if (host.includes('xn--')) {
    reasons.push({ code: 'punycode_idn' });
    riskPoints += 45;
  }

  if (URL_SHORTENERS.has(host.replace(/^www\./, ''))) {
    reasons.push({ code: 'url_shortener' });
    riskPoints += 40;
  }

  if (SUSPICIOUS_TLDS.has(tld)) {
    reasons.push({ code: 'suspicious_tld', detail: `.${tld}` });
    riskPoints += 35;
  }

  if (looksLikeBrandSpoof(host)) {
    reasons.push({ code: 'lookalike_domain', detail: host });
    riskPoints += 55;
  }

  const labels = host.split('.');
  if (labels.length >= 5) {
    reasons.push({ code: 'excessive_subdomains', detail: `${labels.length} levels` });
    riskPoints += 25;
  }

  const pathAndQuery = `${parsed.pathname}${parsed.search}`.toLowerCase();
  if (/(verify|login|signin|password|wallet|suspend|unlock|confirm-card|otp|refund-claim|urgent)/.test(pathAndQuery) && !official) {
    reasons.push({ code: 'suspicious_path_keywords' });
    riskPoints += 25;
  }

  if (official && riskPoints < 35) {
    reasons.push({ code: 'known_official_domain', detail: host });
  } else if (!official && riskPoints < 35) {
    reasons.push({ code: 'unverified_domain', detail: host });
  }

  return { parsed, riskPoints, isOfficial: official, reasons, details };
}

function scoreToVerdict(points: number, isOfficial: boolean, isClearSafe: boolean): VerdictStatus {
  if (points >= 65) return 'dangerous';
  if (points >= 30) return 'suspicious';
  if (isOfficial || isClearSafe) return 'verified';
  return 'not_yet_verified';
}

export async function computeSha256Hex(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  const bytes = new Uint8Array(digest);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function analyzeLink(input: LinkInput, t: TranslationPack): CheckResult {
  const urlAnalysis = inspectUrlSignals(input.url);
  const verdict = scoreToVerdict(urlAnalysis.riskPoints, urlAnalysis.isOfficial, false);
  const sender = input.claimedSender?.trim();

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
      whereGoes: urlAnalysis.parsed ? urlAnalysis.parsed.href : input.url.trim(),
      likelyRisk: getRiskFactorText(verdict, t),
    },
    reasonKeys: urlAnalysis.reasons,
    recommendationKey: getRecommendationKey(verdict),
    technicalDetails: urlAnalysis.details,
  };
}

export function analyzeMessage(input: MessageInput, t: TranslationPack): CheckResult {
  const text = input.text.trim();
  const lower = text.toLowerCase();
  const sender = input.sender.trim();
  const reasons: ReasonEntry[] = [];
  const details: { label: string; value: string }[] = [];
  let riskPoints = 0;

  if (sender) details.push({ label: 'Sender', value: sender });
  details.push({ label: 'Length', value: `${text.length} chars` });

  const hasOtp = /\b(otp|one-time|verification code|security code|6-digit|pin code|2fa code|passcode|کد تایید|کد یکبار|رمز التحقق|کوڈ|验证码|認証コード|인증번호|कोड)\b/i.test(text);
  const hasUrgency = /\b(urgent|immediately|within 24|24 hours|final notice|act now|suspended|locked|frozen|expires today|last chance|legal action|فوری|مسدود|عاجل|فورا|acil|sofort|dringend|urgente|срочно|立即|至急|긴급|तुरंत)\b/i.test(text);
  const hasMoney = /\b(transfer|wire|payment|fee|customs fee|tax due|refund|invoice|overdue|deposit|bank account|iban|پرداخت|حواله|تحويل|ادائیگی|ödeme|überweisung|virement|pago|платёж|转账|振込|송금|भुगतान)\b/i.test(text);
  const hasCreds = /\b(password|login|sign in|card number|cvv|ssn|passport|verify your account|update billing|reset your password|رمز عبور|كلمة المرور|پاس ورڈ|şifre|passwort|mot de passe|contraseña|пароль|密码|パスワード|비밀번호|पासवर्ड)\b/i.test(text);
  const hasGiftCrypto = /\b(gift card|itunes card|steam card|google play card|bitcoin|btc|usdt|crypto|wallet|seed phrase|recovery phrase|گیفت کارت|بطاقة هدايا|گفٹ کارڈ|hediye|geschenkkarte|carte cadeau|tarjeta regalo|крипт|礼品卡|ギフトカード|기프트카드|गिफ्ट कार्ड)\b/i.test(text);
  const hasPrizeThreat = /\b(congratulations|you won|winner|lottery|prize|arrest|warrant|court summons|police|tax penalty|جایزه|فزت|انعام|gewonnen|gagné|ganaste|выиграли|中奖|当選|당첨|इनाम)\b/i.test(text);

  const urlMatches = text.match(/https?:\/\/[^\s]+|www\.[^\s]+|[a-z0-9-]+\.(xyz|top|click|link|tk|ml|gq|bit\.ly|tinyurl\.com|com|net|org|gov)(\/[^\s]*)?/gi) ?? [];

  if (hasOtp) {
    reasons.push({ code: 'msg_otp_request' });
    riskPoints += 40;
  }
  if (hasUrgency) {
    reasons.push({ code: 'msg_urgency' });
    riskPoints += 25;
  }
  if (hasMoney) {
    reasons.push({ code: 'msg_money_transfer' });
    riskPoints += 20;
  }
  if (hasCreds) {
    reasons.push({ code: 'msg_credential_request' });
    riskPoints += 35;
  }
  if (hasGiftCrypto) {
    reasons.push({ code: 'msg_gift_crypto' });
    riskPoints += 50;
  }
  if (hasPrizeThreat) {
    reasons.push({ code: 'msg_prize_threat' });
    riskPoints += 35;
  }

  let firstLinkTarget = '';
  let linkIsOfficial = false;
  if (urlMatches.length > 0 && urlMatches[0]) {
    firstLinkTarget = urlMatches[0];
    details.push({ label: 'Detected link', value: firstLinkTarget.slice(0, 72) });
    reasons.push({ code: 'msg_embedded_link', detail: firstLinkTarget.slice(0, 48) });
    const linkCheck = inspectUrlSignals(firstLinkTarget);
    if (linkCheck.riskPoints >= 30) {
      riskPoints += Math.min(45, linkCheck.riskPoints);
    } else if (linkCheck.isOfficial) {
      linkIsOfficial = true;
    } else {
      riskPoints += 10;
    }
  }

  if (sender && /@(gmail|yahoo|hotmail|outlook|proton)\./i.test(sender) && /\b(bank|irs|hmrc|tax|support|paypal|apple|microsoft|dhl|fedex)\b/i.test(`${sender} ${lower}`)) {
    reasons.push({ code: 'msg_sender_mismatch', detail: sender });
    riskPoints += 35;
  }

  if (text.length < 25) {
    reasons.push({ code: 'msg_short_context' });
  }

  if (reasons.filter((r) => r.code !== 'msg_short_context').length === 0) {
    reasons.push({ code: 'msg_no_red_flags' });
  }

  const isOfficialContext = linkIsOfficial && riskPoints < 30;
  const verdict = scoreToVerdict(riskPoints, isOfficialContext, false);

  const requestedItems: string[] = [];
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
      whereGoes: firstLinkTarget || (sender || t.factorText.unknownSender),
      likelyRisk: getRiskFactorText(verdict, t),
    },
    reasonKeys: reasons,
    recommendationKey: getRecommendationKey(verdict),
    technicalDetails: details,
  };
}

export function analyzeCaller(input: CallerInput, t: TranslationPack): CheckResult {
  const num = input.callerNumber.trim();
  const identity = input.claimedIdentity.trim();
  const req = input.requestSummary.trim();
  const reasons: ReasonEntry[] = [];
  const details: { label: string; value: string }[] = [];
  let riskPoints = 0;

  if (num) details.push({ label: 'Number', value: num });
  if (identity) details.push({ label: 'Claimed identity', value: identity });

  const digits = num.replace(/\D/g, '');
  if (digits.length > 0 && digits.length < 7) {
    reasons.push({ code: 'caller_short_number', detail: num });
    riskPoints += 20;
  }

  const text = `${identity} ${req}`.toLowerCase();
  const asksSensitive =
    input.askedForCodeOrMoney ||
    /(code|otp|pin|password|remote|anydesk|teamviewer|transfer|gift card|crypto|bank|wire|کد|پول|رمز|تحويل|کوڈ|验证码|コード|인증번호|कोड)/i.test(text);
  const urgent =
    input.hasUrgency ||
    /(urgent|immediately|arrest|police|suspend|fine|warrant|now|minutes|فوری|تهدید|عاجل|acil|sofort|urgente|срочно|立即|至急|긴급|तुरंत)/i.test(text);

  if (asksSensitive) {
    reasons.push({ code: 'caller_code_or_money' });
    riskPoints += 55;
  }
  if (urgent) {
    reasons.push({ code: 'caller_urgency' });
    riskPoints += 30;
  }

  if (identity && /(bank|police|tax|irs|hmrc|government|court|microsoft|apple|support|customs|بانک|پلیس|مالیات|البنك|الشرطة|بینک|پولیس|銀行|警察|은행|पुलिस)/i.test(identity)) {
    reasons.push({ code: 'caller_spoof_risk' });
    reasons.push({ code: 'caller_official_unconfirmed', detail: identity });
    riskPoints += 15;
  } else if (!asksSensitive && !urgent) {
    reasons.push({ code: 'caller_no_red_flags' });
  }

  // Always remind honestly about future backend voice-clone detection
  reasons.push({ code: 'caller_future_audio' });

  const verdict = scoreToVerdict(riskPoints, false, false);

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
  };
}

export function analyzePayment(input: PaymentInput, t: TranslationPack): CheckResult {
  const recipient = input.recipient.trim();
  const amountNum = Number.parseFloat(input.amount.replace(/[^0-9.]/g, ''));
  const ref = input.reference.trim();
  const reasons: ReasonEntry[] = [];
  const details: { label: string; value: string }[] = [];
  let riskPoints = 0;

  details.push({ label: 'Method', value: t.form.payment.methods[input.method] });
  if (!Number.isNaN(amountNum)) {
    details.push({ label: 'Amount', value: `${input.currency} ${amountNum.toLocaleString(undefined, { maximumFractionDigits: 2 })}` });
  }
  if (recipient) details.push({ label: 'Recipient', value: recipient });

  if (!recipient) {
    reasons.push({ code: 'pay_missing_recipient' });
    riskPoints += 25;
  }

  if (input.method === 'gift_card') {
    reasons.push({ code: 'pay_gift_card' });
    riskPoints += 70;
  } else if (input.method === 'crypto') {
    reasons.push({ code: 'pay_crypto' });
    riskPoints += 50;
  } else if (input.method === 'wire' || input.method === 'wallet') {
    reasons.push({ code: 'pay_irreversible_method' });
    riskPoints += 25;
  } else {
    reasons.push({ code: 'pay_bank_standard' });
  }

  if (input.isFirstTimeRecipient) {
    const isLarge = !Number.isNaN(amountNum) && amountNum >= 250;
    if (isLarge || input.method === 'crypto' || input.method === 'wire') {
      reasons.push({ code: 'pay_first_time_large' });
      riskPoints += 20;
    }
  }

  if (/(urgent|immediately|fine|bail|ransom|customs|arrest|secret|do not tell|confidential|فوری|جریمه|عاجل|acil|dringend|urgente|срочно|紧急|至急|긴급|तत्काल)/i.test(ref)) {
    reasons.push({ code: 'pay_urgency_reference' });
    riskPoints += 30;
  }

  const looksOfficialUtility =
    (input.method === 'card' || input.method === 'bank_transfer') &&
    !input.isFirstTimeRecipient &&
    riskPoints < 20 &&
    recipient.length >= 3;

  if (riskPoints < 20) {
    reasons.push({ code: 'pay_verified_note' });
  }

  const verdict = scoreToVerdict(riskPoints, looksOfficialUtility, false);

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
  };
}

export function analyzeQr(input: QrInput, t: TranslationPack): CheckResult {
  const payload = input.payload.trim();
  const context = input.context.trim();
  const reasons: ReasonEntry[] = [];
  const details: { label: string; value: string }[] = [];
  let riskPoints = 0;
  let isOfficial = false;
  let isPlainTextSafe = false;

  if (!payload) {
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
    };
  }

  const lower = payload.toLowerCase();
  const isPaymentUri = /^(upi|bitcoin|ethereum|litecoin|payto|solana|paypal|venmo|cashapp|pix):/i.test(lower);
  const isUrl = /^https?:\/\//i.test(lower) || /^[a-z0-9-]+\.[a-z]{2,}(\/|$)/i.test(lower);
  const isAppDownload = /\.(apk|exe|dmg|msi|ipa)(\?|$)/i.test(lower);

  if (isPaymentUri) {
    const scheme = lower.split(':')[0].toUpperCase();
    details.push({ label: 'URI scheme', value: scheme });
    reasons.push({ code: 'qr_payment_uri', detail: scheme });
    riskPoints += scheme === 'BITCOIN' || scheme === 'ETHEREUM' || scheme === 'SOLANA' ? 50 : 30;
  } else if (isUrl) {
    const urlRes = inspectUrlSignals(payload);
    details.push(...urlRes.details);
    riskPoints += urlRes.riskPoints;
    isOfficial = urlRes.isOfficial;
    if (lower.startsWith('http://')) {
      reasons.push({ code: 'qr_http_insecure' });
    }
    if (urlRes.reasons.some((r) => r.code === 'url_shortener')) {
      reasons.push({ code: 'qr_shortener' });
    }
    if (urlRes.reasons.some((r) => r.code === 'lookalike_domain' || r.code === 'suspicious_tld' || r.code === 'ip_address_host')) {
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
    riskPoints += 50;
  }

  if (context && /(parking|poster|street|metro|flyer|sticker|public|table|restaurant|cafe|park|خیابان|موقف|پارک|پبلک|парк|停车|駐車|주차|पार्किंग)/i.test(context)) {
    reasons.push({ code: 'qr_public_context' });
    if (!isOfficial) riskPoints += 15;
  }

  const verdict = scoreToVerdict(riskPoints, isOfficial, isPlainTextSafe && riskPoints < 15);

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
      whereGoes: payload.slice(0, 90),
      likelyRisk: getRiskFactorText(verdict, t),
    },
    reasonKeys: reasons,
    recommendationKey: getRecommendationKey(verdict),
    technicalDetails: details,
  };
}

export function analyzeFile(input: FileInput, t: TranslationPack): CheckResult {
  const fileName = input.fileName.trim();
  const source = input.source?.trim() ?? '';
  const reasons: ReasonEntry[] = [];
  const details: { label: string; value: string }[] = [];
  let riskPoints = 0;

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
  const ext = parts.length > 1 ? parts[parts.length - 1] : '';
  const prevExt = parts.length > 2 ? parts[parts.length - 2] : '';

  const isDoubleExt =
    parts.length >= 3 &&
    HIGH_RISK_FILE_EXTS.has(ext) &&
    (SAFE_DOC_EXTS.has(prevExt) || ['doc', 'xls', 'ppt', 'invoice', 'photo'].includes(prevExt));

  if (isDoubleExt) {
    reasons.push({ code: 'file_double_extension', detail: `.${prevExt}.${ext}` });
    riskPoints += 75;
  }

  if (HIGH_RISK_FILE_EXTS.has(ext)) {
    reasons.push({ code: 'file_high_risk_ext', detail: `.${ext}` });
    riskPoints += 65;
  } else if (MACRO_FILE_EXTS.has(ext)) {
    reasons.push({ code: 'file_macro_ext', detail: `.${ext}` });
    riskPoints += 40;
  } else if (ARCHIVE_FILE_EXTS.has(ext)) {
    reasons.push({ code: 'file_archive_ext', detail: `.${ext}` });
    riskPoints += 25;
  } else if (SAFE_DOC_EXTS.has(ext)) {
    reasons.push({ code: 'file_safe_document', detail: `.${ext}` });
  } else {
    reasons.push({ code: 'file_unknown_ext', detail: ext ? `.${ext}` : 'none' });
    riskPoints += 20;
  }

  if (source && /(chat|whatsapp|telegram|unknown|email|spam|dm|stranger|message|forum|torrent|تلگرام|واتساپ|چت|پیام|مجهول|بريد|чат|陌生|メール|채팅|चैट)/i.test(source)) {
    reasons.push({ code: 'file_untrusted_source', detail: source });
    riskPoints += 20;
  }

  if (input.sha256) {
    reasons.push({ code: 'file_sha256_computed' });
  }

  const fromOfficialStore = /(official store|app store|google play|github release|company portal|official website)/i.test(source);
  const verdict = scoreToVerdict(riskPoints, fromOfficialStore && riskPoints < 20, SAFE_DOC_EXTS.has(ext) && riskPoints === 0 && fromOfficialStore);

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
  };
}
