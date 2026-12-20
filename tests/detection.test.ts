import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  analyzeCaller,
  analyzeFile,
  analyzeLink,
  analyzeMessage,
  analyzePayment,
  analyzeQr,
} from '../src/utils/analyzer.ts';
import {
  computeWeightedVerdict,
  detectBrandDomainMismatch,
  detectMixedScriptOrHomograph,
  extractRegistrableDomain,
  makeSignal,
} from '../src/utils/domainSignals.ts';
import { mergeOnlineIntelIntoResult } from '../src/utils/onlineInspect.ts';
import { getTranslations } from '../src/i18n/index.ts';
import { SUPPORTED_LANGUAGES } from '../src/i18n/languages.ts';
import { ONLINE_COPY } from '../src/i18n/online.ts';
import worker, { extractApexDomain, validatePublicDomainInput } from '../worker/index.ts';

const en = getTranslations('en');
const fa = getTranslations('fa');

describe('Registrable domain (eTLD+1) extraction', () => {
  it('handles standard and multi-part public suffixes accurately', () => {
    assert.equal(extractRegistrableDomain('www.irs.gov'), 'irs.gov');
    assert.equal(extractRegistrableDomain('mail.bank.co.uk'), 'bank.co.uk');
    assert.equal(extractRegistrableDomain('login.portal.com.au'), 'portal.com.au');
    assert.equal(extractRegistrableDomain('www.service.gov.uk'), 'service.gov.uk');
    assert.equal(extractRegistrableDomain('paypal.com.attacker.xyz'), 'attacker.xyz');
    assert.equal(extractApexDomain('sub.login.hsbc.co.uk'), 'hsbc.co.uk');
  });
});

describe('Benign sites and weak-signal caps', () => {
  it('marks recognized official domains as Verified with zero risk signals', () => {
    const irs = analyzeLink({ url: 'https://www.irs.gov/refunds', claimedSender: 'IRS' }, en, 'en');
    assert.equal(irs.verdict, 'verified');
    assert.equal(irs.scoreBreakdown?.score, 0);

    const paypal = analyzeLink({ url: 'https://www.paypal.com/signin', claimedSender: 'PayPal' }, en, 'en');
    assert.equal(paypal.verdict, 'verified');

    const ytAt = analyzeLink({ url: 'https://youtube.com/@creator' }, en, 'en');
    assert.equal(ytAt.verdict, 'verified');
    assert.ok(!ytAt.scoreBreakdown?.signals.some((s) => s.id === 'userinfo_at'));
  });

  it('keeps unknown benign domains as Not Yet Verified', () => {
    const bakery = analyzeLink({ url: 'https://local-bakery.org/menu' }, en, 'en');
    assert.equal(bakery.verdict, 'not_yet_verified');
    assert.ok((bakery.scoreBreakdown?.score ?? 0) < 30);
  });

  it('never escalates a single weak signal (shortener, http, 4+ labels, or zip) to Dangerous', () => {
    const shortener = analyzeLink({ url: 'https://bit.ly/abc123' }, en, 'en');
    assert.notEqual(shortener.verdict, 'dangerous');
    assert.equal(shortener.verdict, 'suspicious');
    assert.ok(shortener.scoreBreakdown!.signals.some((s) => s.id === 'url_shortener'));

    const httpOnly = analyzeLink({ url: 'http://local-bakery.org' }, en, 'en');
    assert.notEqual(httpOnly.verdict, 'dangerous');

    const deepSub = analyzeLink({ url: 'https://a.b.c.example.com' }, en, 'en');
    assert.notEqual(deepSub.verdict, 'dangerous');
    assert.ok(deepSub.scoreBreakdown!.signals.some((s) => s.id === 'excessive_subdomains'));

    const archive = analyzeFile({ fileName: 'photos_backup.zip', source: 'Colleague email' }, en);
    assert.notEqual(archive.verdict, 'dangerous');
  });

  it('never escalates missing SPF and DMARC alone to Dangerous', () => {
    const local = analyzeLink({ url: 'https://local-bakery.org' }, en, 'en');
    const merged = mergeOnlineIntelIntoResult(
      local,
      {
        domain: 'local-bakery.org',
        apexDomain: 'local-bakery.org',
        checkedAt: new Date().toISOString(),
        cached: false,
        rdap: { available: true, ageDays: 900, isNewlyRegistered: false, status: ['active'] },
        dns: {
          available: true,
          a: ['93.184.216.34'],
          aaaa: [],
          mx: ['10 mail.local-bakery.org.'],
          hasMailRecords: true,
          privateIpDetected: false,
          spf: { available: true, present: false },
          dmarc: { available: true, present: false },
        },
        riskSignals: ['spf_missing', 'dmarc_missing'],
        unavailableChecks: [],
      },
      en
    );
    assert.notEqual(merged.verdict, 'dangerous');
    assert.equal(merged.verdict, 'not_yet_verified');
    assert.equal(merged.scoreBreakdown?.score, 20);
  });

  it('caps direct single weak/moderate score cleanly via computeWeightedVerdict', () => {
    const capped = computeWeightedVerdict(
      [makeSignal('spf_missing', 'weak', 55, 'Weak signal')],
      false
    );
    assert.ok(capped.score <= 42);
    assert.notEqual(capped.verdict, 'dangerous');
    assert.equal(capped.cappedBy, 'single_weak_signal');
  });
});

