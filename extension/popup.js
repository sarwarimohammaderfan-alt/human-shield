/**
 * HUMAN SHIELD — Chrome/Edge MV3 Popup Script
 *
 * Uses safe DOM creation (textContent only, never innerHTML).
 * Sends only a validated public domain name to /api/inspect (zero file uploads).
 */

const APP_BASE_URL = 'https://human-shield.sarwarimohammaderfan.workers.dev';
const API_TIMEOUT_MS = 4500;
const MAX_URL_LENGTH = 2048;
const MAX_TEXT_LENGTH = 4000;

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

const inputEl = document.getElementById('hs-input');
const quickBtn = document.getElementById('hs-quick-btn');
const fullBtn = document.getElementById('hs-full-btn');
const resultEl = document.getElementById('hs-result');

function clearResult() {
  while (resultEl.firstChild) {
    resultEl.removeChild(resultEl.firstChild);
  }
}

function addText(tag, text, className) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  el.textContent = text;
  resultEl.appendChild(el);
  return el;
}

function addRow(label, value) {
  const row = document.createElement('div');
  row.className = 'result-row';
  const key = document.createElement('span');
  key.className = 'result-key';
  key.textContent = label;
  const val = document.createElement('span');
  val.className = 'result-val';
  val.textContent = value;
  row.appendChild(key);
  row.appendChild(val);
  resultEl.appendChild(row);
}

function showResult() {
  resultEl.classList.remove('hidden');
}

function isIpOrNumericHost(host) {
  const clean = host.toLowerCase().replace(/^\[|\]$/g, '');
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(clean)) return true;
  if (/^(?:0x[0-9a-f]+|0[0-7]*|\d+)(?:\.(?:0x[0-9a-f]+|0[0-7]*|\d+)){1,3}$/.test(clean)) return true;
  if (/^\d{1,12}$/.test(clean) || /^0x[0-9a-f]{1,10}$/.test(clean)) return true;
  if (clean.includes(':')) return true;
  return false;
}

function isStandaloneUrl(text) {
  const trimmed = text.trim();
  if (!trimmed || /\s/.test(trimmed)) return false;
  return /^https?:\/\/\S+$/i.test(trimmed) || /^[a-z0-9.-]+\.[a-z]{2,}(?::\d+)?(?:\/\S*)?$/i.test(trimmed);
}

