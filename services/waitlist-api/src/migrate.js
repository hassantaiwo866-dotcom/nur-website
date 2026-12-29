import path from 'node:path';
import { openDb, migrate } from './db.js';

const dbPath = path.resolve(process.env.DB_PATH || './data/waitlist.sqlite');
const db = openDb(dbPath);
migrate(db);
console.log(JSON.stringify({ ok: true, migrated: true, dbPath }));
