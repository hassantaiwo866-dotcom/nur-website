// Manual operator cleanup only. No automatic scheduler; provisional policy awaiting
// owner/privacy approval. Prints aggregate counts only (never emails or tokens).
import path from 'node:path';
import { openDb, migrate, cleanupExpiredData } from './db.js';

const dbPath = path.resolve(process.env.DB_PATH || './data/waitlist.sqlite');
const db = openDb(dbPath);
try {
  migrate(db);
  const result = cleanupExpiredData(db);
  console.log(JSON.stringify({ ok: true, dbPath, ...result }));
} finally {
  db.close();
}
