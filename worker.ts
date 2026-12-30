/**
 * Cloudflare Workers entry point for PLAYZILLA (`playzilla-cloud`).
 *
 * Serves static Vite assets via `env.ASSETS` and handles edge-verified admin
 * authentication at `/api/admin/*` plus security headers on `/admin`.
 *
 * Security model:
 * - Uses strictly Web Crypto API (`crypto.subtle`) — no Node.js Express dependency.
 * - Uses stateless HMAC-SHA256 signed `HttpOnly` cookies (no unreliable in-memory Maps).
 * - Fails closed if `ADMIN_PASSWORD` or `ADMIN_SESSION_SECRET` is missing.
 * - Never exposes secrets in frontend JavaScript or `wrangler.jsonc`.
 *
 * Required Cloudflare Worker Secrets (set via `wrangler secret put` or Dashboard):
 *   - ADMIN_PASSWORD
 *   - ADMIN_SESSION_SECRET (32+ random bytes, e.g. `openssl rand -base64 48`)
 */

interface AssetsFetcher {
  fetch(input: Request | URL | string): Promise<Response>;
}

export interface WorkerEnv {
  ASSETS: AssetsFetcher;
  ADMIN_PASSWORD?: string;
  ADMIN_SESSION_SECRET?: string;
}

interface SessionPayload {
  sub: 'admin';
  iat: number;
  exp: number;
  v: 1;
}

const SESSION_COOKIE_NAME = 'pz_admin_session';
const SESSION_TTL_SECONDS = 2 * 60 * 60; // 2 hours
const MIN_SECRET_LENGTH = 16;
const MAX_PASSWORD_LENGTH = 256;
const MAX_BODY_BYTES = 4096;
const CSRF_HEADER_NAME = 'x-requested-with';
const CSRF_HEADER_VALUE = 'PLAYZILLA-Admin';

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(value: string): Uint8Array | null {
  try {
    const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((value.length + 3) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  );
}

async function computeHmac(key: CryptoKey, message: string): Promise<Uint8Array> {
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(message));
  return new Uint8Array(sig);
}

async function verifyPasswordConstantTime(
  candidate: string,
  expected: string,
  key: CryptoKey,
): Promise<boolean> {
  // Hashing both inputs with HMAC produces fixed 32-byte digests, eliminating
  // length side-channels before constant-time comparison.
  const [candidateDigest, expectedDigest] = await Promise.all([
    computeHmac(key, `pz-pw:${candidate}`),
    computeHmac(key, `pz-pw:${expected}`),
  ]);
  return constantTimeEqual(candidateDigest, expectedDigest);
}

async function signSessionToken(key: CryptoKey): Promise<{ token: string; expiresAt: number }> {
  const nowSec = Math.floor(Date.now() / 1000);
  const expSec = nowSec + SESSION_TTL_SECONDS;
  const payload: SessionPayload = { sub: 'admin', iat: nowSec, exp: expSec, v: 1 };
  const payloadB64 = bytesToBase64Url(encoder.encode(JSON.stringify(payload)));
  const sigBytes = await computeHmac(key, payloadB64);
  const sigB64 = bytesToBase64Url(sigBytes);
  return { token: `${payloadB64}.${sigB64}`, expiresAt: expSec * 1000 };
}

async function verifySessionToken(
  token: string,
  key: CryptoKey,
): Promise<{ valid: true; expiresAt: number } | { valid: false }> {
  const parts = token.split('.');
  if (parts.length !== 2) return { valid: false };
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return { valid: false };

  const sigBytes = base64UrlToBytes(sigB64);
  if (!sigBytes) return { valid: false };
  const expectedSig = await computeHmac(key, payloadB64);
  if (!constantTimeEqual(sigBytes, expectedSig)) return { valid: false };

  const payloadBytes = base64UrlToBytes(payloadB64);
  if (!payloadBytes) return { valid: false };

  try {
    const payload = JSON.parse(decoder.decode(payloadBytes)) as Partial<SessionPayload>;
    const nowSec = Math.floor(Date.now() / 1000);
    if (
      payload.sub !== 'admin' ||
      payload.v !== 1 ||
      typeof payload.exp !== 'number' ||
      payload.exp <= nowSec
    ) {
      return { valid: false };
    }
    return { valid: true, expiresAt: payload.exp * 1000 };
  } catch {
    return { valid: false };
  }
}

function getCookie(request: Request, name: string): string | null {
  const cookieHeader = request.headers.get('cookie');
  if (!cookieHeader) return null;
  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    if (key === name) {
      return pair.slice(idx + 1).trim();
    }
  }
  return null;
}

