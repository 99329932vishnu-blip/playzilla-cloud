import assert from 'node:assert/strict';
import worker from '../worker.ts';

const origin = 'https://playzilla-games.vaghelavishnu0124.workers.dev';
const testPassword = 'Test-Admin-Pass-Only-For-Tests!2026';
const testSecret = 'test-session-secret-at-least-32-chars-long-9988';
const rotatedSecret = 'rotated-session-secret-at-least-32-chars-long-1122';

const mockAssets = {
  async fetch(input) {
    const req = input instanceof Request ? input : new Request(String(input));
    const url = new URL(req.url);
    if (url.pathname === '/index.html') {
      // Simulate Cloudflare Workers Static Assets default `auto-trailing-slash` redirect
      return new Response(null, { status: 307, headers: { Location: '/' } });
    }
    return new Response('<html><body><div id="root"></div></body></html>', {
      status: 200,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  },
};

function makeLoginRequest(password, extraHeaders = {}) {
  return new Request(`${origin}/api/admin/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'PLAYZILLA-Admin',
      Origin: origin,
      ...extraHeaders,
    },
    body: JSON.stringify({ password }),
  });
}

async function run() {
  let passed = 0;
  const check = async (name, fn) => {
    await fn();
    passed++;
    console.log(`PASS: ${name}`);
  };

  await check('1. Both secrets missing -> configured: false with both names and diagnostics', async () => {
    const res = await worker.fetch(new Request(`${origin}/api/admin/status`), { ASSETS: mockAssets });
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(body.configured, false);
    assert.equal(body.authenticated, false);
    assert.deepEqual(body.missing, ['ADMIN_PASSWORD', 'ADMIN_SESSION_SECRET']);
    assert.deepEqual(body.diagnostics, {
      adminPassword: { present: false, valid: false },
      adminSessionSecret: { present: false, valid: false },
    });
  });

  await check('2. Only ADMIN_PASSWORD missing -> names only ADMIN_PASSWORD, leaks no secret', async () => {
    const env = { ASSETS: mockAssets, ADMIN_SESSION_SECRET: testSecret };
    const statusText = await (await worker.fetch(new Request(`${origin}/api/admin/status`), env)).text();
    const status = JSON.parse(statusText);
    assert.equal(status.configured, false);
    assert.deepEqual(status.missing, ['ADMIN_PASSWORD']);
    assert.deepEqual(status.diagnostics, {
      adminPassword: { present: false, valid: false },
      adminSessionSecret: { present: true, valid: true },
    });
    assert.equal(statusText.includes(testSecret), false);
    assert.equal(statusText.includes(String(testSecret.length)), false);

    const loginRes = await worker.fetch(makeLoginRequest('anything'), env);
    const loginText = await loginRes.text();
    assert.equal(loginRes.status, 503);
    assert.deepEqual(JSON.parse(loginText).missing, ['ADMIN_PASSWORD']);
    assert.deepEqual(JSON.parse(loginText).diagnostics, {
      adminPassword: { present: false, valid: false },
      adminSessionSecret: { present: true, valid: true },
    });
    assert.equal(loginText.includes(testSecret), false);
  });

  await check('3. Only ADMIN_SESSION_SECRET missing -> names only ADMIN_SESSION_SECRET, leaks no secret', async () => {
    const env = { ASSETS: mockAssets, ADMIN_PASSWORD: testPassword };
    const statusText = await (await worker.fetch(new Request(`${origin}/api/admin/status`), env)).text();
    const status = JSON.parse(statusText);
    assert.equal(status.configured, false);
    assert.deepEqual(status.missing, ['ADMIN_SESSION_SECRET']);
    assert.deepEqual(status.diagnostics, {
      adminPassword: { present: true, valid: true },
      adminSessionSecret: { present: false, valid: false },
    });
    assert.equal(statusText.includes(testPassword), false);
    assert.equal(statusText.includes(String(testPassword.length)), false);

    const loginRes = await worker.fetch(makeLoginRequest(testPassword), env);
    assert.equal(loginRes.status, 503);
  });

  await check('4. Short ADMIN_SESSION_SECRET (<16 chars) -> present: true, valid: false without leaking value or length', async () => {
    const shortVal = 'too-short';
    const env = { ASSETS: mockAssets, ADMIN_PASSWORD: testPassword, ADMIN_SESSION_SECRET: shortVal };
    const statusText = await (await worker.fetch(new Request(`${origin}/api/admin/status`), env)).text();
    const status = JSON.parse(statusText);
    assert.equal(status.configured, false);
    assert.equal(status.missing.length, 1);
    assert.ok(status.missing[0].includes('ADMIN_SESSION_SECRET'));
    assert.ok(status.missing[0].includes('16'));
    assert.deepEqual(status.diagnostics, {
      adminPassword: { present: true, valid: true },
      adminSessionSecret: { present: true, valid: false },
    });
    assert.equal(statusText.includes(shortVal), false);
    assert.equal(statusText.includes(testPassword), false);
    assert.equal(statusText.includes(String(shortVal.length)), false);
  });

  await check('4b. Whitespace-only secrets -> present: true, valid: false', async () => {
    const env = { ASSETS: mockAssets, ADMIN_PASSWORD: '   ', ADMIN_SESSION_SECRET: '                ' };
    const res = await worker.fetch(new Request(`${origin}/api/admin/status`), env);
    const body = await res.json();
    assert.equal(body.configured, false);
    assert.deepEqual(body.diagnostics, {
      adminPassword: { present: true, valid: false },
      adminSessionSecret: { present: true, valid: false },
    });
  });

  const configuredEnv = {
    ASSETS: mockAssets,
    ADMIN_PASSWORD: `  ${testPassword}  `,
    ADMIN_SESSION_SECRET: `  ${testSecret}  `,
  };

  await check('5. Both secrets configured -> configured: true, authenticated: false, diagnostics true/true', async () => {
    const res = await worker.fetch(new Request(`${origin}/api/admin/status`), configuredEnv);
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(body.configured, true);
    assert.equal(body.authenticated, false);
    assert.equal(body.missing, undefined);
    assert.deepEqual(body.diagnostics, {
      adminPassword: { present: true, valid: true },
      adminSessionSecret: { present: true, valid: true },
    });
  });

  await check('6. Wrong password rejected with 401 and no session cookie', async () => {
    const res = await worker.fetch(makeLoginRequest('wrong-password'), configuredEnv);
    assert.equal(res.status, 401);
    assert.equal(res.headers.get('set-cookie'), null);
  });

  await check('7. Cross-origin and missing CSRF header blocked with 403', async () => {
    const badOrigin = await worker.fetch(
      makeLoginRequest(testPassword, { Origin: 'https://attacker.example' }),
      configuredEnv,
    );
    assert.equal(badOrigin.status, 403);

    const noCsrf = await worker.fetch(
      new Request(`${origin}/api/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: origin },
        body: JSON.stringify({ password: testPassword }),
      }),
      configuredEnv,
    );
    assert.equal(noCsrf.status, 403);
  });

  let sessionCookiePair = '';

  await check('8. Valid login issues HttpOnly; SameSite=Strict; Secure cookie', async () => {
    const res = await worker.fetch(makeLoginRequest(testPassword), configuredEnv);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.authenticated, true);
    assert.equal(typeof body.expiresAt, 'number');
    const setCookie = res.headers.get('set-cookie') || '';
    assert.ok(setCookie.startsWith('pz_admin_session='));
    assert.ok(setCookie.includes('HttpOnly'));
    assert.ok(setCookie.includes('SameSite=Strict'));
    assert.ok(setCookie.includes('Secure'));
    assert.equal(setCookie.includes(testPassword), false);
    assert.equal(setCookie.includes(testSecret), false);
    sessionCookiePair = setCookie.split(';')[0];
  });

  await check('9. Valid session cookie authenticates /api/admin/status', async () => {
    const res = await worker.fetch(
      new Request(`${origin}/api/admin/status`, { headers: { Cookie: sessionCookiePair } }),
      configuredEnv,
    );
    const body = await res.json();
    assert.equal(body.configured, true);
    assert.equal(body.authenticated, true);
  });

  await check('10. Tampered session cookie is rejected', async () => {
    const tampered =
      sessionCookiePair.slice(0, -2) + (sessionCookiePair.endsWith('aa') ? 'bb' : 'aa');
    const res = await worker.fetch(
      new Request(`${origin}/api/admin/status`, { headers: { Cookie: tampered } }),
      configuredEnv,
    );
    assert.equal((await res.json()).authenticated, false);
  });

  await check('11. Secret rotation invalidates existing session cookie', async () => {
    const res = await worker.fetch(
      new Request(`${origin}/api/admin/status`, { headers: { Cookie: sessionCookiePair } }),
      { ...configuredEnv, ADMIN_SESSION_SECRET: rotatedSecret },
    );
    assert.equal((await res.json()).authenticated, false);
  });

  await check('12. Logout clears cookie with Max-Age=0', async () => {
    const res = await worker.fetch(
      new Request(`${origin}/api/admin/logout`, {
        method: 'POST',
        headers: { 'X-Requested-With': 'PLAYZILLA-Admin', Origin: origin, Cookie: sessionCookiePair },
      }),
      configuredEnv,
    );
    assert.equal(res.status, 200);
    assert.ok((res.headers.get('set-cookie') || '').includes('Max-Age=0'));
  });

  await check('13. /admin, /admin/, /admin/login return 200 OK with security headers and no redirect', async () => {
    for (const p of ['/admin', '/admin/', '/admin/login']) {
      const res = await worker.fetch(new Request(`${origin}${p}`), configuredEnv);
      assert.equal(res.status, 200, `${p} returned ${res.status}`);
      assert.equal(res.headers.get('location'), null);
      assert.equal(res.headers.get('x-robots-tag'), 'noindex, nofollow');
      assert.equal(res.headers.get('x-frame-options'), 'DENY');
      assert.equal(res.headers.get('cache-control'), 'no-store');
      assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
      assert.equal(res.headers.get('referrer-policy'), 'no-referrer');
    }
  });

  const strictMockAssets = {
    async fetch(input) {
      const req = input instanceof Request ? input : new Request(String(input));
      const url = new URL(req.url);
      if (url.pathname === '/index.html') {
        return new Response(null, { status: 307, headers: { Location: '/' } });
      }
      const validPaths = new Set([
        '/',
        '/games/',
        '/game/neon-drift-3d/',
        '/game/turbo-apex/',
        '/game/cyber-maze/',
        '/game/hexa-flip/',
        '/game/star-breaker/',
        '/game/pulse-jump/',
        '/about/',
        '/contact/',
        '/privacy/',
        '/terms/',
        '/copyright/',
        '/disclaimer/',
        '/dmca/',
        '/third-party/',
        '/robots.txt',
        '/sitemap.xml',
      ]);
      if (validPaths.has(url.pathname)) {
        return new Response('<html><body>ok</body></html>', {
          status: 200,
          headers: { 'Content-Type': 'text/html; charset=utf-8' },
        });
      }
      return new Response('Not Found', { status: 404 });
    },
  };
  const strictEnv = { ...configuredEnv, ASSETS: strictMockAssets };

  await check('14. Valid public trailing-slash routes return 200 OK with public security headers', async () => {
    for (const p of ['/', '/games/', '/game/neon-drift-3d/', '/game/turbo-apex/', '/game/cyber-maze/', '/about/', '/privacy/']) {
      const res = await worker.fetch(new Request(`${origin}${p}`), strictEnv);
      assert.equal(res.status, 200, `${p} returned ${res.status}`);
      assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
      assert.equal(res.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
      assert.equal(res.headers.get('x-frame-options'), 'SAMEORIGIN');
      assert.ok(res.headers.get('permissions-policy'));
      assert.ok((res.headers.get('strict-transport-security') || '').includes('max-age=31536000'));
    }
  });

  await check('15. /ads.txt returns genuine 404 text/plain with noindex and no-store', async () => {
    const res = await worker.fetch(new Request(`${origin}/ads.txt`), strictEnv);
    const body = await res.text();
    assert.equal(res.status, 404);
    assert.ok((res.headers.get('content-type') || '').includes('text/plain'));
    assert.equal(res.headers.get('x-robots-tag'), 'noindex, nofollow');
    assert.equal(res.headers.get('cache-control'), 'no-store');
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(body.includes('google.com'), false);
    assert.equal(body.includes('pub-'), false);
  });

  await check('16. Unknown public routes return genuine 404 HTML with noindex', async () => {
    const res = await worker.fetch(new Request(`${origin}/does-not-exist/`), strictEnv);
    const body = await res.text();
    assert.equal(res.status, 404);
    assert.ok((res.headers.get('content-type') || '').includes('text/html'));
    assert.equal(res.headers.get('x-robots-tag'), 'noindex, nofollow');
    assert.equal(res.headers.get('cache-control'), 'no-store');
    assert.ok(body.includes('name="robots" content="noindex, nofollow"'));
    assert.ok(body.includes('Page Not Found'));
    assert.ok(body.includes('href="/games/"'));
  });

  await check('17. Nonexistent /game/<slug>/ route returns genuine 404 Game Not Found', async () => {
    const res = await worker.fetch(new Request(`${origin}/game/nonexistent-game/`), strictEnv);
    const body = await res.text();
    assert.equal(res.status, 404);
    assert.equal(res.headers.get('x-robots-tag'), 'noindex, nofollow');
    assert.ok(body.includes('Game Not Found'));
  });

  await check('18. Missing static asset returns 404 text/plain instead of HTML', async () => {
    const res = await worker.fetch(new Request(`${origin}/assets/missing-bundle.js`), strictEnv);
    assert.equal(res.status, 404);
    assert.ok((res.headers.get('content-type') || '').includes('text/plain'));
  });

  console.log(`\nALL ${passed}/${passed} WORKER AUTH TESTS PASSED`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
