/**
 * Database backup: every table as one JSON file in the PRIVATE store, backups/<date>.json.
 * Runs once a day (Vercel Cron, see vercel.json) or by hand with `npm run backup`.
 * The file holds password hashes and contact details, so it is never public. See BACKUPS.md.
 */
const fs = require('fs/promises');
const path = require('path');
const db = require('./db');
const storage = require('./storage');

const KEEP = 30;
const PREFIX = 'backups/';
// Parents before children, so a restore can insert in this order.
const TABLES = ['categories', 'items', 'gallery', 'videos', 'video_jobs', 'settings', 'admins', 'admin_activity', 'admin_notifications', 'schema_migrations'];
const WITH_ID = TABLES.filter((t) => t !== 'settings' && t !== 'schema_migrations');

/** All tables as they were at one single moment. */
const exportDatabase = db.transaction(async () => {
  await db.exec('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ');
  const tables = {};
  for (const table of TABLES) tables[table] = await db.prepare(`SELECT * FROM ${table} ORDER BY 1`).all();
  return { version: 1, created_at: new Date().toISOString(), tables };
});

const listBackups = async () =>
  (await storage.listPrivate(PREFIX)).filter((f) => f.key.endsWith('.json')).sort((a, b) => (a.key < b.key ? 1 : -1));

/** Writes a backup, checks it can be read back, then removes all but the newest KEEP. */
async function backupNow() {
  await db.ready();
  const data = await exportDatabase();
  const key = `${PREFIX}${data.created_at.replace(/[:.]/g, '-')}.json`;
  const json = JSON.stringify(data);
  await storage.withTempDir(async (dir) => {
    const file = path.join(dir, 'backup.json');
    const check = path.join(dir, 'check.json');
    await fs.writeFile(file, json);
    await storage.putPrivate(key, file);
    if (!(await storage.readPrivate(key, check)) || (await fs.readFile(check, 'utf8')) !== json) {
      throw new Error('the stored backup could not be read back');
    }
  });
  const old = (await listBackups()).slice(KEEP);
  for (const f of old) await storage.removePrivate(f.key);
  const rows = Object.fromEntries(Object.entries(data.tables).map(([t, r]) => [t, r.length]));
  console.log(`[backup] ${key} (${(json.length / 1024).toFixed(1)} KB), removed ${old.length} old`);
  return { key, bytes: json.length, rows, removed: old.length };
}

/**
 * Replaces the whole content of the current database with a backup, in one transaction: either
 * everything is restored or nothing changes. Every admin has to sign in again.
 */
async function restore(data) {
  if (data?.version !== 1 || !TABLES.every((t) => Array.isArray(data.tables?.[t]))) throw new Error('not a backup file of this website');
  await db.ready();
  await db.transaction(async () => {
    await db.exec(`TRUNCATE ${TABLES.filter((t) => t !== 'schema_migrations').join(', ')} RESTART IDENTITY`);
    for (const table of TABLES) {
      // The current database already has its own record of which updates ran.
      if (table === 'schema_migrations') continue;
      for (const row of data.tables[table]) {
        const cols = Object.keys(row);
        if (!cols.every((c) => /^[a-z_]+$/.test(c))) throw new Error(`unexpected column in ${table}`);
        await db.prepare(`INSERT INTO ${table} (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`).run(...cols.map((c) => row[c]));
      }
      if (WITH_ID.includes(table)) await db.syncIdSequence(table);
    }
    await db.prepare('UPDATE admins SET token_version = token_version + 1').run();
  })();
}

module.exports = { backupNow, exportDatabase, restore, listBackups, TABLES, KEEP };
