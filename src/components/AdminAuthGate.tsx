import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Lock, ShieldAlert } from 'lucide-react';
import type { AppRoute } from '../types/game';
import { buildPath, handleInternalLinkClick } from '../utils/routing';

interface AdminAuthGateProps {
  onNavigate: (next: AppRoute) => void;
  children: (onSignOut: () => void) => ReactNode;
}

type GateState =
  | { phase: 'loading' }
  | { phase: 'unavailable'; reason: string }
  | { phase: 'unconfigured' }
  | { phase: 'login' }
  | { phase: 'authenticated' };

interface StatusResponse {
  configured?: boolean;
  authenticated?: boolean;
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
        setState({ phase: 'unconfigured' });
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
              Game Studio stays locked until server-side authentication secrets are configured.
            </p>
            <p className="text-xs leading-relaxed text-[#94A3B8]">
              On Cloudflare Workers, configure{' '}
              <code className="font-mono text-[#38BDF8]">ADMIN_PASSWORD</code> and{' '}
              <code className="font-mono text-[#38BDF8]">ADMIN_SESSION_SECRET</code> (at least 16
              characters; 32+ random bytes recommended) under Worker Settings → Variables and Secrets.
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
