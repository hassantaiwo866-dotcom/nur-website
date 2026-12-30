import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { openDb, migrate, subscribeContact, cleanupExpiredData } from '../src/db.js';
import { createRateLimiter } from '../src/rate-limit.js';
import { hashToken } from '../src/crypto.js';

function tmpDir() { return fs.mkdtempSync(path.join(os.tmpdir(), 'nur-waitlist-')); }

async function startServer(envOverrides = {}) {
  const dir = tmpDir();
  const dbPath = path.join(dir, 'waitlist.sqlite');
  const outbox = path.join(dir, 'outbox');
  const env = {
    PORT: '0',
    DB_PATH: dbPath,
    APP_BASE_URL: 'http://127.0.0.1:4321',
    WAITLIST_API_BASE_URL: 'http://127.0.0.1:8787',
    EMAIL_PROVIDER: 'file',
    EMAIL_OUTBOX_DIR: outbox,
    ADMIN_API_KEY: 'test-admin-key',
    RATE_LIMIT_MAX: '100',
    WAITLIST_REGISTRATION_ENABLED: 'true',
    POLICY_VERSION: '2026-12-23-test',
    ...envOverrides,
  };
  const prev = {};
  for (const [k, v] of Object.entries(env)) { prev[k] = process.env[k]; process.env[k] = String(v); }
  const mod = await import(`../src/server.js?test=${Date.now()}-${Math.random()}`);
  const server = mod.server;
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  return { server, base, dir, outbox, db: mod.db, dbPath, prevEnv: prev };
}

async function stopServer(s) {
  await new Promise((resolve) => s.server.close(resolve));
  try { s.db.close(); } catch {}
  if (s && s.prevEnv) {
    for (const [k, v] of Object.entries(s.prevEnv)) {
      if (v === undefined) delete process.env[k]; else process.env[k] = v;
    }
  }
}

function readOutbox(outbox) {
  if (!fs.existsSync(outbox)) return [];
  return fs.readdirSync(outbox).filter(f => f.endsWith('.json')).map(f => JSON.parse(fs.readFileSync(path.join(outbox, f), 'utf8')));
}

function extractToken(text, pathPart) {
  const m = text.match(new RegExp(`${pathPart}\\?token=([^"'&<>\\s]+)`));
  return m ? m[1] : null;
}

