import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Lock, ShieldAlert } from 'lucide-react';
import type { AppRoute } from '../types/game';
import { buildPath, handleInternalLinkClick } from '../utils/routing';

interface AdminAuthGateProps {
  onNavigate: (next: AppRoute) => void;
  children: (onSignOut: () => void) => ReactNode;
}

interface SecretBindingDiagnostic {
  present: boolean;
  valid: boolean;
}

interface SecretDiagnostics {
  adminPassword: SecretBindingDiagnostic;
  adminSessionSecret: SecretBindingDiagnostic;
}

type GateState =
  | { phase: 'loading' }
  | { phase: 'unavailable'; reason: string }
  | { phase: 'unconfigured'; missing: string[]; diagnostics?: SecretDiagnostics; error?: string }
  | { phase: 'login' }
  | { phase: 'authenticated' };

interface StatusResponse {
  configured?: boolean;
  authenticated?: boolean;
  missing?: string[];
  diagnostics?: SecretDiagnostics;
  error?: string;
}

function isSecretBindingDiagnostic(value: unknown): value is SecretBindingDiagnostic {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as SecretBindingDiagnostic).present === 'boolean' &&
    typeof (value as SecretBindingDiagnostic).valid === 'boolean'
  );
}

function parseDiagnostics(value: unknown): SecretDiagnostics | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const candidate = value as Partial<SecretDiagnostics>;
  if (
    isSecretBindingDiagnostic(candidate.adminPassword) &&
    isSecretBindingDiagnostic(candidate.adminSessionSecret)
  ) {
    return {
      adminPassword: candidate.adminPassword,
      adminSessionSecret: candidate.adminSessionSecret,
    };
  }
  return undefined;
}

const CSRF_HEADERS: Record<string, string> = {
  'X-Requested-With': 'PLAYZILLA-Admin',
};

