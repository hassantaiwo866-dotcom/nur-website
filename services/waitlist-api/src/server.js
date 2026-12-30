import http from 'node:http';
import net from 'node:net';
import { URL } from 'node:url';
import path from 'node:path';
import {
  openDb, migrate, nowIso, normalizeEmail, isValidEmail,
  subscribeContact,
  getTokenForConfirmation, performTokenAction,
  exportVerifiedContacts,
} from './db.js';
import { createRateLimiter } from './rate-limit.js';
import { createEmailSender, verificationEmail } from './email.js';
import { createToken, hashToken, timingSafeEqualStrings } from './crypto.js';

function positiveNumberEnv(name, fallback, { integer = false, min = 1, max = Number.MAX_SAFE_INTEGER } = {}) {
  const raw = process.env[name];
  const value = raw === undefined || raw === '' ? fallback : Number(raw);
  if (!Number.isFinite(value) || value < min || value > max || (integer && !Number.isInteger(value))) {
    throw new Error(`INVALID_CONFIG:${name}`);
  }
  return value;
}

function absoluteHttpUrlEnv(name, fallback) {
  const raw = String(process.env[name] || '').trim() || fallback;
  let parsed;
  try { parsed = new URL(raw); } catch { throw new Error(`INVALID_CONFIG:${name}`); }
  if ((parsed.protocol !== 'http:' && parsed.protocol !== 'https:') ||
      !parsed.hostname || parsed.username || parsed.password) {
    throw new Error(`INVALID_CONFIG:${name}`);
  }
  // Never include the raw value in errors (it may carry credentials).
  return raw.replace(/\/$/, '');
}

const env = process.env;
const HOST = env.HOST || '0.0.0.0';
// PORT=0 is allowed for ephemeral local/test binding.
const PORT = positiveNumberEnv('PORT', 8787, { integer: true, min: 0, max: 65535 });
const DB_PATH = path.resolve(env.DB_PATH || './data/waitlist.sqlite');
const APP_BASE_URL = absoluteHttpUrlEnv('APP_BASE_URL', 'http://127.0.0.1:4321');
const API_BASE_URL = absoluteHttpUrlEnv('WAITLIST_API_BASE_URL', `http://127.0.0.1:${PORT}`);
const APP_ORIGIN = new URL(APP_BASE_URL).origin;
const ADMIN_API_KEY = env.ADMIN_API_KEY || '';
const POLICY_VERSION = env.POLICY_VERSION || '2026-12-23';
// 0 is allowed (immediate expiry, useful for tests); negative or non-numeric is rejected.
const TOKEN_TTL_HOURS = positiveNumberEnv('TOKEN_TTL_HOURS', 48, { min: 0, max: 24 * 366 });
const UNSUBSCRIBE_TOKEN_TTL_HOURS = 24 * 365;
const DELETE_TOKEN_TTL_HOURS = 24 * 30;
const RATE_LIMIT_WINDOW_MS = positiveNumberEnv('RATE_LIMIT_WINDOW_MS', 15 * 60 * 1000, { min: 100, max: 24 * 60 * 60 * 1000 });
const RATE_LIMIT_MAX = positiveNumberEnv('RATE_LIMIT_MAX', 10, { integer: true, min: 1, max: 100000 });
const RATE_LIMIT_MAX_ENTRIES = positiveNumberEnv('RATE_LIMIT_MAX_ENTRIES', 10000, { integer: true, min: 1, max: 1000000 });
const EMAIL_TIMEOUT_MS = positiveNumberEnv('EMAIL_TIMEOUT_MS', 10000, { integer: true, min: 100, max: 120000 });
const TRUST_PROXY = env.TRUST_PROXY === 'true';
// Fail closed: registration is unavailable unless explicitly enabled by deployment config.
const WAITLIST_REGISTRATION_ENABLED = env.WAITLIST_REGISTRATION_ENABLED === 'true';
const MAX_BODY_BYTES = 8192;

const db = openDb(DB_PATH);
migrate(db);
// Process-local bounded limiter: NOT shared between instances, resets on restart.
const limiter = createRateLimiter({ windowMs: RATE_LIMIT_WINDOW_MS, max: RATE_LIMIT_MAX, maxEntries: RATE_LIMIT_MAX_ENTRIES });
const mailer = createEmailSender(env);

