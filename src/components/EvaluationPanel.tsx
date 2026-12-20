import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Globe,
  HelpCircle,
  MessageSquareText,
  Printer,
  ShieldAlert,
  ShieldCheck,
  ShieldX,
} from 'lucide-react';
import type { CheckResult, LanguageCode, VerdictStatus } from '../types';
import type { TranslationPack } from '../i18n/types';
import { ACTION_COPY } from '../i18n/actions';
import { ONLINE_COPY } from '../i18n/online';

interface EvaluationPanelProps {
  t: TranslationPack;
  language: LanguageCode;
  result: CheckResult | null;
}

const VERDICT_STYLES: Record<
  VerdictStatus,
  {
    bg: string;
    border: string;
    text: string;
    Icon: typeof ShieldCheck;
  }
> = {
  verified: {
    bg: 'bg-emerald-50',
    border: 'border-emerald-200',
    text: 'text-emerald-800',
    Icon: ShieldCheck,
  },
  not_yet_verified: {
    bg: 'bg-slate-100',
    border: 'border-slate-300',
    text: 'text-slate-800',
    Icon: HelpCircle,
  },
  suspicious: {
    bg: 'bg-amber-50',
    border: 'border-amber-200',
    text: 'text-amber-800',
    Icon: AlertTriangle,
  },
  dangerous: {
    bg: 'bg-red-50',
    border: 'border-red-200',
    text: 'text-red-800',
    Icon: ShieldX,
  },
};