export default function AdminAuthGate({ onNavigate, children }: AdminAuthGateProps) {
  const [state, setState] = useState<GateState>({ phase: 'loading' });
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const checkStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/status', {
        method: 'GET',
        credentials: 'same-origin',
        cache: 'no-store',
      });
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) {
        setState({
          phase: 'unavailable',
          reason:
            'No Cloudflare Worker or backend authentication endpoint is responding at /api/admin/status, so /admin remains locked.',
        });
        return;
      }

      const data = (await res.json()) as StatusResponse;
      if (data.authenticated === true) {
        setState({ phase: 'authenticated' });
        return;
      }
      if (data.configured === false) {
        setState({
          phase: 'unconfigured',
          missing: Array.isArray(data.missing)
            ? data.missing.filter((m): m is string => typeof m === 'string' && m.length > 0)
            : [],
          diagnostics: parseDiagnostics(data.diagnostics),
          error: typeof data.error === 'string' ? data.error : undefined,
        });
        return;
      }
      if (data.configured === true) {
        setState({ phase: 'login' });
        return;
      }
      setState({
        phase: 'unavailable',
        reason: 'Unable to verify admin authentication status. Access remains locked.',
      });
    } catch {
      setState({
        phase: 'unavailable',
        reason:
          'Unable to reach the authentication endpoint. /admin fails closed until server-side authentication is available.',
      });
    }
  }, []);

  useEffect(() => {
    void checkStatus();
  }, [checkStatus]);

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!password) {
      setError('Enter the admin password.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          ...CSRF_HEADERS,
        },
        cache: 'no-store',
        body: JSON.stringify({ password }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        setError('Authentication endpoint returned an unexpected response.');
        return;
      }
      const data = (await res.json()) as { authenticated?: boolean; error?: string };
      if (!res.ok || data.authenticated !== true) {
        setError(data.error || 'Sign-in failed.');
        return;
      }
      setPassword('');
      setState({ phase: 'authenticated' });
    } catch {
      setError('Unable to reach the authentication endpoint.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOut = useCallback(() => {
    setPassword('');
    setError(null);
    setState({ phase: 'login' });
    void fetch('/api/admin/logout', {
      method: 'POST',
      credentials: 'same-origin',
      headers: CSRF_HEADERS,
      cache: 'no-store',
    }).finally(() => {
      void checkStatus();
    });
  }, [checkStatus]);

  if (state.phase === 'authenticated') {
    return <>{children(handleSignOut)}</>;
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-16 sm:px-6">
      <div className="rounded-xl border border-white/10 bg-[#10151F] p-6 sm:p-8">
        {state.phase === 'loading' && (
          <div className="flex flex-col items-center py-6 text-center">
            <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#38BDF8] border-t-transparent" />
            <p className="mt-3 text-sm text-[#94A3B8]">Checking admin access...</p>
          </div>
        )}

        {state.phase === 'unavailable' && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 text-[#FACC15]">
              <ShieldAlert className="h-6 w-6 shrink-0" aria-hidden="true" />
              <h1 className="font-display text-2xl font-bold text-[#F8FAFC]">
                Admin Access Locked
              </h1>
            </div>
            <p className="text-sm leading-relaxed text-[#CBD5E1]">{state.reason}</p>
            <p className="text-xs leading-relaxed text-[#94A3B8]">
              Deploy with <code className="font-mono text-[#38BDF8]">wrangler.jsonc</code> +{' '}
              <code className="font-mono text-[#38BDF8]">worker.ts</code> and set the{' '}
              <code className="font-mono text-[#38BDF8]">ADMIN_PASSWORD</code> and{' '}
              <code className="font-mono text-[#38BDF8]">ADMIN_SESSION_SECRET</code> secrets in
              Cloudflare Workers, or protect <code className="font-mono text-[#38BDF8]">/admin</code>{' '}
              with Cloudflare Access.
            </p>
            <div className="pt-2">
              <a
                href={buildPath({ page: 'home' })}
                onClick={(e) => handleInternalLinkClick(e, { page: 'home' }, onNavigate)}
                className="inline-flex h-10 items-center justify-center rounded-lg bg-[#22C55E] px-5 text-sm font-bold text-[#052E16] hover:bg-[#4ADE80] transition-colors"
              >
                Return to Home
              </a>
            </div>
          </div>
        )}

        {state.phase === 'unconfigured' && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 text-[#FACC15]">
              <ShieldAlert className="h-6 w-6 shrink-0" aria-hidden="true" />
              <h1 className="font-display text-2xl font-bold text-[#F8FAFC]">
                Admin Secrets Not Configured
              </h1>
            </div>
            <p className="text-sm leading-relaxed text-[#CBD5E1]">
              Game Studio stays locked until required server-side authentication secrets are configured in Cloudflare Workers.
            </p>
            {state.diagnostics && (
              <div className="rounded-lg border border-white/10 bg-[#090C12] p-3.5 text-xs">
                <p className="font-semibold text-[#E2E8F0]">Runtime Binding Check:</p>
                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {[
                    { name: 'ADMIN_PASSWORD', status: state.diagnostics.adminPassword },
                    { name: 'ADMIN_SESSION_SECRET', status: state.diagnostics.adminSessionSecret },
                  ].map(({ name, status }) => (
                    <div
                      key={name}
                      className="rounded border border-white/10 bg-[#10151F] px-3 py-2"
                    >
                      <div className="font-mono text-[11px] text-[#E2E8F0]">{name}</div>
                      <div className="mt-1 flex items-center gap-3 text-[11px]">
                        <span className={status.present ? 'text-[#4ADE80]' : 'text-[#FDBA74]'}>
                          Present: {status.present ? 'Yes' : 'No'}
                        </span>
                        <span className={status.valid ? 'text-[#4ADE80]' : 'text-[#FDBA74]'}>
                          Valid: {status.valid ? 'Yes' : 'No'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {state.missing.length > 0 && (
              <div className="rounded-lg border border-[#F97316]/35 bg-[#090C12] p-3.5 text-xs">
                <p className="font-semibold text-[#FDBA74]">Missing or invalid Worker Secrets:</p>
                <ul className="mt-1.5 list-disc space-y-1 pl-5 font-mono text-[#E2E8F0]">
                  {state.missing.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            )}
            <div className="rounded-lg border border-white/10 bg-[#090C12] p-3.5 text-xs leading-relaxed text-[#94A3B8]">
              <p className="font-semibold text-[#E2E8F0]">How to configure in Cloudflare Dashboard:</p>
              <ol className="mt-1.5 list-decimal space-y-1 pl-5">
                <li>Open <strong className="text-[#CBD5E1]">Workers &amp; Pages → playzilla-games</strong>.</li>
                <li>Go to <strong className="text-[#CBD5E1]">Settings → Variables and Secrets → Add</strong>.</li>
                <li>
                  Add type <strong className="text-[#CBD5E1]">Secret</strong> (encrypted) for both{' '}
                  <code className="font-mono text-[#38BDF8]">ADMIN_PASSWORD</code> and{' '}
                  <code className="font-mono text-[#38BDF8]">ADMIN_SESSION_SECRET</code> (at least
                  16 characters; 32+ random bytes recommended). Do not add a{' '}
                  <code className="font-mono text-[#38BDF8]">VITE_</code> prefix.
                </li>
                <li>Click <strong className="text-[#CBD5E1]">Deploy / Save</strong>, then refresh this page.</li>
              </ol>
            </div>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setState({ phase: 'loading' });
                  void checkStatus();
                }}
                className="inline-flex h-10 items-center justify-center rounded-lg border border-[#38BDF8]/40 bg-[#38BDF8]/10 px-4 text-sm font-semibold text-[#7DD3FC] hover:bg-[#38BDF8]/20 transition-colors cursor-pointer"
              >
                Check Again
              </button>
              <a
                href={buildPath({ page: 'home' })}
                onClick={(e) => handleInternalLinkClick(e, { page: 'home' }, onNavigate)}
                className="inline-flex h-10 items-center justify-center rounded-lg bg-[#22C55E] px-5 text-sm font-bold text-[#052E16] hover:bg-[#4ADE80] transition-colors"
              >
                Return to Home
              </a>
            </div>
          </div>
        )}

        {state.phase === 'login' && (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div className="flex items-center gap-3 text-[#4ADE80]">
              <Lock className="h-6 w-6 shrink-0" aria-hidden="true" />
              <h1 className="font-display text-2xl font-bold text-[#F8FAFC]">Admin Sign In</h1>
            </div>
            <p className="text-sm leading-relaxed text-[#94A3B8]">
              Game Studio is restricted. Enter the admin password to access browser-local catalog controls.
            </p>

            {error && (
              <div
                role="alert"
                className="rounded-lg border border-[#F97316]/40 bg-[#F97316]/10 px-3.5 py-2.5 text-sm text-[#FDBA74]"
              >
                {error}
              </div>
            )}

            <div>
              <label htmlFor="admin-login-pass" className="block text-xs font-medium text-[#CBD5E1]">
                Admin Password
              </label>
              <input
                id="admin-login-pass"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-lg border border-white/12 bg-[#090C12] px-3 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:border-[#22C55E] focus:outline-none"
                placeholder="Enter admin password"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-[#22C55E] px-5 text-sm font-bold text-[#052E16] hover:bg-[#4ADE80] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {submitting ? 'Verifying...' : 'Sign In'}
            </button>

            <p className="text-center text-xs text-[#64748B]">
              <a
                href={buildPath({ page: 'home' })}
                onClick={(e) => handleInternalLinkClick(e, { page: 'home' }, onNavigate)}
                className="hover:text-[#CBD5E1] transition-colors"
              >
                Back to public site
              </a>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
