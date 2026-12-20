import { useEffect, useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from 'react';
import { FileUp, Info, Loader2, QrCode, RotateCcw, ShieldCheck } from 'lucide-react';
import type { CheckResult, CheckType, LanguageCode, PaymentInput } from '../types';
import type { SharedTargetPayload } from '../utils/shareTarget';
import type { TranslationPack } from '../i18n/types';
import { ACTION_COPY } from '../i18n/actions';
import { ONLINE_COPY } from '../i18n/online';
import {
  analyzeCaller,
  analyzeFile,
  analyzeLink,
  analyzeMessage,
  analyzePayment,
  analyzeQr,
  computeSha256Hex,
} from '../utils/analyzer';
import { decodeQrImageFile } from '../utils/qrDecoder';
import {
  extractFirstUrlFromMessage,
  extractLookupDomain,
  inspectDomainOnline,
  mergeOnlineIntelIntoResult,
} from '../utils/onlineInspect';

interface CheckerWorkspaceProps {
  t: TranslationPack;
  language: LanguageCode;
  activeType: CheckType;
  sharedPayload?: SharedTargetPayload | null;
  onResult: (result: CheckResult) => void;
  onClearResult: () => void;
}

export function CheckerWorkspace({
  t,
  language,
  activeType,
  sharedPayload,
  onResult,
  onClearResult,
}: CheckerWorkspaceProps) {
  const actions = ACTION_COPY[language];
  const onlineCopy = ONLINE_COPY[language];
  const lastSharedIdRef = useRef<string | null>(null);
  const [useOnlineCheck, setUseOnlineCheck] = useState(false);
  const [isCheckingOnline, setIsCheckingOnline] = useState(false);
  // Link state
  const [linkUrl, setLinkUrl] = useState('');
  const [linkSender, setLinkSender] = useState('');

  // Message state
  const [msgSender, setMsgSender] = useState('');
  const [msgText, setMsgText] = useState('');

  // Caller state
  const [callerNumber, setCallerNumber] = useState('');
  const [callerIdentity, setCallerIdentity] = useState('');
  const [callerRequest, setCallerRequest] = useState('');
  const [callerUrgency, setCallerUrgency] = useState(false);
  const [callerCodeOrMoney, setCallerCodeOrMoney] = useState(false);

  // Payment state
  const [payRecipient, setPayRecipient] = useState('');
  const [payAmount, setPayAmount] = useState('');
  const [payCurrency, setPayCurrency] = useState('USD');
  const [payMethod, setPayMethod] = useState<PaymentInput['method']>('bank_transfer');
  const [payReference, setPayReference] = useState('');
  const [payFirstTime, setPayFirstTime] = useState(false);

  // QR state
  const [qrPayload, setQrPayload] = useState('');
  const [qrContext, setQrContext] = useState('');
  const [qrStatus, setQrStatus] = useState<{ text: string; tone: 'neutral' | 'ok' | 'warn' } | null>(null);
  const [isDecodingQr, setIsDecodingQr] = useState(false);
  const [isQrDragging, setIsQrDragging] = useState(false);
  const qrFileRef = useRef<HTMLInputElement>(null);

  // File state
  const [fileName, setFileName] = useState('');
  const [fileSize, setFileSize] = useState<number | undefined>(undefined);
  const [fileMime, setFileMime] = useState<string | undefined>(undefined);
  const [fileHash, setFileHash] = useState<string | undefined>(undefined);
  const [fileSource, setFileSource] = useState('');
  const [isHashing, setIsHashing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!sharedPayload || lastSharedIdRef.current === sharedPayload.id) return;
    lastSharedIdRef.current = sharedPayload.id;
    if (sharedPayload.type === 'link') {
      setLinkUrl(sharedPayload.url);
      setLinkSender(sharedPayload.claimedSender);
    } else {
      setMsgSender(sharedPayload.sender);
      setMsgText(sharedPayload.text);
    }
  }, [sharedPayload]);

  const handleReset = () => {
    setLinkUrl('');
    setLinkSender('');
    setMsgSender('');
    setMsgText('');
    setCallerNumber('');
    setCallerIdentity('');
    setCallerRequest('');
    setCallerUrgency(false);
    setCallerCodeOrMoney(false);
    setPayRecipient('');
    setPayAmount('');
    setPayCurrency('USD');
    setPayMethod('bank_transfer');
    setPayReference('');
    setPayFirstTime(false);
    setQrPayload('');
    setQrContext('');
    setQrStatus(null);
    setFileName('');
    setFileSize(undefined);
    setFileMime(undefined);
    setFileHash(undefined);
    setFileSource('');
    onClearResult();
  };

  const applySample = (level: 'safe' | 'caution' | 'danger') => {
    if (activeType === 'link') {
      if (level === 'safe') {
        setLinkUrl('https://www.irs.gov/refunds');
        setLinkSender('Government portal');
      } else if (level === 'caution') {
        setLinkUrl('https://regional-delivery-tracker.example.org/status/9482');
        setLinkSender('Courier alert');
      } else {
        setLinkUrl('http://paypal-verify-login.xyz/confirm-card?urgent=1');
        setLinkSender('PayPal Security');
      }
    } else if (activeType === 'message') {
      if (level === 'safe') {
        setMsgSender('alerts@chase.com');
        setMsgText('Your monthly statement is ready to view at https://www.chase.com when you next sign in.');
      } else if (level === 'caution') {
        setMsgSender('+1 555 014 8821');
        setMsgText('Hi, are we still meeting tomorrow at 2pm near the main entrance?');
      } else {
        setMsgSender('security-alerts@gmail.com');
        setMsgText('URGENT: Your bank account is suspended! Share your 6-digit OTP verification code or buy a gift card within 24 hours at http://bit.ly/fix-now');
      }
    } else if (activeType === 'caller') {
      if (level === 'safe') {
        setCallerNumber('+1 800 555 0199');
        setCallerIdentity('Dental clinic reception');
        setCallerRequest('Confirm appointment time for Thursday morning');
        setCallerUrgency(false);
        setCallerCodeOrMoney(false);
      } else if (level === 'caution') {
        setCallerNumber('+44 20 7946 0192');
        setCallerIdentity('Bank fraud team');
        setCallerRequest('Verify a recent card transaction without asking for codes');
        setCallerUrgency(false);
        setCallerCodeOrMoney(false);
      } else {
        setCallerNumber('1042');
        setCallerIdentity('Tax enforcement & police');
        setCallerRequest('Immediate arrest warrant unless you read back a 6-digit OTP code and transfer funds');
        setCallerUrgency(true);
        setCallerCodeOrMoney(true);
      }
    } else if (activeType === 'payment') {
      if (level === 'safe') {
        setPayRecipient('City Water Utility');
        setPayAmount('64.20');
        setPayCurrency('USD');
        setPayMethod('bank_transfer');
        setPayReference('Monthly water bill');
        setPayFirstTime(false);
      } else if (level === 'caution') {
        setPayRecipient('Northside Repair Contractor');
        setPayAmount('480');
        setPayCurrency('USD');
        setPayMethod('wire');
        setPayReference('Deposit for roof inspection');
        setPayFirstTime(true);
      } else {
        setPayRecipient('Unknown Recovery Agent');
        setPayAmount('1200');
        setPayCurrency('USD');
        setPayMethod('gift_card');
        setPayReference('Urgent secret clearance fine — do not tell anyone');
        setPayFirstTime(true);
      }
    } else if (activeType === 'qr') {
      if (level === 'safe') {
        setQrPayload('https://www.wikipedia.org/wiki/Digital_safety');
        setQrContext('Library handout');
      } else if (level === 'caution') {
        setQrPayload('https://menu.localbistro.example/table-14');
        setQrContext('Restaurant table sticker');
      } else {
        setQrPayload('http://bit.ly/free-parking-pay.apk');
        setQrContext('Parking meter sticker on street');
      }
    } else if (activeType === 'file') {
      setFileHash(undefined);
      setFileSize(undefined);
      setFileMime(undefined);
      if (level === 'safe') {
        setFileName('safety_handbook_2026.pdf');
        setFileSource('Official website');
      } else if (level === 'caution') {
        setFileName('quarterly_report_backup.zip');
        setFileSource('Colleague email');
      } else {
        setFileName('invoice_2026.pdf.exe');
        setFileSource('Unknown direct message on Telegram');
      }
    }
  };

  const processFile = async (file: File) => {
    setFileName(file.name);
    setFileSize(file.size);
    setFileMime(file.type || 'application/octet-stream');
    setIsHashing(true);
    try {
      const digest = await computeSha256Hex(file);
      setFileHash(digest);
    } catch {
      setFileHash(undefined);
    } finally {
      setIsHashing(false);
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void processFile(file);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void processFile(file);
    }
  };

  const processQrFile = async (file: File) => {
    setIsDecodingQr(true);
    setQrStatus({ text: actions.qrDecoding, tone: 'neutral' });
    try {
      const value = await decodeQrImageFile(file);
      if (value) {
        setQrPayload(value);
        setQrStatus({ text: t.form.qr.decodedOk, tone: 'ok' });
      } else {
        setQrStatus({ text: t.form.qr.decodeFailed, tone: 'warn' });
      }
    } catch {
      setQrStatus({ text: t.form.qr.decodeFailed, tone: 'warn' });
    } finally {
      setIsDecodingQr(false);
    }
  };

  const handleQrImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void processQrFile(file);
    }
    e.target.value = '';
  };

  const handleQrDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsQrDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      void processQrFile(file);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    let result: CheckResult;
    let onlineCandidate: string | null = null;

    switch (activeType) {
      case 'link':
        result = analyzeLink({ url: linkUrl, claimedSender: linkSender }, t, language);
        onlineCandidate = extractLookupDomain(linkUrl);
        break;
      case 'message':
        result = analyzeMessage({ sender: msgSender, text: msgText }, t, language);
        {
          const embedded = extractFirstUrlFromMessage(msgText);
          onlineCandidate = embedded ? extractLookupDomain(embedded) : null;
        }
        break;
      case 'caller':
        result = analyzeCaller(
          {
            callerNumber,
            claimedIdentity: callerIdentity,
            requestSummary: callerRequest,
            hasUrgency: callerUrgency,
            askedForCodeOrMoney: callerCodeOrMoney,
          },
          t
        );
        break;
      case 'payment':
        result = analyzePayment(
          {
            recipient: payRecipient,
            amount: payAmount,
            currency: payCurrency,
            method: payMethod,
            reference: payReference,
            isFirstTimeRecipient: payFirstTime,
          },
          t
        );
        break;
      case 'qr':
        result = analyzeQr({ payload: qrPayload, context: qrContext }, t, language);
        onlineCandidate = extractLookupDomain(qrPayload);
        break;
      case 'file':
        result = analyzeFile(
          {
            fileName,
            fileSize,
            mimeType: fileMime,
            sha256: fileHash,
            source: fileSource,
          },
          t
        );
        break;
    }

    if (useOnlineCheck && onlineCandidate) {
      setIsCheckingOnline(true);
      try {
        const intel = await inspectDomainOnline(onlineCandidate);
        if (intel) {
          onResult(mergeOnlineIntelIntoResult(result, intel, t));
        } else {
          onResult({ ...result, onlineFallback: true });
        }
      } finally {
        setIsCheckingOnline(false);
      }
      return;
    }

    onResult(result);
  };

  const canSubmit = (): boolean => {
    switch (activeType) {
      case 'link':
        return linkUrl.trim().length > 0;
      case 'message':
        return msgText.trim().length > 0;
      case 'caller':
        return (callerNumber.trim() || callerIdentity.trim() || callerRequest.trim()).length > 0;
      case 'payment':
        return (payRecipient.trim() || payAmount.trim()).length > 0;
      case 'qr':
        return qrPayload.trim().length > 0;
      case 'file':
        return fileName.trim().length > 0 && !isHashing;
    }
  };

  const inputClass =
    'w-full bg-white border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus-visible:ring-2 focus-visible:ring-blue-600/30 transition-colors';

  const labelClass = 'block text-xs sm:text-[13px] font-medium text-slate-700 mb-1.5';

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between h-full"
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 mb-5">
          <h3 className="text-base font-semibold text-slate-900">
            {t.cards[activeType].title}
          </h3>
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-slate-500 me-1 hidden sm:inline">{t.form.loadExample}</span>
            {(['safe', 'caution', 'danger'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => applySample(lvl)}
                className="px-2.5 py-1 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-medium transition-colors whitespace-nowrap cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                {t.form.exampleLabels[lvl]}
              </button>
            ))}
          </div>
        </div>

        {/* LINK */}
        {activeType === 'link' && (
          <div className="space-y-4">
            <div>
              <label htmlFor="hs-link-url" className={labelClass}>
                {t.form.link.urlLabel}
              </label>
              <input
                id="hs-link-url"
                type="text"
                dir="ltr"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder={t.form.link.urlPlaceholder}
                className={`${inputClass} font-mono text-[13px]`}
              />
            </div>
            <div>
              <label htmlFor="hs-link-sender" className={labelClass}>
                {t.form.link.senderLabel}{' '}
                <span className="text-slate-400 font-normal">({t.form.optional})</span>
              </label>
              <input
                id="hs-link-sender"
                type="text"
                value={linkSender}
                onChange={(e) => setLinkSender(e.target.value)}
                placeholder={t.form.link.senderPlaceholder}
                className={inputClass}
              />
            </div>
          </div>
        )}

        {/* MESSAGE */}
        {activeType === 'message' && (
          <div className="space-y-4">
            <div>
              <label htmlFor="hs-msg-sender" className={labelClass}>
                {t.form.message.senderLabel}{' '}
                <span className="text-slate-400 font-normal">({t.form.optional})</span>
              </label>
              <input
                id="hs-msg-sender"
                type="text"
                value={msgSender}
                onChange={(e) => setMsgSender(e.target.value)}
                placeholder={t.form.message.senderPlaceholder}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="hs-msg-text" className={labelClass}>
                {t.form.message.textLabel}
              </label>
              <textarea
                id="hs-msg-text"
                rows={5}
                value={msgText}
                onChange={(e) => setMsgText(e.target.value)}
                placeholder={t.form.message.textPlaceholder}
                className={`${inputClass} resize-y`}
              />
            </div>
          </div>
        )}

        {/* CALLER */}
        {activeType === 'caller' && (
          <div className="space-y-4">
            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed">
              <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" aria-hidden="true" />
              <p>{t.form.caller.notice}</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="hs-caller-num" className={labelClass}>
                  {t.form.caller.numberLabel}
                </label>
                <input
                  id="hs-caller-num"
                  type="text"
                  dir="ltr"
                  value={callerNumber}
                  onChange={(e) => setCallerNumber(e.target.value)}
                  placeholder={t.form.caller.numberPlaceholder}
                  className={`${inputClass} font-mono text-[13px]`}
                />
              </div>
              <div>
                <label htmlFor="hs-caller-id" className={labelClass}>
                  {t.form.caller.identityLabel}
                </label>
                <input
                  id="hs-caller-id"
                  type="text"
                  value={callerIdentity}
                  onChange={(e) => setCallerIdentity(e.target.value)}
                  placeholder={t.form.caller.identityPlaceholder}
                  className={inputClass}
                />
              </div>
            </div>
            <div>
              <label htmlFor="hs-caller-req" className={labelClass}>
                {t.form.caller.requestLabel}
              </label>
              <textarea
                id="hs-caller-req"
                rows={3}
                value={callerRequest}
                onChange={(e) => setCallerRequest(e.target.value)}
                placeholder={t.form.caller.requestPlaceholder}
                className={inputClass}
              />
            </div>
            <div className="space-y-2.5 pt-1">
              <label className="flex items-start gap-2.5 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={callerUrgency}
                  onChange={(e) => setCallerUrgency(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                />
                <span>{t.form.caller.urgencyToggle}</span>
              </label>
              <label className="flex items-start gap-2.5 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={callerCodeOrMoney}
                  onChange={(e) => setCallerCodeOrMoney(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                />
                <span>{t.form.caller.codeOrMoneyToggle}</span>
              </label>
            </div>
          </div>
        )}

        {/* PAYMENT */}
        {activeType === 'payment' && (
          <div className="space-y-4">
            <div>
              <label htmlFor="hs-pay-recipient" className={labelClass}>
                {t.form.payment.recipientLabel}
              </label>
              <input
                id="hs-pay-recipient"
                type="text"
                value={payRecipient}
                onChange={(e) => setPayRecipient(e.target.value)}
                placeholder={t.form.payment.recipientPlaceholder}
                className={inputClass}
              />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="hs-pay-amount" className={labelClass}>
                  {t.form.payment.amountLabel}
                </label>
                <input
                  id="hs-pay-amount"
                  type="text"
                  inputMode="decimal"
                  dir="ltr"
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  placeholder="250.00"
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>
              <div>
                <label htmlFor="hs-pay-currency" className={labelClass}>
                  {t.form.payment.currencyLabel}
                </label>
                <select
                  id="hs-pay-currency"
                  value={payCurrency}
                  onChange={(e) => setPayCurrency(e.target.value)}
                  className={inputClass}
                >
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  <option value="GBP">GBP</option>
                  <option value="TRY">TRY</option>
                  <option value="AED">AED</option>
                  <option value="INR">INR</option>
                  <option value="JPY">JPY</option>
                  <option value="KRW">KRW</option>
                  <option value="CNY">CNY</option>
                </select>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <label htmlFor="hs-pay-method" className={labelClass}>
                  {t.form.payment.methodLabel}
                </label>
                <select
                  id="hs-pay-method"
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value as PaymentInput['method'])}
                  className={inputClass}
                >
                  {(['bank_transfer', 'card', 'wire', 'wallet', 'crypto', 'gift_card'] as const).map((m) => (
                    <option key={m} value={m}>
                      {t.form.payment.methods[m]}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="hs-pay-ref" className={labelClass}>
                {t.form.payment.referenceLabel}{' '}
                <span className="text-slate-400 font-normal">({t.form.optional})</span>
              </label>
              <input
                id="hs-pay-ref"
                type="text"
                value={payReference}
                onChange={(e) => setPayReference(e.target.value)}
                placeholder={t.form.payment.referencePlaceholder}
                className={inputClass}
              />
            </div>
            <label className="flex items-start gap-2.5 text-sm text-slate-700 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={payFirstTime}
                onChange={(e) => setPayFirstTime(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
              />
              <span>{t.form.payment.firstTimeToggle}</span>
            </label>
          </div>
        )}

        {/* QR CODE */}
        {activeType === 'qr' && (
          <div className="space-y-4">
            <div>
              <label htmlFor="hs-qr-payload" className={labelClass}>
                {t.form.qr.payloadLabel}
              </label>
              <textarea
                id="hs-qr-payload"
                rows={3}
                dir="ltr"
                value={qrPayload}
                onChange={(e) => setQrPayload(e.target.value)}
                placeholder={t.form.qr.payloadPlaceholder}
                className={`${inputClass} font-mono text-[13px]`}
              />
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsQrDragging(true);
              }}
              onDragLeave={() => setIsQrDragging(false)}
              onDrop={handleQrDrop}
              onClick={() => qrFileRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  qrFileRef.current?.click();
                }
              }}
              className={`border border-dashed rounded-lg p-4 flex flex-col sm:flex-row sm:items-center gap-3 cursor-pointer transition-colors ${
                isQrDragging
                  ? 'border-blue-700 bg-blue-50/40'
                  : 'border-slate-300 bg-slate-50 hover:border-slate-400'
              }`}
            >
              <input
                ref={qrFileRef}
                type="file"
                accept="image/*"
                onChange={handleQrImageUpload}
                className="hidden"
              />
              <span className="w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-700 shrink-0">
                {isDecodingQr ? (
                  <Loader2 className="w-4 h-4 animate-spin text-blue-700" aria-hidden="true" />
                ) : (
                  <QrCode className="w-4 h-4" aria-hidden="true" />
                )}
              </span>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-medium text-slate-800">
                  {t.form.qr.uploadImage}
                </p>
                <p className="text-xs text-slate-500">{t.form.qr.decodingNote}</p>
              </div>
            </div>

            {qrStatus && (
              <p
                role="status"
                className={`text-xs rounded-md px-3 py-2 border ${
                  qrStatus.tone === 'ok'
                    ? 'text-emerald-800 bg-emerald-50 border-emerald-200'
                    : qrStatus.tone === 'warn'
                    ? 'text-amber-800 bg-amber-50 border-amber-200'
                    : 'text-slate-700 bg-slate-50 border-slate-200'
                }`}
              >
                {qrStatus.text}
              </p>
            )}

            <div>
              <label htmlFor="hs-qr-context" className={labelClass}>
                {t.form.qr.contextLabel}{' '}
                <span className="text-slate-400 font-normal">({t.form.optional})</span>
              </label>
              <input
                id="hs-qr-context"
                type="text"
                value={qrContext}
                onChange={(e) => setQrContext(e.target.value)}
                placeholder={t.form.qr.contextPlaceholder}
                className={inputClass}
              />
            </div>
          </div>
        )}

        {/* FILE / APP */}
        {activeType === 'file' && (
          <div className="space-y-4">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              className={`border border-dashed rounded-lg p-5 text-center cursor-pointer transition-colors ${
                isDragging
                  ? 'border-blue-700 bg-blue-50/40'
                  : 'border-slate-300 bg-slate-50 hover:border-slate-400'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                onChange={handleFileChange}
                className="hidden"
              />
              {isHashing ? (
                <Loader2 className="w-5 h-5 mx-auto text-blue-700 animate-spin mb-2" aria-hidden="true" />
              ) : (
                <FileUp className="w-5 h-5 mx-auto text-slate-500 mb-2" aria-hidden="true" />
              )}
              <p className="text-sm font-medium text-slate-800">
                {isHashing ? t.form.file.hashing : t.form.file.dropTitle}
              </p>
              <p className="mt-1 text-xs text-slate-500">{t.form.file.dropSubtitle}</p>
            </div>

            {fileHash && (
              <div className="text-xs bg-slate-50 border border-slate-200 rounded-md p-2.5">
                <span className="font-medium text-slate-700">{t.form.file.hashLabel}: </span>
                <span className="font-mono text-slate-800 break-all">{fileHash}</span>
              </div>
            )}

            <div className="pt-1">
              <label htmlFor="hs-file-name" className={labelClass}>
                {t.form.file.nameLabel}
              </label>
              <input
                id="hs-file-name"
                type="text"
                dir="ltr"
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                placeholder={t.form.file.namePlaceholder}
                className={`${inputClass} font-mono text-[13px]`}
              />
            </div>
            <div>
              <label htmlFor="hs-file-source" className={labelClass}>
                {t.form.file.sourceLabel}{' '}
                <span className="text-slate-400 font-normal">({t.form.optional})</span>
              </label>
              <input
                id="hs-file-source"
                type="text"
                value={fileSource}
                onChange={(e) => setFileSource(e.target.value)}
                placeholder={t.form.file.sourcePlaceholder}
                className={inputClass}
              />
            </div>
          </div>
        )}
      </div>

      {/* Optional online domain check (link / message / qr only; files stay strictly local) */}
      {(activeType === 'link' || activeType === 'message' || activeType === 'qr') && (
        <div className="mt-5 pt-4 border-t border-slate-100">
          <label className="flex items-start gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={useOnlineCheck}
              onChange={(e) => setUseOnlineCheck(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
            />
            <span className="min-w-0">
              <span className="block text-xs sm:text-[13px] font-medium text-slate-800">
                {onlineCopy.toggleLabel}
              </span>
              <span className="block mt-0.5 text-[11px] sm:text-xs text-slate-500 leading-relaxed">
                {onlineCopy.privacyDisclosure}
              </span>
            </span>
          </label>
        </div>
      )}

      {/* Action footer */}
      <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={!canSubmit() || isCheckingOnline}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[42px] rounded-lg bg-blue-700 hover:bg-blue-800 disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed text-white text-sm font-medium transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
        >
          {isCheckingOnline ? (
            <Loader2 className="w-4 h-4 shrink-0 animate-spin" aria-hidden="true" />
          ) : (
            <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
          )}
          <span className="whitespace-nowrap">
            {isCheckingOnline ? onlineCopy.checking : t.form.checkNow}
          </span>
        </button>

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span className="whitespace-nowrap">{t.form.reset}</span>
        </button>
      </div>
    </form>
  );
}
