import crypto from 'node:crypto';

const STATE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_PENDING_STATES = 1000;
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const MAX_SESSIONS = 5000;
const MAX_RATE_LIMIT_KEYS = 2000;

interface PendingStateEntry {
  nonceHash: string;
  codeVerifier: string;
  expiresAt: number;
}

export interface OAuthSessionEntry {
  uid: string;
  email: string;
  expiresAt: number;
}

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const globalStore = globalThis as typeof globalThis & {
  __oauthPendingStates?: Map<string, PendingStateEntry>;
  __oauthSessions?: Map<string, OAuthSessionEntry>;
  __authRateLimits?: Map<string, RateLimitEntry>;
};

const pendingStates = (globalStore.__oauthPendingStates ??= new Map());
const sessions = (globalStore.__oauthSessions ??= new Map());
const rateLimits = (globalStore.__authRateLimits ??= new Map());

export const STATE_COOKIE_NAME = 'oauth_state_nonce';
export const OAUTH_SESSION_COOKIE_NAME = 'dbx_oauth_session';

export function getAppUrl(): string {
  const raw = process.env['APP_URL'];
  if (!raw || raw.trim() === '' || raw.trim() === 'MY_APP_URL') {
    return 'http://localhost:3000';
  }
  return raw.trim().replace(/\/+$/, '');
}

export function getExpectedOrigin(): string {
  return new URL(getAppUrl()).origin;
}

export function isAllowedRequestOrigin(originHeader: string | undefined): boolean {
  if (!originHeader) return false;
  return originHeader === getExpectedOrigin();
}

export function getGoogleCallbackUrl(): string {
  const expectedOrigin = getExpectedOrigin();
  const rawOverride = process.env['GOOGLE_CALLBACK_URL']?.trim();
  if (rawOverride) {
    try {
      const parsed = new URL(rawOverride);
      if (parsed.origin === expectedOrigin && parsed.pathname.startsWith('/auth')) {
        return `${expectedOrigin}${parsed.pathname.replace(/\/+$/, '')}`;
      }
    } catch {
      // Fall back to APP_URL default below
    }
  }
  return `${getAppUrl()}/auth/google/callback`;
}

export function isGoogleOAuthConfigured(): boolean {
  return Boolean(
    process.env['GOOGLE_CLIENT_ID']?.trim() &&
      process.env['GOOGLE_CLIENT_SECRET']?.trim(),
  );
}

export function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const rawVal = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      out[key] = decodeURIComponent(rawVal);
    } catch {
      out[key] = rawVal;
    }
  }
  return out;
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

function sha256Base64Url(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('base64url');
}

export function createOAuthState(): {
  state: string;
  nonce: string;
  codeVerifier: string;
  codeChallenge: string;
} {
  const now = Date.now();
  for (const [key, entry] of pendingStates.entries()) {
    if (entry.expiresAt <= now) pendingStates.delete(key);
  }
  while (pendingStates.size >= MAX_PENDING_STATES) {
    const oldestKey = pendingStates.keys().next().value;
    if (!oldestKey) break;
    pendingStates.delete(oldestKey);
  }

  const state = crypto.randomBytes(32).toString('hex');
  const nonce = crypto.randomBytes(32).toString('hex');
  const codeVerifier = crypto.randomBytes(32).toString('base64url');
  const codeChallenge = sha256Base64Url(codeVerifier);

  pendingStates.set(state, {
    nonceHash: sha256Hex(nonce),
    codeVerifier,
    expiresAt: now + STATE_TTL_MS,
  });

  return { state, nonce, codeVerifier, codeChallenge };
}

export function consumeOAuthState(
  incomingState: string | undefined,
  cookieNonce: string | undefined,
): { valid: true; codeVerifier: string } | { valid: false } {
  if (!incomingState || !cookieNonce) return { valid: false };
  const entry = pendingStates.get(incomingState);
  if (!entry) return { valid: false };
  pendingStates.delete(incomingState); // Single-use enforcement
  if (entry.expiresAt <= Date.now()) return { valid: false };

  const expectedBuf = Buffer.from(entry.nonceHash, 'utf8');
  const actualBuf = Buffer.from(sha256Hex(cookieNonce), 'utf8');
  if (
    expectedBuf.length !== actualBuf.length ||
    !crypto.timingSafeEqual(expectedBuf, actualBuf)
  ) {
    return { valid: false };
  }

  return { valid: true, codeVerifier: entry.codeVerifier };
}

export function saveOAuthSession(sessionId: string, payload: { uid: string; email: string }): void {
  const now = Date.now();
  for (const [key, entry] of sessions.entries()) {
    if (entry.expiresAt <= now) sessions.delete(key);
  }
  while (sessions.size >= MAX_SESSIONS) {
    const oldestKey = sessions.keys().next().value;
    if (!oldestKey) break;
    sessions.delete(oldestKey);
  }
  sessions.set(sessionId, {
    uid: payload.uid,
    email: payload.email,
    expiresAt: now + SESSION_TTL_MS,
  });
}

export function getOAuthSession(sessionId: string | undefined): { uid: string; email: string } | null {
  if (!sessionId) return null;
  const entry = sessions.get(sessionId);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    sessions.delete(sessionId);
    return null;
  }
  return { uid: entry.uid, email: entry.email };
}

export function deleteOAuthSession(sessionId: string | undefined): void {
  if (sessionId) sessions.delete(sessionId);
}

export function checkRateLimit(
  key: string,
  maxAttempts = 10,
  windowMs = 15 * 60 * 1000,
): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  for (const [k, entry] of rateLimits.entries()) {
    if (entry.resetAt <= now) rateLimits.delete(k);
  }
  while (rateLimits.size >= MAX_RATE_LIMIT_KEYS) {
    const oldest = rateLimits.keys().next().value;
    if (!oldest) break;
    rateLimits.delete(oldest);
  }

  const current = rateLimits.get(key);
  if (!current || current.resetAt <= now) {
    rateLimits.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (current.count >= maxAttempts) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
    };
  }

  current.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}

export function resetRateLimitForTests(key?: string): void {
  if (key) rateLimits.delete(key);
  else rateLimits.clear();
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderOAuthCallbackHtml(
  success: boolean,
  errorMessage?: string,
  fallbackRedirect = '/',
): string {
  const payload = success
    ? { type: 'OAUTH_AUTH_SUCCESS' }
    : { type: 'OAUTH_AUTH_ERROR', error: errorMessage || 'Authentication failed' };
  const safeJson = JSON.stringify(payload).replace(/</g, '\\u003c');
  const safeFallback = JSON.stringify(
    fallbackRedirect.startsWith('/') ? fallbackRedirect : '/',
  ).replace(/</g, '\\u003c');
  const statusText = success
    ? 'Google authentication successful. This window will close automatically.'
    : `Authentication failed: ${escapeHtml(errorMessage || 'Please close this window and try again.')}`;

  return `<!doctype html>
<html lang="en">
  <head><meta charset="utf-8" /><title>DesireBoxx OAuth Callback</title></head>
  <body style="font-family: system-ui, sans-serif; padding: 24px; background: #0f1115; color: #f3f4f6;">
    <script>
      (function () {
        var msg = ${safeJson};
        if (window.opener) {
          window.opener.postMessage(msg, window.location.origin);
          window.close();
        } else {
          window.location.href = ${safeFallback};
        }
      })();
    </script>
    <p>${statusText}</p>
  </body>
</html>`;
}
