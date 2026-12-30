import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response } from 'express';

/**
 * Local Node.js / AI Studio preview server matching the exact stateless
 * HMAC-SHA256 HttpOnly cookie authentication contract of `worker.ts`.
 *
 * Production Cloudflare Workers deployments run `worker.ts` via `wrangler.jsonc`,
 * NOT this Express server.
 */

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';
const SESSION_COOKIE_NAME = 'pz_admin_session';
const SESSION_TTL_SECONDS = 2 * 60 * 60; // 2 hours
const MIN_SECRET_LENGTH = 16;
const MAX_PASSWORD_LENGTH = 256;
const CSRF_HEADER_NAME = 'x-requested-with';
const CSRF_HEADER_VALUE = 'PLAYZILLA-Admin';

// Ephemeral random signing key fallback for local/preview only when ADMIN_SESSION_SECRET is unset
const runtimeFallbackSecret = crypto.randomBytes(32).toString('hex');

interface SessionPayload {
  sub: 'admin';
  iat: number;
  exp: number;
  v: 1;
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

function inspectSecretConfig(): SecretConfigResult {
  const rawPassword = typeof process.env.ADMIN_PASSWORD === 'string' ? process.env.ADMIN_PASSWORD : '';
  const rawEnvSecret =
    typeof process.env.ADMIN_SESSION_SECRET === 'string' ? process.env.ADMIN_SESSION_SECRET : '';
  const password = rawPassword.trim();
  const envSecret = rawEnvSecret.trim();

  const passwordPresent = rawPassword.length > 0;
  const passwordValid = password.length > 0;
  const sessionSecretPresent = rawEnvSecret.length > 0;
  const sessionSecretValid = envSecret.length >= MIN_SECRET_LENGTH;

  const diagnostics: SecretDiagnostics = {
    adminPassword: { present: passwordPresent, valid: passwordValid },
    adminSessionSecret: {
      present: sessionSecretPresent,
      valid: sessionSecretPresent ? sessionSecretValid : true,
    },
  };

  const missing: string[] = [];

  if (!passwordValid) {
    missing.push('ADMIN_PASSWORD');
  }
  if (sessionSecretPresent && !sessionSecretValid) {
    missing.push(`ADMIN_SESSION_SECRET (must be at least ${MIN_SECRET_LENGTH} characters)`);
  }

  if (missing.length > 0) {
    return {
      ready: false,
      password: '',
      sessionSecret: '',
      missing,
      diagnostics,
      errorMessage: `Missing or invalid server environment secret: ${missing.join(', ')}.`,
    };
  }

  const sessionSecret = sessionSecretValid ? envSecret : runtimeFallbackSecret;
  return {
    ready: true,
    password,
    sessionSecret,
    missing: [],
    diagnostics,
    errorMessage: null,
  };
}

function computeHmac(secret: string, message: string): Buffer {
  return crypto.createHmac('sha256', secret).update(message).digest();
}

function verifyPasswordConstantTime(candidate: string, expected: string, secret: string): boolean {
  const candidateDigest = computeHmac(secret, `pz-pw:${candidate}`);
  const expectedDigest = computeHmac(secret, `pz-pw:${expected}`);
  if (candidateDigest.length !== expectedDigest.length) return false;
  return crypto.timingSafeEqual(candidateDigest, expectedDigest);
}

function signSessionToken(secret: string): { token: string; expiresAt: number } {
  const nowSec = Math.floor(Date.now() / 1000);
  const expSec = nowSec + SESSION_TTL_SECONDS;
  const payload: SessionPayload = { sub: 'admin', iat: nowSec, exp: expSec, v: 1 };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const sigB64 = computeHmac(secret, payloadB64).toString('base64url');
  return { token: `${payloadB64}.${sigB64}`, expiresAt: expSec * 1000 };
}

function verifySessionToken(
  token: string,
  secret: string,
): { valid: true; expiresAt: number } | { valid: false } {
  const parts = token.split('.');
  if (parts.length !== 2) return { valid: false };
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return { valid: false };

  const expectedSig = computeHmac(secret, payloadB64);
  let providedSig: Buffer;
  try {
    providedSig = Buffer.from(sigB64, 'base64url');
  } catch {
    return { valid: false };
  }
  if (providedSig.length !== expectedSig.length) return { valid: false };
  if (!crypto.timingSafeEqual(providedSig, expectedSig)) return { valid: false };

  try {
    const payload = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf-8'),
    ) as Partial<SessionPayload>;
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

function getCookie(req: Request, name: string): string | null {
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return null;
  for (const pair of cookieHeader.split(';')) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    if (pair.slice(0, idx).trim() === name) {
      return pair.slice(idx + 1).trim();
    }
  }
  return null;
}

function isLocalHttp(req: Request): boolean {
  const proto = req.headers['x-forwarded-proto'] || req.protocol;
  const host = (req.headers.host || '').split(':')[0];
  return (
    proto === 'http' && (host === 'localhost' || host === '127.0.0.1' || host === '[::1]')
  );
}

function setSessionCookie(req: Request, res: Response, value: string, maxAgeSeconds: number): void {
  const attrs = [
    `${SESSION_COOKIE_NAME}=${value}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (!isLocalHttp(req)) {
    attrs.push('Secure');
    attrs[3] = 'SameSite=None';
    attrs.push('Partitioned');
  }
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function isSameOriginValid(req: Request): boolean {
  const origin = req.headers.origin;
  if (!origin || typeof origin !== 'string') return true;
  const host = (req.headers['x-forwarded-host'] || req.headers.host || '') as string;
  if (!host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

function hasCsrfHeader(req: Request): boolean {
  return req.headers[CSRF_HEADER_NAME] === CSRF_HEADER_VALUE;
}

function applyApiHeaders(_req: Request, res: Response): void {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Frame-Options', 'DENY');
}

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '4kb' }));

  app.use('/api/admin', (req, res, next) => {
    applyApiHeaders(req, res);
    next();
  });

  app.get('/api/admin/status', (req, res) => {
    const secrets = inspectSecretConfig();
    if (!secrets.ready) {
      res.json({
        configured: false,
        authenticated: false,
        authMode: 'node-preview',
        missing: secrets.missing,
        diagnostics: secrets.diagnostics,
        error: secrets.errorMessage,
        expiresAt: null,
      });
      return;
    }
    const token = getCookie(req, SESSION_COOKIE_NAME);
    if (!token) {
      res.json({
        configured: true,
        authenticated: false,
        authMode: 'node-preview',
        diagnostics: secrets.diagnostics,
        expiresAt: null,
      });
      return;
    }
    const verified = verifySessionToken(token, secrets.sessionSecret);
    res.json({
      configured: true,
      authenticated: verified.valid,
      authMode: 'node-preview',
      diagnostics: secrets.diagnostics,
      expiresAt: verified.valid ? verified.expiresAt : null,
    });
  });

  app.post('/api/admin/login', (req, res) => {
    if (!isSameOriginValid(req) || !hasCsrfHeader(req)) {
      res.status(403).json({ error: 'Cross-origin or invalid request blocked.' });
      return;
    }
    const secrets = inspectSecretConfig();
    if (!secrets.ready) {
      res.status(503).json({
        error: secrets.errorMessage,
        missing: secrets.missing,
        diagnostics: secrets.diagnostics,
      });
      return;
    }
    const candidate = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!candidate || candidate.length > MAX_PASSWORD_LENGTH) {
      res.status(401).json({ error: 'Invalid admin password.' });
      return;
    }
    if (!verifyPasswordConstantTime(candidate, secrets.password, secrets.sessionSecret)) {
      res.status(401).json({ error: 'Invalid admin password.' });
      return;
    }
    const session = signSessionToken(secrets.sessionSecret);
    setSessionCookie(req, res, session.token, SESSION_TTL_SECONDS);
    res.json({ authenticated: true, authMode: 'node-preview', expiresAt: session.expiresAt });
  });

  app.post('/api/admin/logout', (req, res) => {
    if (!isSameOriginValid(req) || !hasCsrfHeader(req)) {
      res.status(403).json({ error: 'Cross-origin or invalid request blocked.' });
      return;
    }
    setSessionCookie(req, res, '', 0);
    res.json({ authenticated: false });
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
        watch: process.env.DISABLE_HMR === 'true' ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { index: false, dotfiles: 'ignore' }));

    app.use((req, res) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        res.status(405).end();
        return;
      }
      let reqPath: string;
      try {
        reqPath = decodeURIComponent((req.path || '/').replace(/\/+$/, '') || '/');
      } catch {
        res.status(400).send('Bad Request');
        return;
      }
      const lowerReqPath = reqPath.toLowerCase();
      if (lowerReqPath === '/admin' || lowerReqPath.startsWith('/admin/')) {
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('X-Robots-Tag', 'noindex, nofollow');
        res.setHeader('X-Frame-Options', 'DENY');
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Referrer-Policy', 'no-referrer');
        res.sendFile(path.join(distDir, 'index.html'));
        return;
      }
      if (reqPath === '/') {
        res.sendFile(path.join(distDir, 'index.html'));
        return;
      }
      const candidate = path.resolve(distDir, `.${reqPath}`, 'index.html');
      if (candidate.startsWith(distDir + path.sep) && fs.existsSync(candidate)) {
        res.sendFile(candidate);
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PLAYZILLA preview server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