function extractLocalSignalsAndDomain(raw) {
  const trimmed = raw.trim();
  const warnings = [];
  if (!trimmed) return { domain: null, warnings };

  const candidate = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : isStandaloneUrl(trimmed)
    ? `https://${trimmed}`
    : (trimmed.match(/https?:\/\/[^\s]+/i) || [])[0] || '';

  if (!candidate) {
    return { domain: null, warnings: ['No URL found. Use Full 4-Factor Check for message text analysis.'] };
  }

  const hasExplicitHttp = /^http:\/\//i.test(candidate);
  const hasExplicitScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(candidate);
  if (hasExplicitScheme && !/^https?:\/\//i.test(candidate)) {
    return { domain: null, warnings: ['Only http:// and https:// links are accepted for online domain lookup.'] };
  }

  if (hasExplicitHttp) {
    warnings.push('Unencrypted HTTP link (missing HTTPS).');
  }

  const withoutScheme = candidate.replace(/^https?:\/\//i, '');
  const authEnd = withoutScheme.search(/[/?#]/);
  const authority = authEnd === -1 ? withoutScheme : withoutScheme.slice(0, authEnd);
  if (authority.includes('@') || authority.toLowerCase().includes('%40')) {
    warnings.push('Contains "@" before the host — classic trick to hide the real destination.');
    return { domain: null, warnings };
  }

  let parsed;
  try {
    parsed = new URL(candidate);
  } catch {
    return { domain: null, warnings: ['Could not parse a valid domain name from this input.'] };
  }

  const host = parsed.hostname.toLowerCase();
  if (host.includes('xn--')) {
    warnings.push('Uses Punycode (xn--) characters that can mimic another brand.');
  }

  if (BLOCKED_HOSTNAMES.has(host) || BLOCKED_SUFFIXES.some((s) => host.endsWith(s))) {
    warnings.push('Local or internal hostname blocked from online lookup.');
    return { domain: null, warnings };
  }

  if (isIpOrNumericHost(host)) {
    warnings.push('Points directly to an IP address instead of a normal domain name.');
    return { domain: null, warnings };
  }

  const labels = host.split('.').filter(Boolean);
  if (labels.length >= 4) {
    warnings.push(`Deep subdomain (${labels.length} labels) — check the main domain carefully.`);
  }

  const tld = labels[labels.length - 1] || '';
  if (labels.length < 2 || host.endsWith('.') || !/^(?:[a-z]{2,63}|xn--[a-z0-9-]{2,59})$/.test(tld)) {
    return { domain: null, warnings: ['A valid public domain name is required for online lookup.'] };
  }

  return { domain: host, warnings };
}

function openFullCheck() {
  const raw = inputEl.value.trim();
  if (!raw) return;

  const treatAsUrl = isStandaloneUrl(raw);
  const param = treatAsUrl ? 'url' : 'text';
  const bounded = raw.slice(0, treatAsUrl ? MAX_URL_LENGTH : MAX_TEXT_LENGTH);
  const targetUrl = `${APP_BASE_URL}/?${param}=${encodeURIComponent(bounded)}`;

  chrome.tabs.create({ url: targetUrl });
}

async function runQuickCheck() {
  const raw = inputEl.value.trim();
  clearResult();

  if (!raw) {
    addText('p', 'Paste a link or message first.', 'result-warn');
    showResult();
    return;
  }

  const { domain, warnings } = extractLocalSignalsAndDomain(raw);
  addText('h2', domain ? `Quick domain check: ${domain}` : 'Local check notes', 'result-title');

  for (const w of warnings) {
    addText('p', w, 'result-warn');
  }

  if (!domain) {
    showResult();
    return;
  }

  quickBtn.disabled = true;
  quickBtn.textContent = 'Checking...';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), API_TIMEOUT_MS);

  try {
    const response = await fetch(`${APP_BASE_URL}/api/inspect`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ domain }),
      signal: controller.signal,
    });

    const contentType = (response.headers.get('Content-Type') || '').toLowerCase();
    if (!response.ok || !contentType.includes('application/json')) {
      addText('p', 'Online lookup unavailable. Open the full 4-factor check for complete local analysis.', 'result-warn');
      showResult();
      return;
    }

    const data = await response.json();
    if (!data || !data.ok) {
      addText('p', 'Online lookup did not return domain data. Use the full 4-factor check.', 'result-warn');
      showResult();
      return;
    }

    if (data.apexDomain) {
      addRow('Registrable domain', data.apexDomain);
    }

    if (data.rdap && data.rdap.available && typeof data.rdap.ageDays === 'number') {
      addRow('Domain age', `${data.rdap.ageDays} days`);
      if (data.rdap.isNewlyRegistered) {
        addText('p', 'Registered less than 30 days ago — elevated risk.', 'result-warn');
      }
    } else {
      addRow('Domain age', 'Unavailable');
    }

    if (data.dns && data.dns.available) {
      addRow('IPv4 (A)', data.dns.a && data.dns.a.length ? data.dns.a.slice(0, 2).join(', ') : 'None');
      addRow('Mail (MX)', data.dns.hasMailRecords ? 'Present' : 'None');
      if (data.dns.privateIpDetected) {
        addText('p', 'DNS resolved to a private or loopback IP address — elevated risk.', 'result-warn');
      }
      if (data.dns.spf) {
        addRow('SPF', !data.dns.spf.available ? 'Unavailable' : data.dns.spf.present ? 'Present' : 'Not found');
      }
      if (data.dns.dmarc) {
        const dmarcVal = !data.dns.dmarc.available
          ? 'Unavailable'
          : data.dns.dmarc.present
          ? (data.dns.dmarc.policy ? `Present (p=${data.dns.dmarc.policy})` : 'Present')
          : 'Not found';
        addRow('DMARC', dmarcVal);
      }
    } else {
      addRow('DNS', 'Unavailable');
    }

    showResult();
  } catch {
    addText('p', 'Could not reach /api/inspect. Open the full 4-factor check for local analysis.', 'result-warn');
    showResult();
  } finally {
    clearTimeout(timer);
    quickBtn.disabled = false;
    quickBtn.textContent = 'Quick Check';
  }
}

// Pre-fill active tab URL when opening the popup
if (typeof chrome !== 'undefined' && chrome.tabs && chrome.tabs.query) {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const activeUrl = tabs && tabs[0] && tabs[0].url ? tabs[0].url : '';
    if (/^https?:\/\//i.test(activeUrl) && !inputEl.value) {
      inputEl.value = activeUrl;
    }
  });
}

quickBtn.addEventListener('click', () => {
  void runQuickCheck();
});

fullBtn.addEventListener('click', openFullCheck);