function submit(s, body, headers = {}) {
  return fetch(`${s.base}/api/waitlist/subscribe`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

function tokenRequest(s, action, token, method) {
  return fetch(`${s.base}/api/waitlist/${action}?token=${encodeURIComponent(token)}`, { method });
}

function contactByEmail(s, email) {
  return s.db.prepare('SELECT * FROM contacts WHERE email_normalized = ?').get(email.toLowerCase());
}

function activeTokens(s, contactId) {
  return s.db.prepare('SELECT * FROM tokens WHERE contact_id = ? AND used_at IS NULL').all(contactId);
}

function assertSecurityHeaders(res) {
  assert.equal(res.headers.get('cache-control'), 'no-store');
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(res.headers.get('referrer-policy'), 'no-referrer');
}

test('registration is fail-closed when disabled and creates no contact or email', async () => {
  const s = await startServer({ WAITLIST_REGISTRATION_ENABLED: 'false' });
  try {
    const statusRes = await fetch(`${s.base}/api/waitlist/status`);
    const status = await statusRes.json();
    assert.equal(status.operational, true);
    assert.equal(status.registrationEnabled, false);

    const res = await submit(s, { email: 'disabled@example.com', consent: true });
    assert.equal(res.status, 503);
    assert.equal((await res.json()).error, 'registration_disabled');
    assert.equal(s.db.prepare('SELECT COUNT(*) as n FROM contacts').get().n, 0);
    assert.equal(readOutbox(s.outbox).length, 0);
  } finally { await stopServer(s); }
});

test('subscribe requires explicit consent and valid email', async () => {
  const s = await startServer();
  try {
    let res = await submit(s, { email: 'bad', consent: true });
    assert.equal(res.status, 400);
    res = await submit(s, { email: 'ok@example.com', consent: false });
    assert.equal(res.status, 400);
    res = await submit(s, { email: 'ok@example.com', consent: 'true' });
    assert.equal(res.status, 400);
    res = await submit(s, { email: 123, consent: true });
    assert.equal(res.status, 400);
    res = await submit(s, {});
    assert.equal(res.status, 400);
  } finally { await stopServer(s); }
});

test('GET verification does not modify contact state and shows explicit action form', async () => {
  const s = await startServer();
  try {
    await submit(s, { email: 'get-verify@example.com', consent: true });
    const token = extractToken(readOutbox(s.outbox)[0].text, '/api/waitlist/verify');
    const before = contactByEmail(s, 'get-verify@example.com');
    assert.equal(before.status, 'pending_verification');

    const res = await tokenRequest(s, 'verify', token, 'GET');
    assert.equal(res.status, 200);
    assertSecurityHeaders(res);
    const body = await res.text();
    assert.match(body, /Confirm my email/);
    assert.match(body, /method="post"/);
    assert.match(res.headers.get('content-security-policy') || '', /default-src 'none'/);

    const after = contactByEmail(s, 'get-verify@example.com');
    assert.equal(after.status, 'pending_verification');
    assert.equal(after.verified_at, null);
    assert.equal(activeTokens(s, after.id).filter(t => t.purpose === 'verify').length, 1);
  } finally { await stopServer(s); }
});

test('GET unsubscribe does not modify contact state', async () => {
  const s = await startServer();
  try {
    await submit(s, { email: 'get-unsub@example.com', consent: true });
    const vToken = extractToken(readOutbox(s.outbox)[0].text, '/api/waitlist/verify');
    const confirmHtml = await (await tokenRequest(s, 'verify', vToken, 'POST')).text();
    const uToken = extractToken(confirmHtml, '/api/waitlist/unsubscribe');
    assert.ok(uToken);

    const getRes = await tokenRequest(s, 'unsubscribe', uToken, 'GET');
    assert.equal(getRes.status, 200);
    assertSecurityHeaders(getRes);
    assert.match(await getRes.text(), /Yes, unsubscribe me/);
    assert.equal(contactByEmail(s, 'get-unsub@example.com').status, 'verified');
    const contact = contactByEmail(s, 'get-unsub@example.com');
    assert.equal(activeTokens(s, contact.id).filter(t => t.purpose === 'unsubscribe').length, 1);
  } finally { await stopServer(s); }
});

test('explicit POST verification succeeds once; GET alone never confirms', async () => {
  const s = await startServer();
  try {
    await submit(s, { email: 'post-verify@example.com', consent: true });
    const token = extractToken(readOutbox(s.outbox)[0].text, '/api/waitlist/verify');
    await tokenRequest(s, 'verify', token, 'GET');
    assert.equal(contactByEmail(s, 'post-verify@example.com').status, 'pending_verification');

    const res = await tokenRequest(s, 'verify', token, 'POST');
    assert.equal(res.status, 200);
    assertSecurityHeaders(res);
    const html = await res.text();
    assert.match(html, /Email confirmed/);
    assert.equal(contactByEmail(s, 'post-verify@example.com').status, 'verified');
    const contact = contactByEmail(s, 'post-verify@example.com');
    const active = activeTokens(s, contact.id);
    assert.equal(active.filter(t => t.purpose === 'verify').length, 0);
    assert.equal(active.filter(t => t.purpose === 'unsubscribe').length, 1);
    assert.equal(active.filter(t => t.purpose === 'delete').length, 1);
  } finally { await stopServer(s); }
});

test('explicit POST unsubscribe succeeds once and GET alone does not unsubscribe', async () => {
  const s = await startServer();
  try {
    await submit(s, { email: 'post-unsub@example.com', consent: true });
    const vToken = extractToken(readOutbox(s.outbox)[0].text, '/api/waitlist/verify');
    const confirmHtml = await (await tokenRequest(s, 'verify', vToken, 'POST')).text();
    const uToken = extractToken(confirmHtml, '/api/waitlist/unsubscribe');
    assert.ok(uToken);

    const getRes = await tokenRequest(s, 'unsubscribe', uToken, 'GET');
    assert.equal(getRes.status, 200);
    assertSecurityHeaders(getRes);
    const getHtml = await getRes.text();
    assert.match(getHtml, /Yes, unsubscribe me/);
    assert.equal(contactByEmail(s, 'post-unsub@example.com').status, 'verified');

    const postRes = await tokenRequest(s, 'unsubscribe', uToken, 'POST');
    assert.equal(postRes.status, 200);
    assert.match(await postRes.text(), /Unsubscribed/);
    assert.equal(contactByEmail(s, 'post-unsub@example.com').status, 'unsubscribed');
  } finally { await stopServer(s); }
});

test('explicit POST deletion succeeds once and GET alone does not delete', async () => {
  const s = await startServer();
  try {
    await submit(s, { email: 'post-delete@example.com', consent: true });
    const vToken = extractToken(readOutbox(s.outbox)[0].text, '/api/waitlist/verify');
    const confirmHtml = await (await tokenRequest(s, 'verify', vToken, 'POST')).text();
    const dToken = extractToken(confirmHtml, '/api/waitlist/delete');
    assert.ok(dToken);

    const getRes = await tokenRequest(s, 'delete', dToken, 'GET');
    assert.equal(getRes.status, 200);
    assert.match(await getRes.text(), /Yes, delete my waitlist data/);
    assert.ok(contactByEmail(s, 'post-delete@example.com'));

    const postRes = await tokenRequest(s, 'delete', dToken, 'POST');
    assert.equal(postRes.status, 200);
    assert.match(await postRes.text(), /Data deleted/);
    assert.equal(contactByEmail(s, 'post-delete@example.com'), undefined);
  } finally { await stopServer(s); }
});

test('invalid tokens are rejected for GET and POST on all actions', async () => {
  const s = await startServer();
  try {
    for (const action of ['verify', 'unsubscribe', 'delete']) {
      const g = await tokenRequest(s, action, 'invalidtoken123456', 'GET');
      const p = await tokenRequest(s, action, 'invalidtoken123456', 'POST');
      assert.equal(g.status, 400);
      assert.equal(p.status, 400);
      assertSecurityHeaders(g);
      assertSecurityHeaders(p);
    }
  } finally { await stopServer(s); }
});

test('expired tokens are rejected for GET and POST', async () => {
  const s = await startServer({ TOKEN_TTL_HOURS: '0' });
  try {
    await submit(s, { email: 'expired@example.com', consent: true });
    const token = extractToken(readOutbox(s.outbox)[0].text, '/api/waitlist/verify');
    const g = await tokenRequest(s, 'verify', token, 'GET');
    const p = await tokenRequest(s, 'verify', token, 'POST');
    assert.equal(g.status, 400);
    assert.equal(p.status, 400);
    assert.match(await g.text(), /Expired link/);
    assert.equal(contactByEmail(s, 'expired@example.com').status, 'pending_verification');
  } finally { await stopServer(s); }
});

test('replayed tokens cannot repeat actions', async () => {
  const s = await startServer();
  try {
    await submit(s, { email: 'replay@example.com', consent: true });
    const vToken = extractToken(readOutbox(s.outbox)[0].text, '/api/waitlist/verify');
    const first = await tokenRequest(s, 'verify', vToken, 'POST');
    assert.equal(first.status, 200);
    const confirmHtml = await first.text();
    const uToken = extractToken(confirmHtml, '/api/waitlist/unsubscribe');
    const dToken = extractToken(confirmHtml, '/api/waitlist/delete');

    const replayVerify = await tokenRequest(s, 'verify', vToken, 'POST');
    assert.equal(replayVerify.status, 200);
    assert.match(await replayVerify.text(), /Already used/);
    assert.equal(contactByEmail(s, 'replay@example.com').status, 'verified');

    assert.equal((await tokenRequest(s, 'unsubscribe', uToken, 'POST')).status, 200);
    const replayUnsub = await tokenRequest(s, 'unsubscribe', uToken, 'POST');
    assert.match(await replayUnsub.text(), /already been used/i);
    assert.equal(contactByEmail(s, 'replay@example.com').status, 'unsubscribed');

    assert.equal((await tokenRequest(s, 'delete', dToken, 'POST')).status, 200);
    // Deletion cascades to tokens, so replay returns invalid (400) and cannot repeat the action.
    const replayDelete = await tokenRequest(s, 'delete', dToken, 'POST');
    assert.equal(replayDelete.status, 400);
    assert.match(await replayDelete.text(), /Invalid deletion link/);
    assert.equal(contactByEmail(s, 'replay@example.com'), undefined);
  } finally { await stopServer(s); }
});

test('re-subscription requires fresh consent and verification; old tokens cannot affect re-subscribed contact', async () => {
  const s = await startServer();
  try {
    const email = 'resub@example.com';
    await submit(s, { email, consent: true });
    const vToken = extractToken(readOutbox(s.outbox)[0].text, '/api/waitlist/verify');
    const confirmHtml = await (await tokenRequest(s, 'verify', vToken, 'POST')).text();
    const oldUnsub = extractToken(confirmHtml, '/api/waitlist/unsubscribe');
    const oldDelete = extractToken(confirmHtml, '/api/waitlist/delete');

    await tokenRequest(s, 'unsubscribe', oldUnsub, 'POST');
    assert.equal(contactByEmail(s, email).status, 'unsubscribed');
    const beforeMeta = contactByEmail(s, email).consent_timestamp;

    // Missing consent must not silently reactivate or touch metadata
    assert.equal((await submit(s, { email, consent: false })).status, 400);
    assert.equal(contactByEmail(s, email).status, 'unsubscribed');
    assert.equal(contactByEmail(s, email).consent_timestamp, beforeMeta);

    // Fresh explicit consent starts new verification and invalidates old tokens
    assert.equal((await submit(s, { email, consent: true })).status, 202);
    const contact = contactByEmail(s, email);
    assert.equal(contact.status, 'pending_verification');
    assert.notEqual(contact.consent_timestamp, beforeMeta);
    assert.equal(activeTokens(s, contact.id).length, 1);

    const oldTokens = [['unsubscribe', oldUnsub], ['delete', oldDelete]];
    for (const [action, oldToken] of oldTokens) {
      const g = await tokenRequest(s, action, oldToken, 'GET');
      const p = await tokenRequest(s, action, oldToken, 'POST');
      assert.equal(g.status, 200);
      assert.match(await g.text(), /already been used/i);
      assert.equal(p.status, 200);
      assert.match(await p.text(), /already been used/i);
    }
    assert.ok(contactByEmail(s, email));
    assert.equal(contactByEmail(s, email).status, 'pending_verification');

    // New verification succeeds
    const newToken = extractToken(readOutbox(s.outbox).at(-1).text, '/api/waitlist/verify');
    assert.notEqual(newToken, vToken);
    assert.equal((await tokenRequest(s, 'verify', newToken, 'POST')).status, 200);
    assert.equal(contactByEmail(s, email).status, 'verified');
  } finally { await stopServer(s); }
});

test('client-supplied consent timestamps cannot override server time', async () => {
  const s = await startServer();
  try {
    const before = Date.now();
    await submit(s, { email: 'timestamp@example.com', consent: true, consentTimestamp: '2001-01-01T00:00:00.000Z' });
    const contact = contactByEmail(s, 'timestamp@example.com');
    const parsed = Date.parse(contact.consent_timestamp);
    assert.ok(parsed >= before - 1000 && parsed <= Date.now() + 1000);
    assert.notEqual(contact.consent_timestamp, '2001-01-01T00:00:00.000Z');
  } finally { await stopServer(s); }
});

test('client-supplied policy versions cannot override server configuration', async () => {
  const s = await startServer({ POLICY_VERSION: 'server-policy-v1' });
  try {
    await submit(s, { email: 'policy@example.com', consent: true, policyVersion: 'client-fake-policy' });
    assert.equal(contactByEmail(s, 'policy@example.com').policy_version, 'server-policy-v1');
  } finally { await stopServer(s); }
});

test('pending contact has only one active verification token', async () => {
  const s = await startServer();
  try {
    await submit(s, { email: 'pending@example.com', consent: true });
    const firstToken = extractToken(readOutbox(s.outbox)[0].text, '/api/waitlist/verify');
    await submit(s, { email: 'pending@example.com', consent: true });
    const secondToken = extractToken(readOutbox(s.outbox)[1].text, '/api/waitlist/verify');
    assert.notEqual(firstToken, secondToken);
    const contact = contactByEmail(s, 'pending@example.com');
    assert.equal(activeTokens(s, contact.id).filter(t => t.purpose === 'verify').length, 1);
    assert.equal((await tokenRequest(s, 'verify', firstToken, 'POST')).status, 200);
    assert.match(await (await tokenRequest(s, 'verify', firstToken, 'POST')).text(), /Already used/);
    assert.equal(contactByEmail(s, 'pending@example.com').status, 'pending_verification');
    assert.equal((await tokenRequest(s, 'verify', secondToken, 'POST')).status, 200);
    assert.equal(contactByEmail(s, 'pending@example.com').status, 'verified');
  } finally { await stopServer(s); }
});

test('oversized request bodies return 413 and malformed JSON returns 400', async () => {
  const s = await startServer();
  try {
    const big = await submit(s, JSON.stringify({ email: 'a@example.com', consent: true, padding: 'x'.repeat(20000) }));
    assert.equal(big.status, 413);
    assert.equal((await big.json()).error, 'payload_too_large');
    const malformed = await submit(s, '{"email": "a@example.com",');
    assert.equal(malformed.status, 400);
    assert.equal((await malformed.json()).error, 'invalid_json');
    const empty = await submit(s, '');
    assert.equal(empty.status, 400);
  } finally { await stopServer(s); }
});

test('admin authentication rejects invalid keys, including different lengths', async () => {
  const s = await startServer();
  try {
    const noAuth = await fetch(`${s.base}/api/admin/exports/verified`);
    assert.equal(noAuth.status, 401);
    for (const key of ['', 'x', 'wrong-key', 'test-admin-key-longer']) {
      const res = await fetch(`${s.base}/api/admin/exports/verified`, { headers: { Authorization: `Bearer ${key}` } });
      assert.equal(res.status, 401);
    }
    const ok = await fetch(`${s.base}/api/admin/exports/verified`, { headers: { Authorization: 'Bearer test-admin-key' } });
    assert.equal(ok.status, 200);
    assert.equal((await ok.json()).count, 0);
  } finally { await stopServer(s); }
});

test('duplicate verified submissions do not send additional emails', async () => {
  const s = await startServer();
  try {
    const email = 'dup@example.com';
    await submit(s, { email, consent: true });
    const token = extractToken(readOutbox(s.outbox)[0].text, '/api/waitlist/verify');
    await tokenRequest(s, 'verify', token, 'POST');
    const before = contactByEmail(s, email).consent_timestamp;
    assert.equal((await submit(s, { email, consent: true })).status, 202);
    assert.equal((await submit(s, { email, consent: true })).status, 202);
    assert.equal(readOutbox(s.outbox).length, 1);
    const after = contactByEmail(s, email);
    assert.equal(after.status, 'verified');
    assert.equal(after.consent_timestamp, before);
  } finally { await stopServer(s); }
});

test('controlled email failure leaves consistent DB state; genuine retry succeeds', async () => {
  const dir = tmpDir();
  const dbPath = path.join(dir, 'waitlist.sqlite');
  const outbox = path.join(dir, 'outbox');
  const email = 'retry@example.com';

  const failing = await startServer({ DB_PATH: dbPath, EMAIL_OUTBOX_DIR: outbox, EMAIL_PROVIDER: 'smtp' });
  try {
    const res = await submit(failing, { email, consent: true });
    assert.equal(res.status, 503);
    assert.equal((await res.json()).error, 'delivery_unavailable');
    const contact = contactByEmail(failing, email);
    assert.equal(contact.status, 'pending_verification');
    assert.equal(activeTokens(failing, contact.id).filter(t => t.purpose === 'verify').length, 1);
    assert.equal(readOutbox(outbox).length, 0);
  } finally { await stopServer(failing); }

  const retrying = await startServer({ DB_PATH: dbPath, EMAIL_OUTBOX_DIR: outbox, EMAIL_PROVIDER: 'file' });
  try {
    const res = await submit(retrying, { email, consent: true });
    assert.equal(res.status, 202);
    assert.equal(readOutbox(outbox).length, 1);
    const token = extractToken(readOutbox(outbox)[0].text, '/api/waitlist/verify');
    assert.ok(token);
    const contact = contactByEmail(retrying, email);
    assert.equal(contact.status, 'pending_verification');
    const verifyTokens = activeTokens(retrying, contact.id).filter(t => t.purpose === 'verify');
    assert.equal(verifyTokens.length, 1);
    assert.equal(verifyTokens[0].token_hash, hashToken(token));
    assert.equal(readOutbox(outbox)[0].text.includes(token), true);

    const verifyRes = await tokenRequest(retrying, 'verify', token, 'POST');
    assert.equal(verifyRes.status, 200);
    assert.match(await verifyRes.text(), /Email confirmed/);
    assert.equal(contactByEmail(retrying, email).status, 'verified');
    assert.equal(activeTokens(retrying, contact.id).filter(t => t.purpose === 'verify').length, 0);
  } finally { await stopServer(retrying); }
});

test('invalid numeric env vars fail fast at startup', async () => {
  for (const bad of [
    { RATE_LIMIT_MAX: 'abc' }, { TOKEN_TTL_HOURS: '-1' }, { PORT: '99999' },
    { RATE_LIMIT_WINDOW_MS: '0' }, { EMAIL_TIMEOUT_MS: '50' }, { EMAIL_TIMEOUT_MS: 'abc' },
    { RATE_LIMIT_MAX_ENTRIES: '0' }, { RATE_LIMIT_MAX_ENTRIES: 'abc' },
  ]) {
    const dir = tmpDir();
    const env = {
      PORT: '0', DB_PATH: path.join(dir, 'waitlist.sqlite'), EMAIL_PROVIDER: 'file',
      EMAIL_OUTBOX_DIR: path.join(dir, 'outbox'), APP_BASE_URL: 'http://127.0.0.1:4321',
      WAITLIST_API_BASE_URL: 'http://127.0.0.1:8787', ...bad,
    };
    const prev = {};
    for (const [k, v] of Object.entries(env)) { prev[k] = process.env[k]; process.env[k] = String(v); }
    await assert.rejects(async () => { await import(`../src/server.js?test=${Date.now()}-${Math.random()}`); }, /INVALID_CONFIG:/);
    for (const [k, v] of Object.entries(prev)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
  }
});

test('health check works and DB is reachable', async () => {
  const s = await startServer();
  try {
    const res = await fetch(`${s.base}/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.ok, true);
    assert.equal(body.db, 'ok');
    assertSecurityHeaders(res);
  } finally { await stopServer(s); }
});

test('rate limit blocks excessive subscribe attempts', async () => {
  const s = await startServer({ RATE_LIMIT_MAX: '2', RATE_LIMIT_WINDOW_MS: '60000' });
  try {
    for (let i = 0; i < 2; i++) {
      const res = await submit(s, { email: `p${i}@example.com`, consent: true });
      assert.equal(res.status, 202);
    }
    const blocked = await submit(s, { email: 'p3@example.com', consent: true });
    assert.equal(blocked.status, 429);
    assert.equal(contactByEmail(s, 'p3@example.com'), undefined);
  } finally { await stopServer(s); }
});

test('subscribe + verify + unsubscribe + delete end-to-end (local file email)', async () => {
  const s = await startServer();
  try {
    const email = 'person@example.com';
    const res = await submit(s, { email, consent: true, consentTimestamp: '2026-12-23T00:00:00Z', policyVersion: '2026-12-23-test', source: 'test' });
    assert.equal(res.status, 202);
    assert.equal((await res.json()).ok, true);
    assert.equal(readOutbox(s.outbox).length, 1);
    const token = extractToken(readOutbox(s.outbox)[0].text, '/api/waitlist/verify');
    assert.ok(token);

    assert.equal(contactByEmail(s, email).status, 'pending_verification');
    assert.equal((await tokenRequest(s, 'verify', token, 'GET')).status, 200);
    assert.equal(contactByEmail(s, email).status, 'pending_verification');
    const verifyRes = await tokenRequest(s, 'verify', token, 'POST');
    assert.equal(verifyRes.status, 200);
    const verifyHtml = await verifyRes.text();
    assert.match(verifyHtml, /Email confirmed/);
    assert.match(verifyHtml, /N\u016br/);
    const unsubToken = extractToken(verifyHtml, '/api/waitlist/unsubscribe');
    const deleteToken = extractToken(verifyHtml, '/api/waitlist/delete');
    assert.ok(unsubToken);
    assert.ok(deleteToken);

    assert.equal((await submit(s, { email, consent: true })).status, 202);
    assert.equal(readOutbox(s.outbox).length, 1);

    assert.equal((await tokenRequest(s, 'unsubscribe', unsubToken, 'GET')).status, 200);
    assert.equal(contactByEmail(s, email).status, 'verified');
    const unsubRes = await tokenRequest(s, 'unsubscribe', unsubToken, 'POST');
    assert.equal(unsubRes.status, 200);
    assert.match(await unsubRes.text(), /Unsubscribed/);

    const adminRes = await fetch(`${s.base}/api/admin/exports/verified`, { headers: { Authorization: 'Bearer test-admin-key' } });
    assert.equal(adminRes.status, 200);
    assert.equal((await adminRes.json()).count, 0);

    assert.equal((await tokenRequest(s, 'delete', deleteToken, 'GET')).status, 200);
    assert.ok(contactByEmail(s, email));
    const delRes = await tokenRequest(s, 'delete', deleteToken, 'POST');
    assert.equal(delRes.status, 200);
    assert.match(await delRes.text(), /Data deleted/);
    assert.equal(contactByEmail(s, email), undefined);
  } finally { await stopServer(s); }
});

test('invalid/expired token is rejected', async () => {
  const s = await startServer({ TOKEN_TTL_HOURS: '0' });
  try {
    await submit(s, { email: 'late@example.com', consent: true });
    const token = extractToken(readOutbox(s.outbox)[0].text, '/api/waitlist/verify');
    const verifyRes = await tokenRequest(s, 'verify', token, 'GET');
    assert.equal(verifyRes.status, 400);
    assert.match(await verifyRes.text(), /Expired link/);
  } finally { await stopServer(s); }
});

test('subscribe returns 503 when email provider fails (no leak)', async () => {
  const s = await startServer({ EMAIL_PROVIDER: 'smtp' });
  try {
    const res = await submit(s, { email: 'fail@example.com', consent: true });
    assert.equal(res.status, 503);
    const body = await res.json();
    assert.equal(body.ok, false);
    assert.equal(body.error, 'delivery_unavailable');
    assert.equal(JSON.stringify(body).includes('SMTP_PROVIDER_NOT_IMPLEMENTED'), false);
  } finally { await stopServer(s); }
});

test('resend provider missing config fails fast at startup', async () => {
  const dir = tmpDir();
  const env = {
    PORT: '0', DB_PATH: path.join(dir, 'waitlist.sqlite'),
    APP_BASE_URL: 'http://127.0.0.1:4321',
    WAITLIST_API_BASE_URL: 'http://127.0.0.1:8787',
    EMAIL_PROVIDER: 'resend',
    EMAIL_FROM: 'N\u016br <waitlist@example.com>',
    RATE_LIMIT_MAX: '100',
  };
  const prev = {};
  for (const [k, v] of Object.entries(env)) { prev[k] = process.env[k]; process.env[k] = String(v); }
  delete process.env.RESEND_API_KEY;
  await assert.rejects(async () => {
    await import(`../src/server.js?test=${Date.now()}-${Math.random()}`);
  }, /MISSING_CONFIG:RESEND_API_KEY/);
  for (const [k, v] of Object.entries(prev)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
});

test('data persists across restart (same DB path)', async () => {
  const dir = tmpDir();
  const dbPath = path.join(dir, 'waitlist.sqlite');
  const outbox = path.join(dir, 'outbox');
  const common = {
    PORT: '0', DB_PATH: dbPath,
    APP_BASE_URL: 'http://127.0.0.1:4321',
    WAITLIST_API_BASE_URL: 'http://127.0.0.1:8787',
    EMAIL_PROVIDER: 'file', EMAIL_OUTBOX_DIR: outbox,
    ADMIN_API_KEY: 'test-admin-key', RATE_LIMIT_MAX: '100',
    POLICY_VERSION: '2026-12-23-test',
  };
  const prev = {};
  for (const [k, v] of Object.entries(common)) { prev[k] = process.env[k]; process.env[k] = String(v); }
  let mod = await import(`../src/server.js?test=${Date.now()}-${Math.random()}`);
  let server = mod.server; let db = mod.db;
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  let base = `http://127.0.0.1:${server.address().port}`;
  const res = await fetch(`${base}/api/waitlist/subscribe`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'persist@example.com', consent: true }) });
  assert.equal(res.status, 202);
  await new Promise((resolve) => server.close(resolve));
  try { db.close(); } catch {}

  mod = await import(`../src/server.js?test=${Date.now()}-${Math.random()}`);
  server = mod.server; db = mod.db;
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
  const token = extractToken(readOutbox(outbox)[0].text, '/api/waitlist/verify');
  const verifyRes = await fetch(`${base}/api/waitlist/verify?token=${encodeURIComponent(token)}`, { method: 'POST' });
  assert.equal(verifyRes.status, 200);
  assert.match(await verifyRes.text(), /Email confirmed/);
  await new Promise((resolve) => server.close(resolve));
  try { db.close(); } catch {}
  for (const [k, v] of Object.entries(prev)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
});

test('old verify token on an unsubscribed contact shows no action form and cannot reactivate', async () => {
  const s = await startServer();
  try {
    const email = 'old-verify-unsub@example.com';
    await submit(s, { email, consent: true });
    const token = extractToken(readOutbox(s.outbox)[0].text, '/api/waitlist/verify');
    const contact = contactByEmail(s, email);
    // Simulate an active verification token left on an unsubscribed contact.
    s.db.prepare(`UPDATE contacts SET status='unsubscribed', unsubscribed_at=? WHERE id=?`).run(new Date().toISOString(), contact.id);
    const meta = contact.consent_timestamp;

    const getRes = await tokenRequest(s, 'verify', token, 'GET');
    assert.equal(getRes.status, 200);
    assertSecurityHeaders(getRes);
    const getHtml = await getRes.text();
    assert.match(getHtml, /Already unsubscribed/);
    assert.doesNotMatch(getHtml, /<form method="post"/);

    const postRes = await tokenRequest(s, 'verify', token, 'POST');
    assert.equal(postRes.status, 200);
    assert.match(await postRes.text(), /This email address is unsubscribed/);
    assert.equal(contactByEmail(s, email).status, 'unsubscribed');
    assert.equal(contactByEmail(s, email).consent_timestamp, meta);
    assert.equal(activeTokens(s, contact.id).length, 0);
  } finally { await stopServer(s); }
});

test('unsubscribed consent metadata is preserved without fresh explicit consent', async () => {
  const s = await startServer();
  try {
    const email = 'preserve-meta@example.com';
    await submit(s, { email, consent: true });
    const vToken = extractToken(readOutbox(s.outbox)[0].text, '/api/waitlist/verify');
    const confirmHtml = await (await tokenRequest(s, 'verify', vToken, 'POST')).text();
    const uToken = extractToken(confirmHtml, '/api/waitlist/unsubscribe');
    assert.equal((await tokenRequest(s, 'unsubscribe', uToken, 'POST')).status, 200);
    const before = contactByEmail(s, email);
    assert.equal(before.status, 'unsubscribed');

    for (const body of [
      { email, consent: false },
      { email, consent: 'true', consentTimestamp: '2001-01-01T00:00:00.000Z', policyVersion: 'spoofed' },
      { email },
    ]) {
      assert.equal((await submit(s, body)).status, 400);
      const after = contactByEmail(s, email);
      assert.equal(after.status, 'unsubscribed');
      assert.equal(after.consent_timestamp, before.consent_timestamp);
      assert.equal(after.policy_version, before.policy_version);
      assert.equal(after.unsubscribed_at, before.unsubscribed_at);
    }
  } finally { await stopServer(s); }
});

test('admin export sends only minimum fields, verified consented rows only, and no CORS headers', async () => {
  const s = await startServer();
  try {
    await submit(s, { email: 'export-verified@example.com', consent: true });
    const vToken = extractToken(readOutbox(s.outbox)[0].text, '/api/waitlist/verify');
    assert.equal((await tokenRequest(s, 'verify', vToken, 'POST')).status, 200);
    await submit(s, { email: 'export-pending@example.com', consent: true });
    const pending = contactByEmail(s, 'export-pending@example.com');
    s.db.prepare(`UPDATE contacts SET status='unsubscribed' WHERE id=?`).run(pending.id);

    const res = await fetch(`${s.base}/api/admin/exports/verified`, {
      headers: { Authorization: 'Bearer test-admin-key', Origin: 'http://127.0.0.1:4321' },
    });
    assert.equal(res.status, 200);
    assertSecurityHeaders(res);
    assert.equal(res.headers.get('access-control-allow-origin'), null);
    const body = await res.json();
    assert.equal(body.count, 1);
    assert.deepEqual(Object.keys(body.contacts[0]).sort(), ['consent_timestamp', 'email', 'policy_version', 'verified_at']);
    assert.equal(body.contacts[0].email, 'export-verified@example.com');
  } finally { await stopServer(s); }
});

test('TRUST_PROXY=false ignores spoofed X-Forwarded-For; TRUST_PROXY=true uses first hop', async () => {
  const untrusted = await startServer({ RATE_LIMIT_MAX: '1', TRUST_PROXY: 'false' });
  try {
    const first = await submit(untrusted, { email: 'xff1@example.com', consent: true }, { 'X-Forwarded-For': '1.2.3.4' });
    assert.equal(first.status, 202);
    const second = await submit(untrusted, { email: 'xff2@example.com', consent: true }, { 'X-Forwarded-For': '5.6.7.8' });
    assert.equal(second.status, 429);
  } finally { await stopServer(untrusted); }

  const trusted = await startServer({ RATE_LIMIT_MAX: '1', TRUST_PROXY: 'true' });
  try {
    assert.equal((await submit(trusted, { email: 'xff3@example.com', consent: true }, { 'X-Forwarded-For': '1.2.3.4, 9.9.9.9' })).status, 202);
    assert.equal((await submit(trusted, { email: 'xff4@example.com', consent: true }, { 'X-Forwarded-For': '1.2.3.4, 9.9.9.9' })).status, 429);
    assert.equal((await submit(trusted, { email: 'xff5@example.com', consent: true }, { 'X-Forwarded-For': '5.6.7.8' })).status, 202);
  } finally { await stopServer(trusted); }
});

test('failed transaction rolls back contact and token changes consistently', () => {
  const dir = tmpDir();
  const db = openDb(path.join(dir, 'waitlist.sqlite'));
  try {
    migrate(db);
    const failingDb = {
      exec: (sql) => db.exec(sql),
      prepare: (sql) => sql.includes('INSERT INTO tokens')
        ? { run: () => { throw new Error('SIMULATED_DB_FAILURE'); } }
        : db.prepare(sql),
    };
    assert.throws(() => subscribeContact(failingDb, {
      email: 'rollback@example.com',
      policyVersion: 'test-v1',
      source: 'test',
      tokenHash: 'a'.repeat(64),
      verifyExpiresAt: new Date(Date.now() + 3600000).toISOString(),
    }), /SIMULATED_DB_FAILURE/);
    assert.equal(db.prepare('SELECT COUNT(*) as n FROM contacts').get().n, 0);
    assert.equal(db.prepare('SELECT COUNT(*) as n FROM tokens').get().n, 0);

    const ok = subscribeContact(db, {
      email: 'rollback@example.com',
      policyVersion: 'test-v1',
      source: 'test',
      tokenHash: 'b'.repeat(64),
      verifyExpiresAt: new Date(Date.now() + 3600000).toISOString(),
    });
    assert.equal(ok.shouldSendVerification, true);
    assert.equal(db.prepare('SELECT COUNT(*) as n FROM contacts').get().n, 1);
    assert.equal(db.prepare('SELECT COUNT(*) as n FROM tokens').get().n, 1);
  } finally { db.close(); }
});

test('malformed X-Forwarded-For headers do not bypass rate limits in trusted or untrusted modes', async () => {
  const untrusted = await startServer({ RATE_LIMIT_MAX: '1', TRUST_PROXY: 'false' });
  try {
    assert.equal((await submit(untrusted, { email: 'xff-bad-1@example.com', consent: true }, { 'X-Forwarded-For': 'not-an-ip' })).status, 202);
    assert.equal((await submit(untrusted, { email: 'xff-bad-2@example.com', consent: true }, { 'X-Forwarded-For': '9.9.9.9' })).status, 429);
    assert.equal((await submit(untrusted, { email: 'xff-bad-3@example.com', consent: true }, { 'X-Forwarded-For': '999.999.999.999' })).status, 429);
  } finally { await stopServer(untrusted); }

  const trusted = await startServer({ RATE_LIMIT_MAX: '1', TRUST_PROXY: 'true' });
  try {
    assert.equal((await submit(trusted, { email: 'xff-bad-4@example.com', consent: true }, { 'X-Forwarded-For': 'not-an-ip' })).status, 202);
    // Invalid first hop falls back to socket remote address, so repeated malformed headers share one bucket.
    assert.equal((await submit(trusted, { email: 'xff-bad-5@example.com', consent: true }, { 'X-Forwarded-For': '999.999.999.999' })).status, 429);
    assert.equal((await submit(trusted, { email: 'xff-bad-6@example.com', consent: true }, { 'X-Forwarded-For': '' })).status, 429);
    // Valid first hop with a malformed trailing proxy entry still uses the validated first hop.
    assert.equal((await submit(trusted, { email: 'xff-bad-7@example.com', consent: true }, { 'X-Forwarded-For': '1.2.3.4, garbage' })).status, 202);
    assert.equal((await submit(trusted, { email: 'xff-bad-8@example.com', consent: true }, { 'X-Forwarded-For': '1.2.3.4, 5.6.7.8' })).status, 429);
  } finally { await stopServer(trusted); }
});

test('URL env vars require absolute http/https URLs without embedded credentials', async () => {
  const validCases = [
    { APP_BASE_URL: 'http://localhost:4321', WAITLIST_API_BASE_URL: 'http://localhost:8787' },
    { APP_BASE_URL: 'https://nur.example.com/', WAITLIST_API_BASE_URL: 'https://api.nur.example.com/' },
    { APP_BASE_URL: 'http://127.0.0.1:4321', WAITLIST_API_BASE_URL: 'http://127.0.0.1:8787' },
  ];
  for (let i = 0; i < validCases.length; i++) {
    const s = await startServer(validCases[i]);
    try {
      assert.equal((await submit(s, { email: `url-${i}@example.com`, consent: true })).status, 202);
      const msg = readOutbox(s.outbox)[0].text;
      assert.match(msg, /Confirm: https?:\/\/[^\s]+/);
      assert.doesNotMatch(msg, /https?:\/\/[^/\s]*@/);
      assert.match(msg, /Privacy and waitlist information: https?:\/\/[^\s]+/);
    } finally { await stopServer(s); }
  }

  for (const bad of [
    { APP_BASE_URL: 'not-a-url' },
    { APP_BASE_URL: '/relative/path' },
    { APP_BASE_URL: 'ftp://example.com' },
    { APP_BASE_URL: 'mailto:person@example.com' },
    { APP_BASE_URL: 'http://' },
    { APP_BASE_URL: 'https://user:pass@example.com' },
    { WAITLIST_API_BASE_URL: 'bad-host' },
    { WAITLIST_API_BASE_URL: 'file:///etc/passwd' },
    { WAITLIST_API_BASE_URL: 'https://user@example.com' },
  ]) {
    const dir = tmpDir();
    const env = {
      PORT: '0', DB_PATH: path.join(dir, 'waitlist.sqlite'), EMAIL_PROVIDER: 'file',
      EMAIL_OUTBOX_DIR: path.join(dir, 'outbox'),
      APP_BASE_URL: 'http://127.0.0.1:4321',
      WAITLIST_API_BASE_URL: 'http://127.0.0.1:8787',
      ...bad,
    };
    const prev = {};
    for (const [k, v] of Object.entries(env)) { prev[k] = process.env[k]; process.env[k] = String(v); }
    await assert.rejects(async () => { await import(`../src/server.js?test=${Date.now()}-${Math.random()}`); }, /INVALID_CONFIG:(APP_BASE_URL|WAITLIST_API_BASE_URL)/);
    for (const [k, v] of Object.entries(prev)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
  }
});

test('rate limiter bounds entries, prunes expired keys, preserves active windows and validates config', () => {
  assert.throws(() => createRateLimiter({ windowMs: 99, max: 5 }), /INVALID_CONFIG:RATE_LIMIT_WINDOW_MS/);
  assert.throws(() => createRateLimiter({ windowMs: 1000, max: 0 }), /INVALID_CONFIG:RATE_LIMIT_MAX/);
  assert.throws(() => createRateLimiter({ windowMs: 1000, max: 5, maxEntries: 0 }), /INVALID_CONFIG:RATE_LIMIT_MAX_ENTRIES/);

  const t0 = 1000000;
  const rl = createRateLimiter({ windowMs: 1000, max: 2, maxEntries: 3 });
  assert.equal(rl.check('a', t0).allowed, true);
  assert.equal(rl.check('a', t0).allowed, true);
  assert.equal(rl.check('a', t0).allowed, false);
  assert.equal(rl.check('b', t0).allowed, true);
  assert.equal(rl.check('c', t0).allowed, true);
  assert.equal(rl.size, 3);
  assert.equal(rl.check('d', t0).allowed, true);
  assert.equal(rl.size, 3); // bounded; oldest active key evicted
  // Remaining active windows are preserved and enforced.
  assert.equal(rl.check('b', t0).allowed, true);
  assert.equal(rl.check('b', t0).allowed, false);
  assert.equal(rl.prune(t0 + 1001), 3);
  assert.equal(rl.size, 0);
  assert.equal(rl.check('a', t0 + 1001).allowed, true); // expired window reset

  const rl2 = createRateLimiter({ windowMs: 1000, max: 2, maxEntries: 10 });
  assert.equal(rl2.check('old', t0).allowed, true);
  assert.equal(rl2.check('fresh', t0 + 500).allowed, true);
  assert.equal(rl2.prune(t0 + 1001), 1);
  assert.equal(rl2.size, 1);
  assert.equal(rl2.check('fresh', t0 + 1001).allowed, true);
});

test('provisional retention cleanup expires pending contacts/tokens while preserving active data', () => {
  const db = openDb(path.join(tmpDir(), 'waitlist.sqlite'));
  const now = '2026-12-29T12:00:00.000Z';
  const old = '2026-11-01T12:00:00.000Z';
  try {
    migrate(db);
    db.prepare(`INSERT INTO contacts (email_normalized, consent, consent_timestamp, policy_version, source, status, created_at, updated_at) VALUES (?, 1, ?, 'v', 'test', ?, ?, ?)`)
      .run('old-pending@example.com', old, 'pending_verification', old, old);
    db.prepare(`INSERT INTO contacts (email_normalized, consent, consent_timestamp, policy_version, source, status, created_at, updated_at) VALUES (?, 1, ?, 'v', 'test', ?, ?, ?)`)
      .run('fresh-pending@example.com', now, 'pending_verification', now, now);
    db.prepare(`INSERT INTO contacts (email_normalized, consent, consent_timestamp, policy_version, source, status, verified_at, created_at, updated_at) VALUES (?, 1, ?, 'v', 'test', 'verified', ?, ?, ?)`)
      .run('verified@example.com', now, now, now, now);
    db.prepare(`INSERT INTO contacts (email_normalized, consent, consent_timestamp, policy_version, source, status, unsubscribed_at, created_at, updated_at) VALUES (?, 1, ?, 'v', 'test', 'unsubscribed', ?, ?, ?)`)
      .run('unsubscribed@example.com', old, old, old, old);

    const insertToken = db.prepare(`INSERT INTO tokens (contact_id, purpose, token_hash, expires_at, used_at, created_at) VALUES (?, ?, ?, ?, ?, ?)`);
    const ids = Object.fromEntries(db.prepare('SELECT id, email_normalized FROM contacts').all().map(r => [r.email_normalized, r.id]));
    insertToken.run(ids['old-pending@example.com'], 'verify', 'h1', '2026-12-01T00:00:00.000Z', null, old);
    insertToken.run(ids['fresh-pending@example.com'], 'verify', 'h2', '2027-01-01T00:00:00.000Z', null, now);
    insertToken.run(ids['verified@example.com'], 'verify', 'h3', '2026-11-01T00:00:00.000Z', old, old);
    insertToken.run(ids['verified@example.com'], 'unsubscribe', 'h4', '2028-01-01T00:00:00.000Z', null, now);
    insertToken.run(ids['unsubscribed@example.com'], 'delete', 'h5', '2027-01-01T00:00:00.000Z', null, old);

    const first = cleanupExpiredData(db, { now });
    assert.equal(first.deletedPendingContacts, 1);
    assert.equal(first.deletedTokens, 2); // expired pending token cascaded + expired/used verified token
    assert.equal(first.provisional, true);

    assert.equal(db.prepare('SELECT COUNT(*) as n FROM contacts').get().n, 3);
    assert.equal(db.prepare('SELECT email_normalized FROM contacts ORDER BY email_normalized').all().map(r => r.email_normalized).join(','),
      'fresh-pending@example.com,unsubscribed@example.com,verified@example.com');
    assert.deepEqual(db.prepare('SELECT token_hash FROM tokens ORDER BY token_hash').all().map(r => r.token_hash), ['h2', 'h4', 'h5']);

    const second = cleanupExpiredData(db, { now });
    assert.equal(second.deletedPendingContacts, 0);
    assert.equal(second.deletedTokens, 0);
    assert.throws(() => cleanupExpiredData(db, { now, pendingTtlDays: 0 }), /INVALID_RETENTION_CONFIG/);
  } finally { db.close(); }
});

test('retention cleanup rolls back all changes on DB failure', () => {
  const db = openDb(path.join(tmpDir(), 'waitlist.sqlite'));
  const now = '2026-12-29T12:00:00.000Z';
  const old = '2026-11-01T12:00:00.000Z';
  try {
    migrate(db);
    db.prepare(`INSERT INTO contacts (email_normalized, consent, consent_timestamp, policy_version, source, status, created_at, updated_at) VALUES (?, 1, ?, 'v', 'test', 'pending_verification', ?, ?)`)
      .run('rollback-pending@example.com', old, old, old);
    db.prepare(`INSERT INTO tokens (contact_id, purpose, token_hash, expires_at, used_at, created_at) VALUES (1, 'verify', 'h1', ?, NULL, ?)`)
      .run('2026-11-02T00:00:00.000Z', old);

    const failingDb = {
      exec: (sql) => db.exec(sql),
      prepare: (sql) => sql.includes('DELETE FROM tokens')
        ? { run: () => { throw new Error('SIMULATED_CLEANUP_FAILURE'); } }
        : db.prepare(sql),
    };
    assert.throws(() => cleanupExpiredData(failingDb, { now }), /SIMULATED_CLEANUP_FAILURE/);
    assert.equal(db.prepare('SELECT COUNT(*) as n FROM contacts').get().n, 1);
    assert.equal(db.prepare('SELECT COUNT(*) as n FROM tokens').get().n, 1);
  } finally { db.close(); }
});

test('concurrent POST requests with the same token consume it at most once', async () => {
  const s = await startServer();
  try {
    await submit(s, { email: 'race@example.com', consent: true });
    const token = extractToken(readOutbox(s.outbox)[0].text, '/api/waitlist/verify');
    assert.ok(token);

    const responses = await Promise.all(Array.from({ length: 6 }, () => tokenRequest(s, 'verify', token, 'POST')));
    const bodies = await Promise.all(responses.map(r => r.text()));
    assert.equal(responses.filter(r => r.status === 200).length, 6);
    assert.equal(bodies.filter(b => b.includes('Email confirmed')).length, 1);
    assert.equal(bodies.filter(b => b.includes('Already used')).length, 5);

    const contact = contactByEmail(s, 'race@example.com');
    assert.equal(contact.status, 'verified');
    assert.equal(activeTokens(s, contact.id).filter(t => t.purpose === 'verify').length, 0);
    assert.equal(activeTokens(s, contact.id).filter(t => t.purpose === 'unsubscribe').length, 1);
    assert.equal(activeTokens(s, contact.id).filter(t => t.purpose === 'delete').length, 1);
    assert.equal(s.db.prepare('SELECT COUNT(*) as n FROM tokens WHERE token_hash = ?').get(hashToken(token)).n, 1);
    assert.equal((await tokenRequest(s, 'verify', token, 'POST')).status, 200);
    assert.match(await (await tokenRequest(s, 'verify', token, 'POST')).text(), /Already used/);
  } finally { await stopServer(s); }
});
