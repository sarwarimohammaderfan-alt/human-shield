export type SharedTargetPayload =
  | {
      id: string;
      type: 'link';
      url: string;
      claimedSender: string;
    }
  | {
      id: string;
      type: 'message';
      sender: string;
      text: string;
    };

const MAX_URL_LENGTH = 2048;
const MAX_TITLE_LENGTH = 200;
const MAX_TEXT_LENGTH = 4000;

function sanitizePlainText(raw: string | null, maxLength: number, allowNewlines: boolean): string {
  if (!raw) return '';
  const cleaned = allowNewlines
    ? raw.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, '')
    : raw.replace(/[\x00-\x1f\x7f]/g, ' ');
  return cleaned.trim().slice(0, maxLength);
}

function isStandaloneUrl(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed || /\s/.test(trimmed)) return false;
  return /^https?:\/\/\S+$/i.test(trimmed) || /^www\.[^\s.]+\.[^\s]{2,}$/i.test(trimmed);
}

/**
 * Safely parses Web Share Target query parameters (url, text, title) strictly
 * as plain text without ever navigating to or executing shared content.
 */
export function parseShareTargetSearch(search: string): SharedTargetPayload | null {
  if (!search) return null;
  const params = new URLSearchParams(search);
  const rawUrl = sanitizePlainText(params.get('url'), MAX_URL_LENGTH, false);
  const rawText = sanitizePlainText(params.get('text'), MAX_TEXT_LENGTH, true);
  const rawTitle = sanitizePlainText(params.get('title'), MAX_TITLE_LENGTH, false);

  if (!rawUrl && !rawText && !rawTitle) {
    return null;
  }

  const id = `share_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

  if (rawUrl) {
    return {
      id,
      type: 'link',
      url: rawUrl,
      claimedSender: rawTitle,
    };
  }

  if (rawText && isStandaloneUrl(rawText)) {
    return {
      id,
      type: 'link',
      url: rawText,
      claimedSender: rawTitle,
    };
  }

  return {
    id,
    type: 'message',
    sender: rawText ? rawTitle : '',
    text: rawText || rawTitle,
  };
}

/**
 * Removes share target query parameters (url, text, title) from the current
 * location path+search+hash while preserving any unrelated params or hash.
 */
export function stripShareTargetParams(pathname: string, search: string, hash: string): string {
  const params = new URLSearchParams(search);
  params.delete('url');
  params.delete('text');
  params.delete('title');
  const remaining = params.toString();
  return `${pathname}${remaining ? `?${remaining}` : ''}${hash}`;
}
