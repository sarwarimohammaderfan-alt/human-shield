export type LanguageCode =
  | 'en'
  | 'fa'
  | 'ar'
  | 'ur'
  | 'tr'
  | 'de'
  | 'fr'
  | 'es'
  | 'pt'
  | 'it'
  | 'ru'
  | 'zh'
  | 'ja'
  | 'ko'
  | 'hi';

export type TextDirection = 'ltr' | 'rtl';

export interface LanguageMeta {
  code: LanguageCode;
  nativeName: string;
  englishName: string;
  dir: TextDirection;
}

export type CheckType =
  | 'link'
  | 'message'
  | 'caller'
  | 'payment'
  | 'qr'
  | 'file';

export type VerdictStatus =
  | 'verified'
  | 'not_yet_verified'
  | 'suspicious'
  | 'dangerous';

export type PlanId = 'free' | 'pro' | 'family' | 'business';

export interface LinkInput {
  url: string;
  claimedSender?: string;
}

export interface MessageInput {
  sender: string;
  text: string;
}

export interface CallerInput {
  callerNumber: string;
  claimedIdentity: string;
  requestSummary: string;
  hasUrgency: boolean;
  askedForCodeOrMoney: boolean;
}

export interface PaymentInput {
  recipient: string;
  amount: string;
  currency: string;
  method: 'bank_transfer' | 'card' | 'crypto' | 'wallet' | 'gift_card' | 'wire';
  reference: string;
  isFirstTimeRecipient: boolean;
}

export interface QrInput {
  payload: string;
  context: string;
}

export interface FileInput {
  fileName: string;
  fileSize?: number;
  mimeType?: string;
  sha256?: string;
  source?: string;
}

export interface FourFactorAnswers {
  whoSent: string;
  whatAsked: string;
  whereGoes: string;
  likelyRisk: string;
}

export interface OnlineRdapSummary {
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

export interface OnlineTxtCheck {
  available: boolean;
  present: boolean;
  record?: string;
  policy?: string;
}

export interface OnlineDnsSummary {
  available: boolean;
  status?: number;
  a: string[];
  aaaa: string[];
  mx: string[];
  hasMailRecords: boolean;
  privateIpDetected: boolean;
  spf?: OnlineTxtCheck;
  dmarc?: OnlineTxtCheck;
}

export interface OnlineCheckIntel {
  domain: string;
  apexDomain?: string;
  checkedAt: string;
  cached: boolean;
  rdap: OnlineRdapSummary;
  dns: OnlineDnsSummary;
  riskSignals: string[];
  unavailableChecks?: string[];
  privacyNote?: string;
  disclaimer?: string;
}

export type SignalSeverity = 'weak' | 'moderate' | 'strong' | 'critical';

export interface TriggeredSignal {
  id: string;
  severity: SignalSeverity;
  weight: number;
  label: string;
  detail?: string;
}

export interface ScoreBreakdown {
  score: number;
  rawScore: number;
  cappedBy?: 'single_weak_signal' | 'requires_multi_signal';
  verdict: VerdictStatus;
  signals: TriggeredSignal[];
  unavailableChecks: string[];
}

export interface CheckResult {
  id: string;
  type: CheckType;
  timestamp: string;
  verdict: VerdictStatus;
  inputSummary: string;
  rawInput: Record<string, string | number | boolean | undefined>;
  factors: FourFactorAnswers;
  reasonKeys: ReasonEntry[];
  recommendationKey: RecommendationKey;
  technicalDetails?: { label: string; value: string }[];
  sha256Hash?: string;
  registrableDomain?: string;
  scoreBreakdown?: ScoreBreakdown;
  onlineIntel?: OnlineCheckIntel;
  onlineFallback?: boolean;
}

export type ReasonCode =
  | 'https_present'
  | 'http_insecure'
  | 'known_official_domain'
  | 'ip_address_host'
  | 'punycode_idn'
  | 'url_shortener'
  | 'suspicious_tld'
  | 'lookalike_domain'
  | 'excessive_subdomains'
  | 'embedded_credentials'
  | 'url_invalid'
  | 'unverified_domain'
  | 'suspicious_path_keywords'
  | 'msg_otp_request'
  | 'msg_urgency'
  | 'msg_money_transfer'
  | 'msg_credential_request'
  | 'msg_embedded_link'
  | 'msg_gift_crypto'
  | 'msg_prize_threat'
  | 'msg_sender_mismatch'
  | 'msg_no_red_flags'
  | 'msg_short_context'
  | 'caller_code_or_money'
  | 'caller_urgency'
  | 'caller_spoof_risk'
  | 'caller_official_unconfirmed'
  | 'caller_short_number'
  | 'caller_future_audio'
  | 'caller_no_red_flags'
  | 'pay_irreversible_method'
  | 'pay_gift_card'
  | 'pay_crypto'
  | 'pay_first_time_large'
  | 'pay_urgency_reference'
  | 'pay_missing_recipient'
  | 'pay_bank_standard'
  | 'pay_verified_note'
  | 'qr_payment_uri'
  | 'qr_http_insecure'
  | 'qr_shortener'
  | 'qr_suspicious_domain'
  | 'qr_app_download'
  | 'qr_plain_text'
  | 'qr_official_domain'
  | 'qr_public_context'
  | 'qr_invalid_empty'
  | 'file_double_extension'
  | 'file_high_risk_ext'
  | 'file_macro_ext'
  | 'file_archive_ext'
  | 'file_safe_document'
  | 'file_unknown_ext'
  | 'file_sha256_computed'
  | 'file_untrusted_source';

export interface ReasonEntry {
  code: ReasonCode;
  detail?: string;
}

export type RecommendationKey =
  | 'rec_verified'
  | 'rec_not_yet_verified'
  | 'rec_suspicious'
  | 'rec_dangerous';
