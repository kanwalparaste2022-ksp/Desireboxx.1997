import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkRateLimit,
  consumeOAuthState,
  createOAuthState,
  deleteOAuthSession,
  getAppUrl,
  getGoogleCallbackUrl,
  getOAuthSession,
  isAllowedRequestOrigin,
  parseCookies,
  renderOAuthCallbackHtml,
  resetRateLimitForTests,
  saveOAuthSession,
} from './oauth';

test('parseCookies parses cookie header safely', () => {
  const parsed = parseCookies('oauth_state_nonce=abc123; dbx_oauth_session=sess%3D1%2B2; malformed=%E0%A4%A');
  assert.equal(parsed['oauth_state_nonce'], 'abc123');
  assert.equal(parsed['dbx_oauth_session'], 'sess=1+2');
  assert.equal(parsed['malformed'], '%E0%A4%A');
});

test('createOAuthState and consumeOAuthState enforce single-use and nonce match', () => {
  const { state, nonce } = createOAuthState();

  // Wrong nonce fails and consumes state (single-use)
  const bad = consumeOAuthState(state, 'wrong-nonce');
  assert.equal(bad.valid, false);
  const replayAfterBad = consumeOAuthState(state, nonce);
  assert.equal(replayAfterBad.valid, false);

  // Valid pair succeeds once and rejects replay
  const pair2 = createOAuthState();
  const ok = consumeOAuthState(pair2.state, pair2.nonce);
  assert.equal(ok.valid, true);
  if (ok.valid) {
    assert.ok(ok.codeVerifier.length > 20);
  }
  const replay = consumeOAuthState(pair2.state, pair2.nonce);
  assert.equal(replay.valid, false);
});

test('APP_URL origin and Google callback URL ignore placeholder MY_APP_URL', () => {
  const prevUrl = process.env['APP_URL'];
  try {
    process.env['APP_URL'] = 'MY_APP_URL';
    assert.equal(getAppUrl(), 'http://localhost:3000');
    assert.equal(getGoogleCallbackUrl(), 'http://localhost:3000/auth/google/callback');
    assert.equal(isAllowedRequestOrigin('http://localhost:3000'), true);
    assert.equal(isAllowedRequestOrigin('https://evil.example'), false);

    process.env['APP_URL'] = 'https://ais-dev-example.run.app/';
    assert.equal(getAppUrl(), 'https://ais-dev-example.run.app');
    assert.equal(getGoogleCallbackUrl(), 'https://ais-dev-example.run.app/auth/google/callback');
    assert.equal(isAllowedRequestOrigin('https://ais-dev-example.run.app'), true);
    assert.equal(isAllowedRequestOrigin('http://localhost:3000'), false);
  } finally {
    if (prevUrl === undefined) delete process.env['APP_URL'];
    else process.env['APP_URL'] = prevUrl;
  }
});

test('OAuth session save/get/delete lifecycle', () => {
  saveOAuthSession('sid_1', { uid: 'usr_1', email: 'owner@example.com' });
  assert.deepEqual(getOAuthSession('sid_1'), { uid: 'usr_1', email: 'owner@example.com' });
  deleteOAuthSession('sid_1');
  assert.equal(getOAuthSession('sid_1'), null);
});

test('renderOAuthCallbackHtml escapes unsafe error HTML and never includes secrets', () => {
  const html = renderOAuthCallbackHtml(false, '<script>alert(1)</script>', '/admin');
  assert.ok(html.includes('OAUTH_AUTH_ERROR'));
  assert.ok(html.includes('window.opener.postMessage(msg, window.location.origin)'));
  assert.ok(!html.includes('<script>alert(1)</script>'));
});

test('checkRateLimit blocks after maxAttempts and resets cleanly', () => {
  resetRateLimitForTests('test:ip');
  for (let i = 0; i < 3; i += 1) {
    assert.equal(checkRateLimit('test:ip', 3, 60_000).allowed, true);
  }
  const blocked = checkRateLimit('test:ip', 3, 60_000);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSeconds >= 1);
  resetRateLimitForTests('test:ip');
});