const BASE_SECURITY_HEADERS = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};

function json(res, status, body, extraHeaders = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    ...BASE_SECURITY_HEADERS,
    ...extraHeaders,
  });
  res.end(JSON.stringify(body));
}

function html(res, status, body, extraHeaders = {}) {
  res.writeHead(status, {
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'self'; frame-ancestors 'none'",
    ...BASE_SECURITY_HEADERS,
    ...extraHeaders,
  });
  res.end(body);
}

function corsHeaders(req) {
  const origin = req.headers.origin;
  const allowed = new Set([APP_ORIGIN]);
  (env.CORS_ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean).forEach(o => allowed.add(o));
  if (origin && allowed.has(origin)) {
    return {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Vary': 'Origin',
    };
  }
  return { 'Vary': 'Origin' };
}

class HttpError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function readJson(req, limitBytes = MAX_BODY_BYTES) {
  const chunks = [];
  let total = 0;
  let tooLarge = false;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > limitBytes) {
      tooLarge = true; // drain remaining body so 413 response can be delivered
      continue;
    }
    chunks.push(chunk);
  }
  if (tooLarge) throw new HttpError(413, 'payload_too_large', 'Request body is too large.');
  const raw = Buffer.concat(chunks).toString('utf8');
  if (!raw.trim()) throw new HttpError(400, 'invalid_json', 'Invalid request.');
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('not_object');
    return parsed;
  } catch {
    throw new HttpError(400, 'invalid_json', 'Invalid request.');
  }
}

function getClientIp(req) {
  // TRUST_PROXY=false (default) ignores forwarded headers entirely, so spoofed
  // X-Forwarded-For values cannot create fresh rate-limit buckets.
  // TRUST_PROXY=true is ONLY safe behind a verified trusted proxy that overwrites
  // (or strictly appends to) X-Forwarded-For and blocks direct origin access.
  // Render proxy behavior is NOT verified here; keep false until owner verification.
  if (TRUST_PROXY) {
    const xf = req.headers['x-forwarded-for'];
    if (typeof xf === 'string') {
      const firstHop = xf.split(',')[0].trim();
      if (net.isIP(firstHop)) return firstHop;
    }
  }
  return req.socket.remoteAddress || 'unknown';
}

function makeTokenExpiry(hours = TOKEN_TTL_HOURS) {
  return new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
}

function escapeHtml(s) {
  return String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
}

function tokenPath(purpose, token) {
  return `/api/waitlist/${purpose}?token=${encodeURIComponent(token)}`;
}

