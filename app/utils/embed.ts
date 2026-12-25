// Whether the app runs inside an iframe: an embedded map on another site, or
// the /embed page's own preview (#263).
export function isFramed(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    // A cross-origin parent can make reading `window.top` throw.
    return true;
  }
}

// The header every API request carries, naming who makes the call (#265,
// rule 1 of the winds.mobi terms of use: identify your calls).
export const API_CLIENT_HEADER = 'Winds-Mobi-Client';

const MAX_SITE_LENGTH = 200;
const PLAIN_HOST = /^(localhost|[a-z0-9-]+(\.[a-z0-9-]+)+)(:\d+)?$/i;

// The embedding site's URL as given in the snippet's `site` param, as plain
// ASCII a header can carry: a URL or a bare host is read as a URL (a bare host
// gets https://), anything else is percent-encoded.
export function normalizeSite(value: string): string | undefined {
  const site = value.trim();
  if (!site) return undefined;

  try {
    const url = new URL(site.includes('://') ? site : `https://${site}`);
    if (PLAIN_HOST.test(url.host)) {
      const path = url.pathname === '/' ? '' : url.pathname;
      return `${url.origin}${path}`.slice(0, MAX_SITE_LENGTH);
    }
  } catch {
    // Not a URL: encoded below.
  }

  return encodeURIComponent(site).slice(0, MAX_SITE_LENGTH);
}

function embeddingOrigin(): string | undefined {
  const ancestor = window.location.ancestorOrigins?.[0];
  if (ancestor) return ancestor;

  try {
    return document.referrer ? new URL(document.referrer).origin : undefined;
  } catch {
    return undefined;
  }
}

// What to send in API_CLIENT_HEADER, first match wins:
// 1. the website the embed snippet names in its `site` param;
// 2. inside a frame on another website, that page's origin as the browser
//    reports it;
// 3. the app's own name from the build: winds.mobi in production, localhost
//    anywhere else (config/environment.js). The /embed page's own preview,
//    framed by winds.mobi itself, lands here too.
export function apiClientHeaderValue(site: unknown, ownName: string): string {
  if (typeof site === 'string') {
    const normalized = normalizeSite(site);
    if (normalized) return normalized;
  }

  if (isFramed()) {
    const origin = embeddingOrigin();
    if (origin && origin !== window.location.origin) return origin;
  }

  return ownName;
}