describe('Brand-to-domain mismatch & subdomain spoofing', () => {
  it('flags brand.com.attacker.xyz and sender mismatches', () => {
    const subSpoof = detectBrandDomainMismatch('paypal.com.attacker.xyz');
    assert.ok(subSpoof);
    assert.equal(subSpoof.brand, 'paypal');
    assert.equal(subSpoof.registrableDomain, 'attacker.xyz');

    const linkRes = analyzeLink({ url: 'https://paypal.com.attacker.xyz/login' }, en, 'en');
    assert.equal(linkRes.verdict, 'dangerous');
    assert.equal(linkRes.registrableDomain, 'attacker.xyz');
    assert.ok(linkRes.scoreBreakdown!.signals.some((s) => s.id === 'brand_mismatch'));

    const senderMismatch = analyzeLink(
      { url: 'https://portal-example.net/verify', claimedSender: 'Chase Bank Security' },
      en,
      'en'
    );
    assert.equal(senderMismatch.verdict, 'dangerous');
    assert.ok(senderMismatch.scoreBreakdown!.signals.some((s) => s.id === 'brand_mismatch'));
  });

  it('does not flag legitimate subdomains of official brands', () => {
    assert.equal(detectBrandDomainMismatch('docs.google.com', 'Google'), null);
    assert.equal(detectBrandDomainMismatch('www.hsbc.co.uk', 'HSBC Bank'), null);
  });
});

describe('Mixed-script homographs, Punycode, userinfo @, and raw IPs', () => {
  it('detects Latin + Cyrillic and Latin + Greek mixed-script homographs', () => {
    const cyr = detectMixedScriptOrHomograph('рaypal.com', 'xn--aypal-3ve.com');
    assert.ok(cyr);
    assert.equal(cyr.kind, 'mixed_script');
    assert.ok(cyr.scripts.includes('Latin') && cyr.scripts.includes('Cyrillic'));

    const grk = detectMixedScriptOrHomograph('pαypal.com', 'xn--pypal-9ve.com');
    assert.ok(grk);
    assert.equal(grk.kind, 'mixed_script');
    assert.ok(grk.scripts.includes('Latin') && grk.scripts.includes('Greek'));

    const linkHomograph = analyzeLink({ url: 'https://рaypal.com/login' }, fa, 'fa');
    assert.equal(linkHomograph.verdict, 'dangerous');
    assert.ok(linkHomograph.scoreBreakdown!.signals.some((s) => s.id === 'mixed_script_homograph'));
  });

  it('detects Punycode xn--, userinfo @ tricks, and raw IPv4/IPv6 hosts', () => {
    const puny = analyzeLink({ url: 'https://xn--pypal-4ve.com/login' }, en, 'en');
    assert.equal(puny.verdict, 'dangerous');
    assert.ok(puny.scoreBreakdown!.signals.some((s) => s.id === 'punycode_idn'));

    const userinfo = analyzeLink({ url: 'https://bank.com@other.site/login' }, en, 'en');
    assert.equal(userinfo.verdict, 'dangerous');
    assert.ok(userinfo.scoreBreakdown!.signals.some((s) => s.id === 'userinfo_at'));

    const ipv4 = analyzeLink({ url: 'http://192.168.1.10/verify' }, en, 'en');
    assert.equal(ipv4.verdict, 'dangerous');
    assert.ok(ipv4.scoreBreakdown!.signals.some((s) => s.id === 'raw_ip_host'));

    const ipv6 = analyzeLink({ url: 'http://[2001:db8::1]/signin' }, en, 'en');
    assert.equal(ipv6.verdict, 'dangerous');
    assert.ok(ipv6.scoreBreakdown!.signals.some((s) => s.id === 'raw_ip_host'));
  });

  it('does not false-positive on plain email addresses inside messages or QR codes', () => {
    const msg = analyzeMessage({ sender: '', text: 'Contact john.doe@gmail.com for notes.' }, en, 'en');
    assert.equal(msg.verdict, 'not_yet_verified');
    assert.ok(!msg.reasonKeys.some((r) => r.code === 'msg_embedded_link' || r.code === 'embedded_credentials'));

    const qr = analyzeQr({ payload: 'support@example.com', context: '' }, en, 'en');
    assert.equal(qr.verdict, 'verified');
  });
});

