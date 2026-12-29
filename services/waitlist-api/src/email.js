import fs from 'node:fs';
import path from 'node:path';

function ensureDir(dir) { fs.mkdirSync(dir, { recursive: true }); }

function requiredEnv(env, name) {
  const value = String(env[name] || '').trim();
  if (!value) throw new Error(`MISSING_CONFIG:${name}`);
  return value;
}

function redact(value) {
  if (!value) return '';
  const s = String(value);
  if (s.length <= 8) return '[redacted]';
  return `${s.slice(0, 2)}...[redacted]...${s.slice(-2)}`;
}

async function sendViaResend(message, env, fetchImpl = fetch) {
  const apiKey = requiredEnv(env, 'RESEND_API_KEY');
  const from = requiredEnv(env, 'EMAIL_FROM');
  const timeoutMs = Number(env.EMAIL_TIMEOUT_MS || 10000);
  if (!Number.isFinite(timeoutMs) || timeoutMs < 100 || timeoutMs > 120000) {
    throw new Error('INVALID_CONFIG:EMAIL_TIMEOUT_MS');
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error('EMAIL_TIMEOUT')), timeoutMs);

  try {
    const res = await fetchImpl('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [message.to],
        subject: message.subject,
        text: message.text,
      }),
      signal: controller.signal,
    });

    let data = null;
    try { data = await res.json(); } catch { data = null; }

    if (!res.ok) {
      const err = new Error('EMAIL_PROVIDER_ERROR');
      err.status = res.status;
      err.provider = 'resend';
      err.providerCode = data && (data.name || data.code || data.statusCode) ? String(data.name || data.code || data.statusCode) : 'http_error';
      // Never include secrets, full response bodies, or recipient content in thrown/logged errors.
      throw err;
    }

    return { ok: true, provider: 'resend', id: data && data.id ? String(data.id) : undefined };
  } catch (err) {
    if (err && err.name === 'AbortError') {
      const timeoutErr = new Error('EMAIL_TIMEOUT');
      timeoutErr.provider = 'resend';
      throw timeoutErr;
    }
    if (err && err.message === 'EMAIL_PROVIDER_ERROR') throw err;
    const wrapped = new Error('EMAIL_NETWORK_ERROR');
    wrapped.provider = 'resend';
    wrapped.causeCode = err && err.code ? String(err.code) : undefined;
    throw wrapped;
  } finally {
    clearTimeout(timer);
  }
}

export function createEmailSender(env, options = {}) {
  const provider = (env.EMAIL_PROVIDER || 'file').toLowerCase();
  const fetchImpl = options.fetchImpl || fetch;

  if (provider === 'console') {
    return {
      provider,
      async send(message) {
        // Console adapter is for local testing only. Logs metadata only (no address, token, or secret).
        console.log(JSON.stringify({ type: 'email', provider, subject: message.subject }));
        return { ok: true, provider };
      }
    };
  }

  if (provider === 'file') {
    const outDir = path.resolve(env.EMAIL_OUTBOX_DIR || './data/outbox');
    ensureDir(outDir);
    return {
      provider,
      async send(message) {
        ensureDir(outDir);
        const safeTo = String(message.to || 'unknown').replace(/[^a-z0-9@._-]/gi, '_');
        const safeSubject = String(message.subject || 'message').replace(/[^a-z0-9-_ ]/gi, '').slice(0, 40).trim().replace(/\s+/g, '-');
        const name = `${Date.now()}-${safeTo}-${safeSubject || 'email'}.json`;
        const file = path.join(outDir, name);
        fs.writeFileSync(file, JSON.stringify({ provider, ...message }, null, 2));
        return { ok: true, provider, file };
      }
    };
  }

  if (provider === 'resend') {
    // Validate required config early so misconfiguration is visible before public activation.
    requiredEnv(env, 'RESEND_API_KEY');
    requiredEnv(env, 'EMAIL_FROM');
    return {
      provider,
      async send(message) {
        return sendViaResend(message, env, fetchImpl);
      }
    };
  }

  if (provider === 'smtp') {
    // SMTP adapter is intentionally not implemented (no new deps / no unapproved credentials flow here).
    return {
      provider,
      async send() {
        throw new Error('SMTP_PROVIDER_NOT_IMPLEMENTED: use EMAIL_PROVIDER=resend (approved API) or file/console for local tests.');
      }
    };
  }

  throw new Error(`UNSUPPORTED_EMAIL_PROVIDER:${provider}`);
}

export function verificationEmail({ to, verifyUrl, unsubscribeInfoUrl }) {
  return {
    to,
    subject: 'Confirm your Nūr early-access waitlist email',
    text: `Please confirm your email address to join the Nūr early-access waitlist.\n\nConfirm: ${verifyUrl}\n\nIf you did not request this, you can ignore this message.\nPrivacy and waitlist information: ${unsubscribeInfoUrl}\n`,
  };
}

export const _internal = { sendViaResend, requiredEnv, redact };