async function copyTextReliable(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

export function EvaluationPanel({ t, language, result }: EvaluationPanelProps) {
  const [copiedHash, setCopiedHash] = useState(false);
  const [copiedReply, setCopiedReply] = useState(false);
  const actions = ACTION_COPY[language];
  const onlineCopy = ONLINE_COPY[language];

  const handleCopyHash = async (hash: string) => {
    if (await copyTextReliable(hash)) {
      setCopiedHash(true);
      window.setTimeout(() => setCopiedHash(false), 1800);
    }
  };

  const handleCopySafeReply = async () => {
    if (await copyTextReliable(actions.safeReplyTemplate)) {
      setCopiedReply(true);
      window.setTimeout(() => setCopiedReply(false), 2400);
    }
  };

  const handlePrintReport = () => {
    window.print();
  };

  if (!result) {
    return (
      <div
        id="evaluation"
        className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between h-full print:hidden"
      >
        <div>
          <h3 className="text-base font-semibold text-slate-900">{t.evaluation.title}</h3>
          <div className="mt-8 mb-6 flex flex-col items-start">
            <span className="w-10 h-10 rounded-lg bg-slate-100 text-slate-500 flex items-center justify-center mb-4">
              <ShieldAlert className="w-5 h-5" aria-hidden="true" />
            </span>
            <p className="text-[15px] font-medium text-slate-900">{t.evaluation.emptyTitle}</p>
            <p className="mt-1.5 text-sm text-slate-600 leading-relaxed max-w-md">
              {t.evaluation.emptySubtitle}
            </p>
          </div>
        </div>

        <div className="pt-5 border-t border-slate-100">
          <p className="text-xs font-semibold text-slate-500 mb-3">
            {t.evaluation.fourFactorsTitle}
          </p>
          <ol className="space-y-2.5 text-sm text-slate-700">
            <li className="flex items-baseline gap-2.5">
              <span className="font-mono text-xs text-slate-400 tabular-nums">1.</span>
              <span>{t.evaluation.factors.q1}</span>
            </li>
            <li className="flex items-baseline gap-2.5">
              <span className="font-mono text-xs text-slate-400 tabular-nums">2.</span>
              <span>{t.evaluation.factors.q2}</span>
            </li>
            <li className="flex items-baseline gap-2.5">
              <span className="font-mono text-xs text-slate-400 tabular-nums">3.</span>
              <span>{t.evaluation.factors.q3}</span>
            </li>
            <li className="flex items-baseline gap-2.5">
              <span className="font-mono text-xs text-slate-400 tabular-nums">4.</span>
              <span>{t.evaluation.factors.q4}</span>
            </li>
          </ol>
        </div>
      </div>
    );
  }

  const vStyle = VERDICT_STYLES[result.verdict];
  const VerdictIcon = vStyle.Icon;
  const fullTimestamp = new Date(result.timestamp).toLocaleString([], {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div
      id="evaluation"
      className="hs-printable-report bg-white border border-slate-200 rounded-xl p-6 flex flex-col gap-5 h-full"
    >
      {/* Print-only report title & checked metadata */}
      <div className="hidden print:block pb-4 border-b-2 border-slate-900">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-slate-900" aria-hidden="true" />
            <span className="text-lg font-bold tracking-tight text-slate-900">{t.brand}</span>
          </div>
          <span className="text-xs font-mono text-slate-600 tabular-nums">{fullTimestamp}</span>
        </div>
        <h2 className="mt-2 text-base font-semibold text-slate-900">{actions.reportHeading}</h2>
        <div className="mt-3 grid grid-cols-1 gap-1 text-xs text-slate-700">
          <p>
            <span className="font-semibold text-slate-900">{actions.checkedItemLabel}: </span>
            <span className="font-mono break-all">{result.inputSummary}</span>
          </p>
          <p>
            <span className="font-semibold text-slate-900">{actions.timestampLabel}: </span>
            <span className="font-mono tabular-nums">{fullTimestamp}</span>
          </p>
        </div>
      </div>

      {/* Top verdict header & badge */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3 print:hidden">
          <h3 className="text-base font-semibold text-slate-900">{t.evaluation.title}</h3>
          <span className="text-xs font-mono text-slate-500 tabular-nums">
            {fullTimestamp}
          </span>
        </div>

        <div
          role="status"
          aria-live="polite"
          className={`rounded-lg border p-4 ${vStyle.bg} ${vStyle.border}`}
        >
          <div className="flex items-center gap-2.5 flex-wrap">
            <VerdictIcon className={`w-5 h-5 shrink-0 ${vStyle.text}`} aria-hidden="true" />
            <span className={`text-base font-bold tracking-tight ${vStyle.text}`}>
              {t.verdicts[result.verdict]}
            </span>
            <span className="text-xs text-slate-500">·</span>
            <span className="text-xs font-medium text-slate-600">{t.cards[result.type].title}</span>
          </div>
          <p className="mt-2 text-sm text-slate-700 leading-relaxed">
            {t.verdictSubtitles[result.verdict]}
          </p>
        </div>

        {/* Action buttons: Copy Safe Reply & Print / Save PDF Report */}
        <div className="mt-3.5 flex flex-wrap items-center gap-2.5 print:hidden">
          <button
            type="button"
            onClick={handleCopySafeReply}
            className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
              copiedReply
                ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                : 'bg-slate-900 border-slate-900 text-white hover:bg-slate-800'
            }`}
          >
            {copiedReply ? (
              <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <MessageSquareText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>{copiedReply ? actions.safeReplyCopied : actions.copySafeReply}</span>
          </button>

          <button
            type="button"
            onClick={handlePrintReport}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-lg text-xs font-medium border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 transition-colors cursor-pointer whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <Printer className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{actions.printReport}</span>
          </button>
        </div>
      </div>

      {/* Transparent weighted risk score & triggered signals */}
      {result.scoreBreakdown && (
        <div className="border-t border-slate-100 pt-4">
          <div className="flex items-baseline justify-between gap-2 mb-2">
            <h4 className="text-xs font-semibold text-slate-700">{onlineCopy.scoreTitle}</h4>
            <span className="text-xs font-mono tabular-nums text-slate-800">
              {result.scoreBreakdown.score} {onlineCopy.scoreOutOf}
            </span>
          </div>

          {result.scoreBreakdown.cappedBy && (
            <p className="mb-2 text-[11px] text-slate-600 bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5">
              {result.scoreBreakdown.cappedBy === 'single_weak_signal'
                ? onlineCopy.cappedWeakNote
                : onlineCopy.cappedMultiNote}
            </p>
          )}

          {result.scoreBreakdown.signals.length > 0 ? (
            <ul className="space-y-1 text-xs text-slate-700">
              {result.scoreBreakdown.signals.map((sig, i) => (
                <li
                  key={`${sig.id}_${i}`}
                  className="flex items-baseline justify-between gap-2 py-0.5 border-b border-slate-50 last:border-b-0"
                >
                  <span className="min-w-0 break-words">
                    <span className="font-medium text-slate-800">{sig.label}</span>
                    {sig.detail && (
                      <span className="ms-1.5 font-mono text-[11px] text-slate-500 break-all">
                        ({sig.detail})
                      </span>
                    )}
                  </span>
                  <span className="shrink-0 font-mono text-[11px] text-slate-500 tabular-nums whitespace-nowrap">
                    {onlineCopy.severityLabels[sig.severity]} · +{sig.weight}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-500">{onlineCopy.noSignals}</p>
          )}

          {result.scoreBreakdown.unavailableChecks.length > 0 && (
            <p className="mt-2 text-[11px] text-slate-500">
              <span className="font-medium">{onlineCopy.unavailableTitle}: </span>
              <span className="font-mono">{result.scoreBreakdown.unavailableChecks.join(', ')}</span>
            </p>
          )}
        </div>
      )}

      {/* 4-Factor evaluation panel */}
      <div className="border-t border-slate-100 pt-4">
        <h4 className="text-sm font-semibold text-slate-900 mb-2.5">
          {t.evaluation.fourFactorsTitle}
        </h4>
        <dl className="divide-y divide-slate-100">
          {[
            { num: '1', q: t.evaluation.factors.q1, a: result.factors.whoSent },
            { num: '2', q: t.evaluation.factors.q2, a: result.factors.whatAsked },
            { num: '3', q: t.evaluation.factors.q3, a: result.factors.whereGoes },
            { num: '4', q: t.evaluation.factors.q4, a: result.factors.likelyRisk },
          ].map((item) => (
            <div key={item.num} className="py-2 grid grid-cols-1 gap-0.5">
              <dt className="text-xs font-medium text-slate-500 flex items-baseline gap-1.5">
                <span className="font-mono tabular-nums text-slate-400">({item.num})</span>
                <span>{item.q}</span>
              </dt>
              <dd className="text-sm text-slate-900 break-words leading-snug ps-6">
                {item.a}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      {/* Plain-language reasons */}
      <div className="border-t border-slate-100 pt-4">
        <h4 className="text-sm font-semibold text-slate-900 mb-2">
          {t.evaluation.reasonsTitle}
        </h4>
        <ul className="space-y-1.5 text-sm text-slate-700 leading-relaxed list-disc ps-5">
          {result.reasonKeys.map((entry, idx) => (
            <li key={`${entry.code}_${idx}`}>
              <span>{t.reasons[entry.code]}</span>
              {entry.detail && (
                <span className="ms-1.5 font-mono text-xs text-slate-500 break-all">
                  ({entry.detail})
                </span>
              )}
            </li>
          ))}
        </ul>
      </div>

      {/* Recommended next step */}
      <div className="border-t border-slate-100 pt-4">
        <h4 className="text-sm font-semibold text-slate-900 mb-1.5">
          {t.evaluation.recommendationTitle}
        </h4>
        <p className="text-sm text-slate-700 leading-relaxed">
          {t.recommendations[result.recommendationKey]}
        </p>
      </div>

      {/* Local SHA-256 hash block if present */}
      {result.sha256Hash && (
        <div className="border-t border-slate-100 pt-4">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <h4 className="text-xs font-semibold text-slate-700">{t.form.file.hashLabel}</h4>
            <button
              type="button"
              onClick={() => handleCopyHash(result.sha256Hash!)}
              aria-label={copiedHash ? 'SHA-256 copied' : 'Copy SHA-256'}
              title={copiedHash ? 'SHA-256 copied' : 'Copy SHA-256'}
              className="inline-flex items-center gap-1 p-1.5 rounded-md text-blue-700 hover:bg-blue-50 cursor-pointer transition-colors print:hidden"
            >
              {copiedHash ? (
                <Check className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Copy className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>
          <code className="block bg-slate-50 border border-slate-200 rounded-md p-2.5 text-[11px] sm:text-xs font-mono text-slate-800 break-all select-all">
            {result.sha256Hash}
          </code>
          <p className="mt-1.5 text-[11px] text-slate-500">{t.form.file.hashPrivacyNote}</p>
        </div>
      )}

      {/* Optional online domain intelligence (RDAP + DNS) or seamless local fallback note */}
      {result.onlineIntel && (
        <div className="border-t border-slate-100 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <h4 className="text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
              <span>{onlineCopy.sectionTitle}</span>
            </h4>
            <span className="text-[11px] text-slate-500">
              {onlineCopy.sourceOnline} · {result.onlineIntel.cached ? onlineCopy.cachedLabel : onlineCopy.liveLabel}
            </span>
          </div>

          <div className="space-y-2 text-xs">
            {result.onlineIntel.rdap.isNewlyRegistered && (
              <p className="text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-2.5 py-1.5">
                {onlineCopy.rdapNewDomain}
              </p>
            )}
            {result.onlineIntel.dns.privateIpDetected && (
              <p className="text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-2.5 py-1.5">
                {onlineCopy.dnsPrivateIp}
              </p>
            )}
            {result.onlineIntel.dns.available &&
              result.onlineIntel.dns.a.length === 0 &&
              result.onlineIntel.dns.aaaa.length === 0 && (
                <p className="text-slate-700 bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5">
                  {onlineCopy.dnsNoRecords}
                </p>
              )}

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5">
              {result.onlineIntel.apexDomain && (
                <div className="flex items-baseline gap-2 min-w-0 sm:col-span-2">
                  <dt className="text-slate-500 shrink-0">{onlineCopy.apexDomainLabel}:</dt>
                  <dd className="font-mono text-slate-800 truncate">{result.onlineIntel.apexDomain}</dd>
                </div>
              )}

              {result.onlineIntel.rdap.available && result.onlineIntel.rdap.ageDays !== undefined ? (
                <div className="flex items-baseline gap-2 min-w-0">
                  <dt className="text-slate-500 shrink-0">{onlineCopy.rdapAgeLabel}:</dt>
                  <dd className="font-mono text-slate-800 tabular-nums">
                    {result.onlineIntel.rdap.ageDays} {onlineCopy.rdapDaysSuffix}
                  </dd>
                </div>
              ) : (
                <div className="sm:col-span-2 text-slate-600">{onlineCopy.rdapUnavailable}</div>
              )}

              {result.onlineIntel.rdap.createdAt && (
                <div className="flex items-baseline gap-2 min-w-0">
                  <dt className="text-slate-500 shrink-0">{onlineCopy.rdapCreatedLabel}:</dt>
                  <dd className="font-mono text-slate-800 tabular-nums truncate">
                    {result.onlineIntel.rdap.createdAt.slice(0, 10)}
                  </dd>
                </div>
              )}

              {result.onlineIntel.rdap.registrar && (
                <div className="flex items-baseline gap-2 min-w-0 sm:col-span-2">
                  <dt className="text-slate-500 shrink-0">{onlineCopy.rdapRegistrarLabel}:</dt>
                  <dd className="text-slate-800 truncate">{result.onlineIntel.rdap.registrar}</dd>
                </div>
              )}

              {result.onlineIntel.rdap.status.length > 0 && (
                <div className="flex items-baseline gap-2 min-w-0 sm:col-span-2">
                  <dt className="text-slate-500 shrink-0">{onlineCopy.rdapStatusLabel}:</dt>
                  <dd className="font-mono text-[11px] text-slate-700 break-words">
                    {result.onlineIntel.rdap.status.slice(0, 3).join(', ')}
                  </dd>
                </div>
              )}

              {result.onlineIntel.dns.a.length > 0 && (
                <div className="flex items-baseline gap-2 min-w-0">
                  <dt className="text-slate-500 shrink-0">{onlineCopy.dnsLabelA}:</dt>
                  <dd className="font-mono text-slate-800 truncate" title={result.onlineIntel.dns.a.join(', ')}>
                    {result.onlineIntel.dns.a.slice(0, 2).join(', ')}
                  </dd>
                </div>
              )}

              {result.onlineIntel.dns.aaaa.length > 0 && (
                <div className="flex items-baseline gap-2 min-w-0">
                  <dt className="text-slate-500 shrink-0">{onlineCopy.dnsLabelAAAA}:</dt>
                  <dd className="font-mono text-slate-800 truncate" title={result.onlineIntel.dns.aaaa.join(', ')}>
                    {result.onlineIntel.dns.aaaa.slice(0, 1).join(', ')}
                  </dd>
                </div>
              )}

              {result.onlineIntel.dns.mx.length > 0 && (
                <div className="flex items-baseline gap-2 min-w-0 sm:col-span-2">
                  <dt className="text-slate-500 shrink-0">{onlineCopy.dnsLabelMX}:</dt>
                  <dd className="font-mono text-slate-800 truncate" title={result.onlineIntel.dns.mx.join(', ')}>
                    {result.onlineIntel.dns.mx.slice(0, 2).join(', ')}
                  </dd>
                </div>
              )}

              {result.onlineIntel.dns.spf && (
                <div className="flex items-baseline gap-2 min-w-0">
                  <dt className="text-slate-500 shrink-0">{onlineCopy.dnsLabelSpf}:</dt>
                  <dd className="text-slate-800">
                    {!result.onlineIntel.dns.spf.available
                      ? onlineCopy.dnsUnavailable
                      : result.onlineIntel.dns.spf.present
                      ? onlineCopy.dnsPresent
                      : onlineCopy.dnsMissing}
                  </dd>
                </div>
              )}

              {result.onlineIntel.dns.dmarc && (
                <div className="flex items-baseline gap-2 min-w-0">
                  <dt className="text-slate-500 shrink-0">{onlineCopy.dnsLabelDmarc}:</dt>
                  <dd className="text-slate-800">
                    {!result.onlineIntel.dns.dmarc.available
                      ? onlineCopy.dnsUnavailable
                      : result.onlineIntel.dns.dmarc.present
                      ? `${onlineCopy.dnsPresent}${result.onlineIntel.dns.dmarc.policy ? ` (p=${result.onlineIntel.dns.dmarc.policy})` : ''}`
                      : onlineCopy.dnsMissing}
                  </dd>
                </div>
              )}
            </dl>
            <p className="text-[11px] text-slate-500">{onlineCopy.noFilesNote}</p>
          </div>
        </div>
      )}

      {!result.onlineIntel && result.onlineFallback && (
        <div className="border-t border-slate-100 pt-3">
          <p className="text-xs text-slate-500">{onlineCopy.fallbackNote}</p>
        </div>
      )}

      {/* Technical metadata table */}
      {result.technicalDetails && result.technicalDetails.length > 0 && !result.sha256Hash && (
        <div className="border-t border-slate-100 pt-4">
          <h4 className="text-xs font-semibold text-slate-500 mb-2">
            {t.evaluation.technicalTitle}
          </h4>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
            {result.technicalDetails.map((d, i) => (
              <div key={`${d.label}_${i}`} className="flex items-baseline gap-2 min-w-0">
                <dt className="text-slate-500 shrink-0">{d.label}:</dt>
                <dd className="font-mono text-slate-800 truncate print:whitespace-normal print:break-all" title={d.value}>
                  {d.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {/* Print-only disclaimer footer */}
      <div className="hidden print:block mt-4 pt-4 border-t border-slate-300 text-xs text-slate-700 leading-relaxed">
        <p className="font-semibold text-slate-900 mb-0.5">{t.brand}</p>
        <p>{t.noticeBanner}</p>
      </div>
    </div>
  );
}