function page(title, message, { links = [], form = null } = {}) {
  const linkHtml = links.map(l => `<p><a href="${escapeHtml(l.href)}">${escapeHtml(l.label)}</a></p>`).join('');
  const formHtml = form
    ? `<form method="post" action="${escapeHtml(form.action)}"><button type="submit">${escapeHtml(form.label)}</button></form>`
    : '';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${escapeHtml(title)}</title>
  <style>body{font-family:system-ui,-apple-system,Segoe UI,sans-serif;background:#03140F;color:#F1F7F3;margin:0;padding:40px 20px;line-height:1.7}.box{max-width:720px;margin:0 auto;border:1px solid #315344;border-radius:16px;padding:24px;background:#0D3023}a{color:#65D9A0}p{color:#B1C2B9}button{font:inherit;background:#65D9A0;color:#03140F;border:0;border-radius:10px;padding:.75rem 1.25rem;cursor:pointer}</style></head>
  <body><main class="box"><h1>${escapeHtml(title)}</h1><p>${escapeHtml(message)}</p>${formHtml}${linkHtml}</main></body></html>`;
}

const HOME_LINK = () => ({ href: `${APP_BASE_URL}/`, label: 'Go to Nūr website' });
const WAITLIST_LINK = (label = 'Back to waitlist') => ({ href: `${APP_BASE_URL}/waitlist/`, label });

async function handleSubscribe(req, res) {
  const cors = corsHeaders(req);
  if (req.method !== 'POST') return json(res, 405, { ok: false, error: 'method_not_allowed' }, cors);
  if (!WAITLIST_REGISTRATION_ENABLED) {
    return json(res, 503, { ok: false, error: 'registration_disabled', message: 'Waitlist registration is not currently available.' }, cors);
  }

  const rl = limiter.check(`subscribe:${getClientIp(req)}`);
  if (!rl.allowed) {
    return json(res, 429, { ok: false, error: 'rate_limited', message: 'Too many requests. Please try again later.' }, { ...cors, 'Retry-After': Math.ceil((rl.resetAt - Date.now()) / 1000) });
  }

  let body;
  try { body = await readJson(req); } catch (err) {
    if (err instanceof HttpError) return json(res, err.status, { ok: false, error: err.code, message: err.message }, cors);
    return json(res, 400, { ok: false, error: 'invalid_json', message: 'Invalid request.' }, cors);
  }

  const email = normalizeEmail(body.email);
  const consent = body.consent === true;
  // Client-supplied consentTimestamp and policyVersion are deliberately ignored.
  const consentTimestamp = nowIso();
  const policyVersion = POLICY_VERSION;
  const source = typeof body.source === 'string' && body.source.trim() ? body.source.trim().slice(0, 64) : 'website-waitlist';

  if (!isValidEmail(email)) return json(res, 400, { ok: false, error: 'invalid_email', message: 'Please enter a valid email address.' }, cors);
  if (!consent) return json(res, 400, { ok: false, error: 'consent_required', message: 'Explicit consent is required.' }, cors);

  const verifyToken = createToken();
  let tx;
  try {
    tx = subscribeContact(db, {
      email,
      policyVersion,
      source,
      tokenHash: hashToken(verifyToken),
      verifyExpiresAt: makeTokenExpiry(),
      now: consentTimestamp,
    });
  } catch {
    return json(res, 500, { ok: false, error: 'internal_error', message: 'Registration could not be completed right now. Please try again later.' }, cors);
  }

  if (tx.shouldSendVerification) {
    const verifyUrl = `${API_BASE_URL}${tokenPath('verify', verifyToken)}`;
    try {
      await mailer.send(verificationEmail({ to: email, verifyUrl, unsubscribeInfoUrl: `${APP_BASE_URL}/waitlist/` }));
    } catch (err) {
      console.error('waitlist_email_error', { provider: mailer.provider, code: err.code || err.message });
      // DB state remains consistent: pending contact + single active verify token; user can retry.
      return json(res, 503, { ok: false, error: 'delivery_unavailable', message: 'We could not send a confirmation email right now. Please try again later.' }, cors);
    }
  }

  // Generic response prevents enumeration (verified/unsubscribed/pending/new all identical).
  return json(res, 202, {
    ok: true,
    status: 'pending_verification',
    message: 'If this email can receive messages, a confirmation email has been sent.',
  }, cors);
}

const TOKEN_ACTIONS = {
  verify: {
    purpose: 'verify',
    title: 'Confirm your email',
    prompt: 'Confirm your email address to join the Nūr early-access waitlist. This requires an explicit action; opening the link alone does not change anything.',
    button: 'Confirm my email',
    invalid: 'Invalid confirmation link',
    invalidMessage: 'This confirmation link is invalid or has expired.',
    expired: 'Expired link',
    expiredMessage: 'This confirmation link has expired. Please submit the waitlist form again.',
    used: 'Already used',
    usedMessage: 'This confirmation link has already been used.',
    confirm: (tokens) => ({
      title: 'Email confirmed',
      message: 'Thank you. Your email address is confirmed for Nūr early-access updates.',
      links: [
        HOME_LINK(),
        { href: tokenPath('unsubscribe', tokens.unsubscribe), label: 'Unsubscribe from early-access updates' },
        { href: tokenPath('delete', tokens.delete), label: 'Delete my waitlist data' },
      ],
    }),
  },
  unsubscribe: {
    purpose: 'unsubscribe',
    title: 'Unsubscribe from Nūr updates',
    prompt: 'Confirm that you want to unsubscribe from Nūr early-access updates. Nothing changes until you press the button.',
    button: 'Yes, unsubscribe me',
    invalid: 'Invalid unsubscribe link',
    invalidMessage: 'This unsubscribe link is invalid or has expired.',
    expired: 'Expired link',
    expiredMessage: 'This unsubscribe link has expired.',
    used: 'Already unsubscribed',
    usedMessage: 'This link has already been used. If the action succeeded, this address is unsubscribed.',
    confirm: () => ({
      title: 'Unsubscribed',
      message: 'You have been unsubscribed from Nūr early-access updates. No further launch/early-access emails should be sent to this address by this system.',
      links: [HOME_LINK()],
    }),
  },
  delete: {
    purpose: 'delete',
    title: 'Delete your waitlist data',
    prompt: 'Confirm that you want to delete your waitlist email record and related tokens. Nothing is deleted until you press the button.',
    button: 'Yes, delete my waitlist data',
    invalid: 'Invalid deletion link',
    invalidMessage: 'This deletion link is invalid or has expired.',
    expired: 'Expired link',
    expiredMessage: 'This deletion link has expired.',
    used: 'Link already used',
    usedMessage: 'This deletion link has already been used. If the action succeeded, the record was deleted.',
    confirm: () => ({
      title: 'Data deleted',
      message: 'Your waitlist email record and related tokens have been deleted from this waitlist system.',
      links: [HOME_LINK()],
    }),
  },
};

function safeTokenPage(title, message, links = [], form = null) {
  return page(title, message, { links, form });
}

function handleTokenGet(req, res, url, actionName) {
  const cfg = TOKEN_ACTIONS[actionName];
  const token = url.searchParams.get('token') || '';
  if (!token || token.length < 16) return html(res, 400, safeTokenPage(cfg.invalid, cfg.invalidMessage, [WAITLIST_LINK()]));
  const state = getTokenForConfirmation(db, { tokenHash: hashToken(token), purpose: cfg.purpose });
  if (state.state === 'invalid') return html(res, 400, safeTokenPage(cfg.invalid, cfg.invalidMessage, [WAITLIST_LINK()]));
  if (state.state === 'expired') return html(res, 400, safeTokenPage(cfg.expired, cfg.expiredMessage, [WAITLIST_LINK()]));
  if (state.state === 'used') return html(res, 200, safeTokenPage(cfg.used, cfg.usedMessage, [WAITLIST_LINK()], null));
  if (state.state === 'unsubscribed') {
    return html(res, 200, safeTokenPage('Already unsubscribed', 'This address is unsubscribed. To rejoin, submit the waitlist form again to give fresh explicit consent and verify your email.', [WAITLIST_LINK()], null));
  }
  // No state change on GET: show explicit-action confirmation form.
  return html(res, 200, safeTokenPage(cfg.title, cfg.prompt, [], {
    action: tokenPath(actionName, token),
    label: cfg.button,
  }));
}

function handleTokenPost(req, res, url, actionName) {
  const cfg = TOKEN_ACTIONS[actionName];
  const token = url.searchParams.get('token') || '';
  if (!token || token.length < 16) return html(res, 400, safeTokenPage(cfg.invalid, cfg.invalidMessage, [WAITLIST_LINK()]));
  let result;
  try {
    result = performTokenAction(db, {
      tokenHash: hashToken(token),
      purpose: cfg.purpose,
      action: actionName,
      unsubscribeExpiresAt: makeTokenExpiry(UNSUBSCRIBE_TOKEN_TTL_HOURS),
      deleteExpiresAt: makeTokenExpiry(DELETE_TOKEN_TTL_HOURS),
    });
  } catch {
    return html(res, 500, safeTokenPage('Unable to complete request', 'We could not complete this request right now. Please try again later.', [HOME_LINK()]));
  }
  if (result.state === 'invalid') return html(res, 400, safeTokenPage(cfg.invalid, cfg.invalidMessage, [WAITLIST_LINK()]));
  if (result.state === 'expired') return html(res, 400, safeTokenPage(cfg.expired, cfg.expiredMessage, [WAITLIST_LINK()]));
  if (result.state === 'used') return html(res, 200, safeTokenPage(cfg.used, cfg.usedMessage, [WAITLIST_LINK()]));
  if (result.state === 'unsubscribed') {
    return html(res, 200, safeTokenPage('Unsubscribed', 'This email address is unsubscribed. To rejoin later, submit the waitlist form again to give fresh explicit consent and verify your email.', [HOME_LINK()]));
  }
  if (result.state === 'confirmed') {
    const content = cfg.confirm(result.tokens);
    return html(res, 200, safeTokenPage(content.title, content.message, content.links));
  }
  const content = cfg.confirm();
  return html(res, 200, safeTokenPage(content.title, content.message, content.links));
}

async function handleStatus(req, res) {
  const cors = corsHeaders(req);
  return json(res, 200, {
    ok: true,
    service: 'nur-waitlist-api',
    operational: true,
    registrationEnabled: WAITLIST_REGISTRATION_ENABLED,
    mode: 'local-or-configured',
    emailProvider: mailer.provider,
    policyVersion: POLICY_VERSION,
    dbConfigured: Boolean(DB_PATH),
  }, cors);
}

async function handleAdminExport(req, res) {
  // No CORS headers: admin export is server-to-server only, never readable by browser JS.
  if (req.method !== 'GET') return json(res, 405, { ok: false, error: 'method_not_allowed' });
  const auth = req.headers.authorization || '';
  const key = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (!ADMIN_API_KEY || !key || !timingSafeEqualStrings(key, ADMIN_API_KEY)) {
    return json(res, 401, { ok: false, error: 'unauthorized' });
  }
  const rows = exportVerifiedContacts(db);
  return json(res, 200, { ok: true, count: rows.length, contacts: rows });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', API_BASE_URL);
  const { pathname } = url;
  const cors = corsHeaders(req);

  if (req.method === 'OPTIONS') return json(res, 204, {}, cors);

  try {
    if (pathname === '/api/waitlist/subscribe') return await handleSubscribe(req, res);
    if (pathname === '/api/waitlist/verify') {
      if (req.method === 'GET') return handleTokenGet(req, res, url, 'verify');
      if (req.method === 'POST') return handleTokenPost(req, res, url, 'verify');
      return html(res, 405, safeTokenPage('Method not allowed', 'This link must be opened and then confirmed with the button.', [HOME_LINK()]));
    }
    if (pathname === '/api/waitlist/unsubscribe') {
      if (req.method === 'GET') return handleTokenGet(req, res, url, 'unsubscribe');
      if (req.method === 'POST') return handleTokenPost(req, res, url, 'unsubscribe');
      return html(res, 405, safeTokenPage('Method not allowed', 'This link must be opened and then confirmed with the button.', [HOME_LINK()]));
    }
    if (pathname === '/api/waitlist/delete') {
      if (req.method === 'GET') return handleTokenGet(req, res, url, 'delete');
      if (req.method === 'POST') return handleTokenPost(req, res, url, 'delete');
      return html(res, 405, safeTokenPage('Method not allowed', 'This link must be opened and then confirmed with the button.', [HOME_LINK()]));
    }
    if (pathname === '/api/waitlist/status') return await handleStatus(req, res);
    if (pathname === '/api/admin/exports/verified') return await handleAdminExport(req, res);
    if (pathname === '/health' || pathname === '/api/health') {
      try {
        db.prepare('SELECT 1 as ok').get();
        return json(res, 200, { ok: true, service: 'nur-waitlist-api', db: 'ok' }, cors);
      } catch {
        return json(res, 503, { ok: false, service: 'nur-waitlist-api', db: 'error' }, cors);
      }
    }
    return json(res, 404, { ok: false, error: 'not_found' }, cors);
  } catch (err) {
    console.error('waitlist_api_error', err && err.code ? err.code : 'internal');
    return json(res, 500, { ok: false, error: 'internal_error', message: 'An internal error occurred.' }, cors);
  }
});

function filePathFromImportMeta(url) {
  const u = new URL(url);
  if (process.platform === 'win32') return decodeURIComponent(u.pathname).replace(/^\/([A-Za-z]:)/, '$1');
  return decodeURIComponent(u.pathname);
}

const isMain = process.argv[1] && (path.resolve(process.argv[1]) === path.resolve(filePathFromImportMeta(import.meta.url)));
if (isMain) {
  server.listen(PORT, HOST, () => {
    console.log(JSON.stringify({ ok: true, service: 'nur-waitlist-api', host: HOST, port: PORT, db: DB_PATH, emailProvider: mailer.provider }));
  });
}

export { server, db, limiter, mailer, env };
