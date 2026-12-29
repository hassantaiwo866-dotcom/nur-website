import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createEmailSender } from '../src/email.js';

function tmpDir() { return fs.mkdtempSync(path.join(os.tmpdir(), 'nur-waitlist-email-')); }

test('resend adapter requires config', async () => {
  assert.throws(() => createEmailSender({ EMAIL_PROVIDER: 'resend', EMAIL_FROM: 'a@example.com' }), /MISSING_CONFIG:RESEND_API_KEY/);
  assert.throws(() => createEmailSender({ EMAIL_PROVIDER: 'resend', RESEND_API_KEY: 're_test' }), /MISSING_CONFIG:EMAIL_FROM/);
});

test('resend adapter sends expected request (mocked)', async () => {
  const calls = [];
  const fetchImpl = async (url, opts) => {
    calls.push({ url, opts: { ...opts, headers: { ...opts.headers } } });
    return new Response(JSON.stringify({ id: 'email_123' }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };
  const sender = createEmailSender({
    EMAIL_PROVIDER: 'resend',
    RESEND_API_KEY: 're_test_key',
    EMAIL_FROM: 'Nūr <waitlist@example.com>',
  }, { fetchImpl });

  const result = await sender.send({ to: 'person@example.com', subject: 'Confirm', text: 'hello' });
  assert.equal(result.ok, true);
  assert.equal(result.provider, 'resend');
  assert.equal(result.id, 'email_123');
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://api.resend.com/emails');
  assert.equal(calls[0].opts.method, 'POST');
  assert.equal(calls[0].opts.headers.Authorization, 'Bearer re_test_key');
  const body = JSON.parse(calls[0].opts.body);
  assert.deepEqual(body.to, ['person@example.com']);
  assert.equal(body.from, 'Nūr <waitlist@example.com>');
  assert.equal(body.subject, 'Confirm');
  assert.equal(body.text, 'hello');
});

test('resend adapter handles provider failure safely', async () => {
  const fetchImpl = async () => new Response(JSON.stringify({ name: 'validation_error', message: 'bad' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
  const sender = createEmailSender({ EMAIL_PROVIDER: 'resend', RESEND_API_KEY: 're_bad', EMAIL_FROM: 'Nūr <waitlist@example.com>' }, { fetchImpl });
  await assert.rejects(() => sender.send({ to: 'person@example.com', subject: 's', text: 't' }), (err) => {
    assert.equal(err.message, 'EMAIL_PROVIDER_ERROR');
    assert.equal(err.status, 400);
    assert.equal(err.provider, 'resend');
    // Must not leak API key
    assert.equal(String(err).includes('re_bad'), false);
    return true;
  });
});

test('resend adapter handles timeout (AbortSignal-aware mock, valid >=100ms timeout)', async () => {
  let abortObserved = false;
  let fetchCalls = 0;
  const fetchImpl = async (_url, opts) => {
    fetchCalls += 1;
    return new Promise((_resolve, reject) => {
      if (opts.signal.aborted) {
        abortObserved = true;
        const e = new Error('aborted'); e.name = 'AbortError'; reject(e);
        return;
      }
      opts.signal.addEventListener('abort', () => {
        abortObserved = true;
        const e = new Error('aborted'); e.name = 'AbortError'; reject(e);
      }, { once: true });
    });
  };
  const sender = createEmailSender({ EMAIL_PROVIDER: 'resend', RESEND_API_KEY: 're_test_key', EMAIL_FROM: 'Nūr <waitlist@example.com>', EMAIL_TIMEOUT_MS: '100' }, { fetchImpl });
  await assert.rejects(() => sender.send({ to: 'person@example.com', subject: 's', text: 't' }), (err) => {
    assert.equal(err.message, 'EMAIL_TIMEOUT');
    assert.equal(err.provider, 'resend');
    assert.equal(String(err).includes('re_test_key'), false);
    return true;
  });
  assert.equal(abortObserved, true);
  assert.equal(fetchCalls, 1);
});

test('resend adapter preserves strict timeout validation (<100ms rejected before fetch)', async () => {
  let fetchCalls = 0;
  const sender = createEmailSender({
    EMAIL_PROVIDER: 'resend', RESEND_API_KEY: 're_test_key',
    EMAIL_FROM: 'Nūr <waitlist@example.com>', EMAIL_TIMEOUT_MS: '10',
  }, { fetchImpl: async () => { fetchCalls += 1; throw new Error('SHOULD_NOT_FETCH'); } });
  await assert.rejects(() => sender.send({ to: 'person@example.com', subject: 's', text: 't' }), /INVALID_CONFIG:EMAIL_TIMEOUT_MS/);
  assert.equal(fetchCalls, 0);
});

test('file adapter remains available for local tests', async () => {
  const dir = tmpDir();
  const sender = createEmailSender({ EMAIL_PROVIDER: 'file', EMAIL_OUTBOX_DIR: dir });
  const result = await sender.send({ to: 'person@example.com', subject: 'Subject', text: 'Body' });
  assert.equal(result.ok, true);
  const files = fs.readdirSync(dir);
  assert.equal(files.length, 1);
  const msg = JSON.parse(fs.readFileSync(path.join(dir, files[0]), 'utf8'));
  assert.equal(msg.to, 'person@example.com');
  assert.equal(msg.text, 'Body');
});