describe('Double file extensions & safe document inspection', () => {
  it('flags .pdf.exe and .jpg.scr as Dangerous with double_extension signal', () => {
    const pdfExe = analyzeFile({ fileName: 'invoice_2026.pdf.exe', source: 'Telegram DM' }, en);
    assert.equal(pdfExe.verdict, 'dangerous');
    assert.ok(pdfExe.scoreBreakdown!.signals.some((s) => s.id === 'double_extension'));

    const jpgScr = analyzeFile({ fileName: 'photo.jpg.scr', source: '' }, en);
    assert.equal(jpgScr.verdict, 'dangerous');
    assert.ok(jpgScr.scoreBreakdown!.signals.some((s) => s.id === 'double_extension'));
  });

  it('marks official safe documents as Verified and macro docs as Suspicious', () => {
    const safePdf = analyzeFile({ fileName: 'safety_handbook.pdf', source: 'Official website' }, en);
    assert.equal(safePdf.verdict, 'verified');

    const macro = analyzeFile({ fileName: 'budget.xlsm', source: 'Colleague' }, en);
    assert.equal(macro.verdict, 'suspicious');
    assert.ok(macro.scoreBreakdown!.signals.some((s) => s.id === 'macro_file'));
  });
});

describe('High-pressure OTP, seed-phrase, and irreversible payment scams', () => {
  it('escalates combined urgency + OTP + gift card / seed-phrase requests to Dangerous', () => {
    const msgOtp = analyzeMessage(
      {
        sender: 'alerts@gmail.com',
        text: 'URGENT: Bank account suspended! Send your 6-digit OTP verification code within 24 hours.',
      },
      en,
      'en'
    );
    assert.equal(msgOtp.verdict, 'dangerous');

    const msgSeed = analyzeMessage(
      {
        sender: 'Wallet Help',
        text: 'Act now to unlock your wallet: reply with your 12-word seed phrase immediately.',
      },
      en,
      'en'
    );
    assert.equal(msgSeed.verdict, 'dangerous');

    const caller = analyzeCaller(
      {
        callerNumber: '1042',
        claimedIdentity: 'Tax police',
        requestSummary: 'Immediate arrest warrant unless you read back OTP code and wire funds',
        hasUrgency: true,
        askedForCodeOrMoney: true,
      },
      en
    );
    assert.equal(caller.verdict, 'dangerous');
    assert.ok(caller.scoreBreakdown!.unavailableChecks.includes('live_voice_clone_audio'));

    const pay = analyzePayment(
      {
        recipient: 'Recovery Agent',
        amount: '1200',
        currency: 'USD',
        method: 'gift_card',
        reference: 'Urgent secret fine — do not tell anyone',
        isFirstTimeRecipient: true,
      },
      en
    );
    assert.equal(pay.verdict, 'dangerous');
  });

  it('escalates brand mismatch combined with newly registered domain (< 30 days) to Dangerous', () => {
    const fourLabelSpoof = analyzeLink({ url: 'https://paypal.com.example.org' }, en, 'en');
    assert.equal(fourLabelSpoof.verdict, 'dangerous');
    assert.ok(fourLabelSpoof.scoreBreakdown!.signals.some((s) => s.id === 'brand_mismatch'));
    assert.ok(fourLabelSpoof.scoreBreakdown!.signals.some((s) => s.id === 'excessive_subdomains'));

    const local = analyzeLink(
      { url: 'https://portal-example.org', claimedSender: 'PayPal' },
      en,
      'en'
    );
    assert.equal(local.verdict, 'suspicious');

    const merged = mergeOnlineIntelIntoResult(
      local,
      {
        domain: 'portal-example.org',
        apexDomain: 'portal-example.org',
        checkedAt: new Date().toISOString(),
        cached: false,
        rdap: { available: true, ageDays: 5, isNewlyRegistered: true, status: ['clientTransferProhibited'] },
        dns: {
          available: true,
          a: ['203.0.113.10'],
          aaaa: [],
          mx: [],
          hasMailRecords: false,
          privateIpDetected: false,
          spf: { available: true, present: false },
          dmarc: { available: true, present: false },
        },
        riskSignals: ['rdap_new_domain', 'spf_missing', 'dmarc_missing'],
        unavailableChecks: [],
      },
      en
    );
    assert.equal(merged.verdict, 'dangerous');
    assert.ok(merged.scoreBreakdown!.signals.some((s) => s.id === 'rdap_new_domain'));
    assert.ok(merged.scoreBreakdown!.signals.some((s) => s.id === 'brand_mismatch'));
  });
});