function isLocalHttp(request: Request): boolean {
  const url = new URL(request.url);
  return (
    url.protocol === 'http:' &&
    (url.hostname === 'localhost' || url.hostname === '127.0.0.1' || url.hostname === '[::1]')
  );
}

function buildSessionCookie(request: Request, value: string, maxAgeSeconds: number): string {
  const attrs = [
    `${SESSION_COOKIE_NAME}=${value}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (!isLocalHttp(request)) {
    attrs.push('Secure');
  }
  return attrs.join('; ');
}

function jsonResponse(body: Record<string, unknown>, status = 200, extraHeaders?: HeadersInit): Response {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'X-Frame-Options': 'DENY',
  });
  if (extraHeaders) {
    new Headers(extraHeaders).forEach((v, k) => headers.set(k, v));
  }
  return new Response(JSON.stringify(body), { status, headers });
}

function isSameOriginValid(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return true; // Non-browser clients without Origin are still checked by CSRF header
  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

function hasCsrfHeader(request: Request): boolean {
  return request.headers.get(CSRF_HEADER_NAME) === CSRF_HEADER_VALUE;
}

interface SecretBindingDiagnostic {
  present: boolean;
  valid: boolean;
}

interface SecretDiagnostics {
  adminPassword: SecretBindingDiagnostic;
  adminSessionSecret: SecretBindingDiagnostic;
}

interface SecretConfigResult {
  ready: boolean;
  password: string;
  sessionSecret: string;
  missing: string[];
  diagnostics: SecretDiagnostics;
  errorMessage: string | null;
}

function inspectSecretConfig(env: WorkerEnv): SecretConfigResult {
  const rawPassword = typeof env.ADMIN_PASSWORD === 'string' ? env.ADMIN_PASSWORD : '';
  const rawSessionSecret =
    typeof env.ADMIN_SESSION_SECRET === 'string' ? env.ADMIN_SESSION_SECRET : '';
  const password = rawPassword.trim();
  const sessionSecret = rawSessionSecret.trim();

  const passwordPresent = rawPassword.length > 0;
  const passwordValid = password.length > 0;
  const sessionSecretPresent = rawSessionSecret.length > 0;
  const sessionSecretValid = sessionSecret.length >= MIN_SECRET_LENGTH;

  const diagnostics: SecretDiagnostics = {
    adminPassword: { present: passwordPresent, valid: passwordValid },
    adminSessionSecret: { present: sessionSecretPresent, valid: sessionSecretValid },
  };

  const missing: string[] = [];

  if (!passwordValid) {
    missing.push('ADMIN_PASSWORD');
  }
  if (!sessionSecretPresent) {
    missing.push('ADMIN_SESSION_SECRET');
  } else if (!sessionSecretValid) {
    missing.push(`ADMIN_SESSION_SECRET (must be at least ${MIN_SECRET_LENGTH} characters)`);
  }

  if (missing.length > 0) {
    return {
      ready: false,
      password: '',
      sessionSecret: '',
      missing,
      diagnostics,
      errorMessage: `Missing or invalid Cloudflare Worker Secret configuration: ${missing.join(', ')}.`,
    };
  }

  return {
    ready: true,
    password,
    sessionSecret,
    missing: [],
    diagnostics,
    errorMessage: null,
  };
}

function applyAdminPageSecurityHeaders(response: Response): Response {
  const headers = new Headers(response.headers);
  headers.set('Cache-Control', 'no-store');
  headers.set('X-Robots-Tag', 'noindex, nofollow');
  headers.set('X-Frame-Options', 'DENY');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Referrer-Policy', 'no-referrer');
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

async function handleAdminApi(request: Request, env: WorkerEnv, pathname: string): Promise<Response> {
  const secrets = inspectSecretConfig(env);

  if (pathname === '/api/admin/status' && request.method === 'GET') {
    if (!secrets.ready) {
      return jsonResponse({
        configured: false,
        authenticated: false,
        authMode: 'cloudflare-worker',
        missing: secrets.missing,
        diagnostics: secrets.diagnostics,
        error: secrets.errorMessage,
        expiresAt: null,
      });
    }
    const token = getCookie(request, SESSION_COOKIE_NAME);
    if (!token) {
      return jsonResponse({
        configured: true,
        authenticated: false,
        authMode: 'cloudflare-worker',
        diagnostics: secrets.diagnostics,
        expiresAt: null,
      });
    }
    const key = await importHmacKey(secrets.sessionSecret);
    const verified = await verifySessionToken(token, key);
    return jsonResponse({
      configured: true,
      authenticated: verified.valid,
      authMode: 'cloudflare-worker',
      diagnostics: secrets.diagnostics,
      expiresAt: verified.valid ? verified.expiresAt : null,
    });
  }

  if (pathname === '/api/admin/login' && request.method === 'POST') {
    if (!isSameOriginValid(request) || !hasCsrfHeader(request)) {
      return jsonResponse({ error: 'Cross-origin or invalid request blocked.' }, 403);
    }
    if (!secrets.ready) {
      return jsonResponse(
        {
          error: secrets.errorMessage,
          missing: secrets.missing,
          diagnostics: secrets.diagnostics,
        },
        503,
      );
    }

    const contentLength = Number(request.headers.get('content-length') || '0');
    if (contentLength > MAX_BODY_BYTES) {
      return jsonResponse({ error: 'Request payload too large.' }, 413);
    }

    let rawBody = '';
    try {
      rawBody = await request.text();
    } catch {
      return jsonResponse({ error: 'Invalid request body.' }, 400);
    }
    if (rawBody.length > MAX_BODY_BYTES) {
      return jsonResponse({ error: 'Request payload too large.' }, 413);
    }

    let parsed: { password?: unknown } = {};
    try {
      parsed = JSON.parse(rawBody) as { password?: unknown };
    } catch {
      return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
    }

    const candidate = typeof parsed.password === 'string' ? parsed.password : '';
    if (!candidate || candidate.length > MAX_PASSWORD_LENGTH) {
      return jsonResponse({ error: 'Invalid admin password.' }, 401);
    }

    const key = await importHmacKey(secrets.sessionSecret);
    const ok = await verifyPasswordConstantTime(candidate, secrets.password, key);
    if (!ok) {
      return jsonResponse({ error: 'Invalid admin password.' }, 401);
    }

    const session = await signSessionToken(key);
    return jsonResponse(
      { authenticated: true, authMode: 'cloudflare-worker', expiresAt: session.expiresAt },
      200,
      { 'Set-Cookie': buildSessionCookie(request, session.token, SESSION_TTL_SECONDS) },
    );
  }

  if (pathname === '/api/admin/logout' && request.method === 'POST') {
    if (!isSameOriginValid(request) || !hasCsrfHeader(request)) {
      return jsonResponse({ error: 'Cross-origin or invalid request blocked.' }, 403);
    }
    return jsonResponse(
      { authenticated: false },
      200,
      { 'Set-Cookie': buildSessionCookie(request, '', 0) },
    );
  }

  if (pathname.startsWith('/api/admin/')) {
    return jsonResponse({ error: 'Method not allowed or endpoint not found.' }, 405);
  }

  return jsonResponse({ error: 'API endpoint not found.' }, 404);
}

async function fetchAdminSpaShell(request: Request, env: WorkerEnv, origin: string): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return applyAdminPageSecurityHeaders(new Response('Method Not Allowed', { status: 405 }));
  }

  const method = request.method === 'HEAD' ? 'HEAD' : 'GET';
  // Fetch `/` rather than `/index.html` because Cloudflare Workers Static Assets
  // auto-redirects `/index.html` -> `/` (HTTP 307) under default `html_handling`.
  let nextUrl = new URL('/', origin);
  let assetRes: Response | null = null;

  for (let hop = 0; hop < 3; hop++) {
    const reqInit: RequestInit = {
      method,
      headers: { Accept: request.headers.get('accept') || 'text/html' },
    };
    assetRes = await env.ASSETS.fetch(new Request(nextUrl.toString(), reqInit));
    const isRedirect = assetRes.status >= 300 && assetRes.status < 400;
    const location = assetRes.headers.get('location');
    if (!isRedirect || !location) {
      break;
    }
    const resolved = new URL(location, nextUrl);
    if (resolved.origin !== origin) {
      break;
    }
    nextUrl = resolved;
  }

  if (!assetRes || (assetRes.status >= 300 && assetRes.status < 400)) {
    return applyAdminPageSecurityHeaders(
      new Response('Unable to load admin interface.', { status: 502 }),
    );
  }

  const headers = new Headers(assetRes.headers);
  headers.delete('location');
  return applyAdminPageSecurityHeaders(
    new Response(assetRes.body, {
      status: assetRes.status,
      statusText: assetRes.statusText,
      headers,
    }),
  );
}

function applyPublicSecurityHeaders(headers: Headers): void {
  if (!headers.has('X-Content-Type-Options')) {
    headers.set('X-Content-Type-Options', 'nosniff');
  }
  if (!headers.has('Referrer-Policy')) {
    headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  }
  if (!headers.has('X-Frame-Options')) {
    headers.set('X-Frame-Options', 'SAMEORIGIN');
  }
  if (!headers.has('Permissions-Policy')) {
    headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()');
  }
  if (!headers.has('Strict-Transport-Security')) {
    headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
}

function buildNotFoundTextResponse(): Response {
  const headers = new Headers({
    'Content-Type': 'text/plain; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Robots-Tag': 'noindex, nofollow',
  });
  applyPublicSecurityHeaders(headers);
  return new Response('Not Found', { status: 404, headers });
}

function buildNotFoundHtmlResponse(isGameRoute: boolean): Response {
  const heading = isGameRoute ? 'Game Not Found' : 'Page Not Found';
  const message = isGameRoute
    ? 'This game does not exist or may have been removed from the public PLAYZILLA catalog.'
    : 'The page you requested could not be found on PLAYZILLA.';
  const html = `<!doctype html>
<html lang="en" class="dark">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>404 ${heading} – PLAYZILLA</title>
    <meta name="robots" content="noindex, nofollow" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <style>
      body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#090C12;color:#F1F5F9;font-family:system-ui,-apple-system,sans-serif;padding:24px;box-sizing:border-box}
      main{max-width:480px;width:100%;text-align:center;background:#10151F;border:1px solid rgba(255,255,255,.1);border-radius:12px;padding:36px 28px}
      .code{font-family:ui-monospace,SFMono-Regular,monospace;font-size:14px;font-weight:700;color:#4ADE80;letter-spacing:.08em}
      h1{margin:10px 0 12px;font-size:28px;color:#F8FAFC}
      p{margin:0 0 24px;font-size:14px;line-height:1.6;color:#94A3B8}
      .actions{display:flex;gap:12px;justify-content:center;flex-wrap:wrap}
      a{display:inline-block;padding:10px 18px;border-radius:8px;font-size:14px;font-weight:600;text-decoration:none}
      .primary{background:#22C55E;color:#052E16}
      .secondary{border:1px solid rgba(255,255,255,.18);color:#F1F5F9}
    </style>
  </head>
  <body>
    <main>
      <div class="code">HTTP 404</div>
      <h1>${heading}</h1>
      <p>${message}</p>
      <div class="actions">
        <a class="primary" href="/">Return Home</a>
        <a class="secondary" href="/games/">Browse All Games</a>
      </div>
    </main>
  </body>
</html>`;

  const headers = new Headers({
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Robots-Tag': 'noindex, nofollow',
  });
  applyPublicSecurityHeaders(headers);
  return new Response(html, { status: 404, headers });
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    const pathname = url.pathname;
    const lowerPath = pathname.toLowerCase();

    if (pathname.startsWith('/api/')) {
      return handleAdminApi(request, env, pathname);
    }

    // Intercept `/admin` to serve the SPA shell directly (never redirecting to `/`)
    // while enforcing strict non-cache, noindex, and clickjacking headers.
    if (lowerPath === '/admin' || lowerPath.startsWith('/admin/')) {
      return fetchAdminSpaShell(request, env, url.origin);
    }

    // No AdSense publisher ID is configured yet; never serve HTML 200 or fake ads.txt.
    if (lowerPath === '/ads.txt') {
      return buildNotFoundTextResponse();
    }

    const assetResponse = await env.ASSETS.fetch(request);
    if (assetResponse.status === 404) {
      const accept = request.headers.get('accept') || '';
      const looksLikeStaticAsset =
        lowerPath.startsWith('/assets/') ||
        lowerPath.startsWith('/src/') ||
        /\.[a-z0-9]{1,8}$/i.test(lowerPath);
      if (looksLikeStaticAsset && !accept.includes('text/html')) {
        return buildNotFoundTextResponse();
      }
      if (looksLikeStaticAsset && !lowerPath.endsWith('.html')) {
        return buildNotFoundTextResponse();
      }
      return buildNotFoundHtmlResponse(lowerPath.startsWith('/game/'));
    }

    const headers = new Headers(assetResponse.headers);
    applyPublicSecurityHeaders(headers);
    return new Response(assetResponse.body, {
      status: assetResponse.status,
      statusText: assetResponse.statusText,
      headers,
    });
  },
};
