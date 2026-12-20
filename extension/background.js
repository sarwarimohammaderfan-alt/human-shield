/**
 * HUMAN SHIELD — Chrome/Edge MV3 Background Service Worker
 *
 * Registers the "Check with HUMAN SHIELD" context menu for links and selected
 * text, opening the deployed app via its Web Share Target query parameters
 * (?url=... or ?text=...).
 */

const APP_BASE_URL = 'https://human-shield.sarwarimohammaderfan.workers.dev';
const MENU_ID_LINK = 'human-shield-check-link';
const MENU_ID_TEXT = 'human-shield-check-text';
const MAX_URL_LENGTH = 2048;
const MAX_TEXT_LENGTH = 4000;

function registerMenus() {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: MENU_ID_LINK,
      title: 'Check with HUMAN SHIELD',
      contexts: ['link'],
    });
    chrome.contextMenus.create({
      id: MENU_ID_TEXT,
      title: 'Check with HUMAN SHIELD',
      contexts: ['selection'],
    });
  });
}

chrome.runtime.onInstalled.addListener(registerMenus);
chrome.runtime.onStartup.addListener(registerMenus);

function openShareTarget(kind, rawValue) {
  const cleaned = String(rawValue || '').trim();
  if (!cleaned) return;

  const limit = kind === 'url' ? MAX_URL_LENGTH : MAX_TEXT_LENGTH;
  const bounded = cleaned.slice(0, limit);
  const param = kind === 'url' ? 'url' : 'text';
  const targetUrl = `${APP_BASE_URL}/?${param}=${encodeURIComponent(bounded)}`;

  chrome.tabs.create({ url: targetUrl });
}

chrome.contextMenus.onClicked.addListener((info) => {
  if (info.menuItemId === MENU_ID_LINK && info.linkUrl) {
    openShareTarget('url', info.linkUrl);
    return;
  }

  if (info.menuItemId === MENU_ID_TEXT && info.selectionText) {
    openShareTarget('text', info.selectionText);
  }
});