describe('15 languages invariant (NO Pashto) & Worker /api/inspect security', () => {
  it('supports exactly 15 languages with RTL for fa/ar/ur and zero Pashto', () => {
    assert.equal(SUPPORTED_LANGUAGES.length, 15);
    assert.ok(!SUPPORTED_LANGUAGES.some((l) => (l.code as string) === 'ps'));
    assert.deepEqual(
      SUPPORTED_LANGUAGES.filter((l) => l.dir === 'rtl').map((l) => l.code),
      ['fa', 'ar', 'ur']
    );
    for (const lang of SUPPORTED_LANGUAGES) {
      assert.ok(ONLINE_COPY[lang.code].disclaimerLine.length > 0);
      assert.ok(ONLINE_COPY[lang.code].dnsLabelSpf.length > 0);
      assert.ok(ONLINE_COPY[lang.code].dnsLabelDmarc.length > 0);
    }
  });

  it('blocks SSRF targets, non-http schemes, and raw file uploads in /api/inspect', async () => {
    for (const bad of [
      'localhost',
      '127.0.0.1',
      '169.254.169.254',
      '10.0.0.5',
      '192.168.1.1',
      'http://[::1]/',
      'file:///etc/passwd',
      'ftp://example.com',
      'https://bank.com@evil.xyz',
    ]) {
      assert.equal(validatePublicDomainInput(bad).ok, false, `Expected blocked: ${bad}`);
    }

    const mockEnv = {
      ASSETS: { fetch: async () => new Response('asset', { status: 200 }) },
    };

    const uploadResp = await worker.fetch(
      new Request('https://hs.example/api/inspect', {
        method: 'POST',
        headers: { 'Content-Type': 'multipart/form-data; boundary=x' },
        body: '--x',
      }),
      mockEnv
    );
    assert.equal(uploadResp.status, 415);
  });

  it('parses SPF and DMARC TXT records on apex domain via mocked DoH fetch', async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.startsWith('https://rdap.org/domain/')) {
        return new Response(
          JSON.stringify({
            events: [{ eventAction: 'registration', eventDate: new Date(Date.now() - 10 * 86400_000).toISOString() }],
            status: ['active'],
          }),
          { status: 200, headers: { 'Content-Type': 'application/rdap+json' } }
        );
      }
      if (url.includes('type=A&') || url.endsWith('type=A')) {
        return new Response(JSON.stringify({ Status: 0, Answer: [{ type: 1, data: '93.184.216.34' }] }), { status: 200 });
      }
      if (url.endsWith('type=AAAA')) {
        return new Response(JSON.stringify({ Status: 0, Answer: [] }), { status: 200 });
      }
      if (url.endsWith('type=MX')) {
        return new Response(JSON.stringify({ Status: 0, Answer: [{ type: 15, data: '10 mail.bank.co.uk.' }] }), { status: 200 });
      }
      if (url.includes('_dmarc.bank.co.uk') && url.endsWith('type=TXT')) {
        return new Response(
          JSON.stringify({ Status: 0, Answer: [{ type: 16, data: '"v=DMARC1; p=reject; rua=mailto:dmarc@bank.co.uk"' }] }),
          { status: 200 }
        );
      }
      if (url.includes('name=bank.co.uk') && url.endsWith('type=TXT')) {
        return new Response(
          JSON.stringify({ Status: 0, Answer: [{ type: 16, data: '"v=spf1 " "include:_spf.bank.co.uk ~all"' }] }),
          { status: 200 }
        );
      }
      return new Response('{}', { status: 404 });
    }) as typeof fetch;

    try {
      const mockEnv = { ASSETS: { fetch: async () => new Response('ok', { status: 200 }) } };
      const resp = await worker.fetch(
        new Request('https://hs.example/api/inspect?domain=login.bank.co.uk'),
        mockEnv
      );
      assert.equal(resp.status, 200);
      const body = (await resp.json()) as {
        apexDomain: string;
        rdap: { available: boolean; isNewlyRegistered: boolean };
        dns: {
          spf: { available: boolean; present: boolean; record?: string };
          dmarc: { available: boolean; present: boolean; policy?: string };
        };
        riskSignals: string[];
      };
      assert.equal(body.apexDomain, 'bank.co.uk');
      assert.equal(body.rdap.available, true);
      assert.equal(body.rdap.isNewlyRegistered, true);
      assert.equal(body.dns.spf.available, true);
      assert.equal(body.dns.spf.present, true);
      assert.ok(body.dns.spf.record?.includes('v=spf1'));
      assert.equal(body.dns.dmarc.available, true);
      assert.equal(body.dns.dmarc.present, true);
      assert.equal(body.dns.dmarc.policy, 'reject');
      assert.ok(body.riskSignals.includes('rdap_new_domain'));
      assert.ok(body.riskSignals.includes('spf_present'));
      assert.ok(body.riskSignals.includes('dmarc_present'));
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
