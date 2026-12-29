import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { createToken, hashToken } from './crypto.js';

export function openDb(dbPath) {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  return db;
}

export function migrate(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS contacts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email_normalized TEXT NOT NULL UNIQUE,
      consent INTEGER NOT NULL CHECK (consent IN (0,1)),
      consent_timestamp TEXT NOT NULL,
      policy_version TEXT NOT NULL,
      source TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('pending_verification','verified','unsubscribed')),
      verified_at TEXT,
      unsubscribed_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS tokens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      contact_id INTEGER NOT NULL REFERENCES contacts(id) ON DELETE CASCADE,
      purpose TEXT NOT NULL CHECK (purpose IN ('verify','unsubscribe','delete')),
      token_hash TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      used_at TEXT,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_tokens_hash ON tokens(token_hash);
    CREATE INDEX IF NOT EXISTS idx_tokens_contact_purpose ON tokens(contact_id, purpose);
    CREATE INDEX IF NOT EXISTS idx_contacts_status ON contacts(status);
  `);
}

export function nowIso() { return new Date().toISOString(); }

export function normalizeEmail(email) {
  if (typeof email !== 'string') return '';
  return email.trim().toLowerCase();
}

export function isValidEmail(email) {
  // intentionally conservative/simple
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;
}

function withTransaction(db, fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    try { db.exec('ROLLBACK'); } catch {}
    throw err;
  }
}

/**
 * Server-authoritative consent and subscription transition.
 * - Server generates consent_timestamp and enforces configured policy_version.
 * - Verified contacts are unchanged (no repeated verification email).
 * - Unsubscribed contacts may rejoin ONLY via fresh explicit consent + verification;
 *   all old active tokens are invalidated and status resets to pending_verification.
 * - Pending contacts get a single active verification token (old ones invalidated).
 */
export function subscribeContact(db, { email, policyVersion, source, tokenHash, verifyExpiresAt, now = nowIso() }) {
  return withTransaction(db, () => {
    const emailNormalized = normalizeEmail(email);
    const existing = db.prepare('SELECT * FROM contacts WHERE email_normalized = ?').get(emailNormalized);

    if (existing && existing.status === 'verified') {
      return { contact: existing, created: false, shouldSendVerification: false };
    }

    let contactId;
    let created = false;

    if (!existing) {
      const info = db.prepare(`
        INSERT INTO contacts (email_normalized, consent, consent_timestamp, policy_version, source, status, verified_at, unsubscribed_at, created_at, updated_at)
        VALUES (?, 1, ?, ?, ?, 'pending_verification', NULL, NULL, ?, ?)
      `).run(emailNormalized, now, policyVersion, source, now, now);
      contactId = Number(info.lastInsertRowid);
      created = true;
    } else {
      contactId = existing.id;
      invalidateActiveTokensInTx(db, { contactId });
      db.prepare(`
        UPDATE contacts
        SET consent = 1,
            consent_timestamp = ?,
            policy_version = ?,
            source = ?,
            status = 'pending_verification',
            verified_at = NULL,
            unsubscribed_at = NULL,
            updated_at = ?
        WHERE id = ?
      `).run(now, policyVersion, source, now, contactId);
    }

    db.prepare(`INSERT INTO tokens (contact_id, purpose, token_hash, expires_at, used_at, created_at) VALUES (?, 'verify', ?, ?, NULL, ?)`)
      .run(contactId, tokenHash, verifyExpiresAt, now);

    return {
      contact: db.prepare('SELECT * FROM contacts WHERE id = ?').get(contactId),
      created,
      shouldSendVerification: true,
    };
  });
}

function invalidateActiveTokensInTx(db, { contactId, purpose } = {}) {
  const now = nowIso();
  if (purpose) {
    db.prepare(`UPDATE tokens SET used_at = ? WHERE contact_id = ? AND purpose = ? AND used_at IS NULL`).run(now, contactId, purpose);
  } else {
    db.prepare(`UPDATE tokens SET used_at = ? WHERE contact_id = ? AND used_at IS NULL`).run(now, contactId);
  }
}

export function invalidateActiveTokens(db, { contactId, purpose }) {
  return withTransaction(db, () => invalidateActiveTokensInTx(db, { contactId, purpose }));
}

export function insertToken(db, { contactId, purpose, tokenHash, expiresAt }) {
  const now = nowIso();
  db.prepare(`INSERT INTO tokens (contact_id, purpose, token_hash, expires_at, used_at, created_at) VALUES (?, ?, ?, ?, NULL, ?)`)
    .run(contactId, purpose, tokenHash, expiresAt, now);
}

export function getToken(db, { tokenHash, purpose }) {
  return db.prepare(`SELECT t.*, c.email_normalized, c.status as contact_status FROM tokens t JOIN contacts c ON c.id=t.contact_id WHERE t.token_hash=? AND t.purpose=?`).get(tokenHash, purpose);
}

export function consumeToken(db, { tokenId }) {
  const now = nowIso();
  const info = db.prepare(`UPDATE tokens SET used_at=? WHERE id=? AND used_at IS NULL`).run(now, tokenId);
  return info.changes === 1;
}

export function markContactVerified(db, { contactId }) {
  const now = nowIso();
  db.prepare(`UPDATE contacts SET status='verified', verified_at=COALESCE(verified_at, ?), updated_at=? WHERE id=? AND status!='unsubscribed'`).run(now, now, contactId);
}

export function markContactUnsubscribed(db, { contactId }) {
  const now = nowIso();
  db.prepare(`UPDATE contacts SET status='unsubscribed', unsubscribed_at=COALESCE(unsubscribed_at, ?), updated_at=? WHERE id=?`).run(now, now, contactId);
}

export function getContactById(db, id) {
  return db.prepare('SELECT * FROM contacts WHERE id=?').get(id);
}

export function exportVerifiedContacts(db) {
  // Minimum fields required for a verified, consented export.
  return db.prepare(`SELECT email_normalized as email, consent_timestamp, policy_version, verified_at FROM contacts WHERE status='verified' AND consent=1 ORDER BY verified_at DESC`).all();
}

export function getTokenForConfirmation(db, { tokenHash, purpose }) {
  const row = getToken(db, { tokenHash, purpose });
  if (!row) return { state: 'invalid' };
  if (row.used_at) return { state: 'used' };
  if (new Date(row.expires_at).getTime() <= Date.now()) return { state: 'expired' };
  // Unsubscribed contacts cannot use old verification tokens; delete tokens remain usable.
  if (purpose === 'verify' && row.contact_status === 'unsubscribed') return { state: 'unsubscribed', row };
  return { state: 'valid', row };
}

/**
 * Atomically consume a token and perform the requested state change.
 * Returns { state, tokens?, contactId? }. All DB changes happen in one transaction.
 */
export function performTokenAction(db, { tokenHash, purpose, action, unsubscribeExpiresAt, deleteExpiresAt }) {
  return withTransaction(db, () => {
    const row = db.prepare(`
      SELECT t.*, c.email_normalized, c.status as contact_status
      FROM tokens t JOIN contacts c ON c.id = t.contact_id
      WHERE t.token_hash = ? AND t.purpose = ?
    `).get(tokenHash, purpose);

    if (!row) return { state: 'invalid' };
    if (row.used_at) return { state: 'used' };
    if (new Date(row.expires_at).getTime() <= Date.now()) return { state: 'expired' };

    const now = nowIso();
    const consumed = consumeToken(db, { tokenId: row.id });
    if (!consumed) return { state: 'used' };

    if (row.contact_status === 'unsubscribed' && action === 'verify') {
      invalidateActiveTokensInTx(db, { contactId: row.contact_id });
      return { state: 'unsubscribed' };
    }

    if (action === 'verify') {
      db.prepare(`UPDATE contacts SET status='verified', verified_at=COALESCE(verified_at, ?), updated_at=? WHERE id=? AND status!='unsubscribed'`)
        .run(now, now, row.contact_id);
      invalidateActiveTokensInTx(db, { contactId: row.contact_id });
      const unsubToken = createTokenHashPlaceholder(db, row.contact_id, 'unsubscribe', unsubscribeExpiresAt, now);
      const deleteToken = createTokenHashPlaceholder(db, row.contact_id, 'delete', deleteExpiresAt, now);
      return { state: 'confirmed', tokens: { unsubscribe: unsubToken, delete: deleteToken } };
    }

    if (action === 'unsubscribe') {
      db.prepare(`UPDATE contacts SET status='unsubscribed', unsubscribed_at=COALESCE(unsubscribed_at, ?), updated_at=? WHERE id=?`)
        .run(now, now, row.contact_id);
      // Invalidate verification and other unsubscribe tokens, but keep the active
      // delete token usable so the contact can still erase their data afterwards.
      invalidateActiveTokensInTx(db, { contactId: row.contact_id, purpose: 'verify' });
      invalidateActiveTokensInTx(db, { contactId: row.contact_id, purpose: 'unsubscribe' });
      return { state: 'unsubscribed_ok' };
    }

    if (action === 'delete') {
      db.prepare('DELETE FROM contacts WHERE id = ?').run(row.contact_id);
      return { state: 'deleted' };
    }

    throw new Error('UNKNOWN_TOKEN_ACTION');
  });
}

// Returns the raw token; only its SHA-256 hash is stored in the DB.
function createTokenHashPlaceholder(db, contactId, purpose, expiresAt, now) {
  const raw = createToken();
  db.prepare(`INSERT INTO tokens (contact_id, purpose, token_hash, expires_at, used_at, created_at) VALUES (?, ?, ?, ?, NULL, ?)`)
    .run(contactId, purpose, hashToken(raw), expiresAt, now);
  return raw;
}

/**
 * Provisional retention cleanup — NOT legally approved, NOT scheduled automatically.
 * Callable manually by an operator (see src/cleanup.js); awaiting owner/privacy approval
 * for the actual pending-contact retention period and for any unsubscribed-record purge.
 *
 * - Removes pending_verification contacts not updated within `pendingTtlDays`
 *   (provisional default 30 days); their tokens cascade-delete.
 * - Removes expired and consumed tokens for all contacts.
 * - Preserves verified contacts, unsubscribed records, and active valid tokens.
 * - Idempotent, transactional, and returns aggregate counts only (no emails/tokens logged).
 */
export const PROVISIONAL_PENDING_RETENTION_DAYS = 30;

export function cleanupExpiredData(db, { now = nowIso(), pendingTtlDays = PROVISIONAL_PENDING_RETENTION_DAYS } = {}) {
  const days = Number(pendingTtlDays);
  if (!Number.isFinite(days) || days < 1 || days > 3650) {
    throw new Error('INVALID_RETENTION_CONFIG:pendingTtlDays');
  }
  const nowMs = Date.parse(now);
  if (!Number.isFinite(nowMs)) throw new Error('INVALID_RETENTION_CONFIG:now');
  const nowNormalized = new Date(nowMs).toISOString();
  const cutoff = new Date(nowMs - days * 24 * 60 * 60 * 1000).toISOString();

  return withTransaction(db, () => {
    const tokensBefore = Number(db.prepare('SELECT COUNT(*) as n FROM tokens').get().n);
    const pending = db.prepare(`DELETE FROM contacts WHERE status = 'pending_verification' AND updated_at < ?`).run(cutoff);
    db.prepare(`DELETE FROM tokens WHERE used_at IS NOT NULL OR expires_at <= ?`).run(nowNormalized);
    const tokensAfter = Number(db.prepare('SELECT COUNT(*) as n FROM tokens').get().n);
    return {
      deletedPendingContacts: Number(pending.changes),
      deletedTokens: tokensBefore - tokensAfter, // includes ON DELETE CASCADE
      cutoff,
      provisional: true,
    };
  });
}
