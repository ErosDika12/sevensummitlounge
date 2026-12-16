/**
 * Postgres behind the small statement API the rest of the code uses:
 *
 *   await db.prepare('SELECT * FROM items WHERE id = ?').get(id)     first row or undefined
 *   await db.prepare(sql).all(...params)                             every row
 *   await db.prepare(sql).run(...params)                             { changes, lastInsertRowid }
 *   await db.transaction(async () => { ... })()                      BEGIN / COMMIT / ROLLBACK
 *
 * Statements run inside the surrounding transaction automatically (AsyncLocalStorage), so a
 * function that only knows `db` takes part in its caller's transaction.
 */
const { AsyncLocalStorage } = require('async_hooks');
const { Pool, types } = require('pg');
const { attachDatabasePool } = require('@vercel/functions');
const { databaseUrl, isVercel } = require('./env');

// BIGINT and COUNT(*) arrive as strings by default. Ours are millisecond times and small counts,
// far below Number.MAX_SAFE_INTEGER.
types.setTypeParser(types.builtins.INT8, Number);

const TABLES_WITH_ID = /^\s*INSERT\s+INTO\s+(categories|items|gallery|videos|admins|admin_activity|admin_notifications|video_jobs)\b/i;

const pool = new Pool({ connectionString: databaseUrl(), max: 5, idleTimeoutMillis: 5000, connectionTimeoutMillis: 10000 });
pool.on('error', (err) => console.error('[db] idle connection error:', err.message));
if (isVercel) attachDatabasePool(pool);

const currentTx = new AsyncLocalStorage();

/** `?` placeholders become $1, $2, ...; a `?` inside a quoted string is left alone. */
function toPostgres(sql) {
  let n = 0;
  return sql.replace(/'(?:[^']|'')*'|\?/g, (m) => (m === '?' ? `$${(n += 1)}` : m));
}

const query = (text, params) => (currentTx.getStore() || pool).query(text, params);

function prepare(sql) {
  const text = toPostgres(sql);
  const insertText = TABLES_WITH_ID.test(text) && !/\bRETURNING\b/i.test(text) ? `${text} RETURNING id` : text;
  const clean = (params) => params.map((p) => (p === undefined ? null : p));
  return {
    get: async (...params) => (await query(text, clean(params))).rows[0],
    all: async (...params) => (await query(text, clean(params))).rows,
    run: async (...params) => {
      const r = await query(insertText, clean(params));
      return { changes: r.rowCount, lastInsertRowid: r.rows?.[0]?.id };
    }
  };
}

function transaction(fn) {
  return async (...args) => {
    if (currentTx.getStore()) return fn(...args); // already inside one
    const client = await pool.connect();
    let broken;
    try {
      await client.query('BEGIN');
      const result = await currentTx.run(client, () => fn(...args));
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK').catch((e) => { broken = e; });
      throw err;
    } finally {
      client.release(broken);
    }
  };
}

/** Waits for, and holds until the transaction ends, a named lock shared by every app instance. */
const lock = (name) => query('SELECT pg_advisory_xact_lock(hashtext($1))', [name]);

/** Several statements at once, no parameters (schema changes). */
const exec = (sql) => query(sql);

/** After rows were inserted with their own ids: the next automatic id continues after the highest. */
async function syncIdSequence(table) {
  await query(`SELECT setval(pg_get_serial_sequence('${table}', 'id'), (SELECT COALESCE(MAX(id), 0) + 1 FROM ${table}), false)`);
}

module.exports = { prepare, transaction, lock, exec, syncIdSequence, close: () => pool.end() };
