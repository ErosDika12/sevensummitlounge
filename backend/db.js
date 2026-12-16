const database = require('./database');
const { hashPassword, verifyPassword } = require('./password');
const { isProduction } = require('./env');
const { runMigrations } = require('./migrations');

// Local-dev-only convenience password. Never used when isProduction is true:
// ensureBootstrapAdmin() throws instead of falling back to it in production.
const LOCAL_DEV_PASSWORD = 'local-dev-admin-change-me';
const MAIN_ADMIN_EMAIL = 'admin@sevensummits.local';

/**
 * Create or fix up the main_admin account from ADMIN_PASSWORD.
 *
 * Production REQUIRES ADMIN_PASSWORD to be set and non-trivial; if it's missing or weak, this
 * throws and the API answers nothing. There is no derived or hardcoded production fallback.
 *
 * Once an operator has changed the password via the admin UI (admin_password_source = 'user'),
 * ADMIN_PASSWORD only matters for bootstrapping a brand-new deployment: it never overwrites
 * that password.
 */
async function ensureBootstrapAdmin() {
  const source = (await database.prepare("SELECT value FROM settings WHERE key = 'admin_password_source'").get())?.value;
  const mainAdmin = await database.prepare("SELECT * FROM admins WHERE role = 'main_admin' ORDER BY id ASC LIMIT 1").get();
  if (mainAdmin && source === 'user') return; // operator already rotated it: never touch it here.

  const envPassword = process.env.ADMIN_PASSWORD;
  if (isProduction && (!envPassword || envPassword === LOCAL_DEV_PASSWORD || envPassword.length < 12)) {
    throw new Error(
      'FATAL: ADMIN_PASSWORD is missing or too weak in production. Set a strong, unique ADMIN_PASSWORD ' +
      '(12+ characters) in the Vercel environment variables. Refusing to start with an insecure or absent admin credential.'
    );
  }
  const password = envPassword || LOCAL_DEV_PASSWORD;
  if (!envPassword) {
    console.warn('[security] ADMIN_PASSWORD not set: using a local-dev-only placeholder password. Never do this in production.');
  }

  if (mainAdmin && verifyPassword(password, mainAdmin.password_hash).valid) return;

  await database.transaction(async () => {
    await database.lock('bootstrap-admin');
    const now = Date.now();
    const current = await database.prepare("SELECT id FROM admins WHERE role = 'main_admin' ORDER BY id ASC LIMIT 1").get();
    if (!current) {
      await database.prepare(
        `INSERT INTO admins (email, name, password_hash, role, status, created_at, updated_at)
         VALUES (?, 'Main Admin', ?, 'main_admin', 'active', ?, ?)`
      ).run(MAIN_ADMIN_EMAIL, hashPassword(password), now, now);
    } else if (mainAdmin) {
      // The env password changed since the last start (an operator rotated it): bump token_version
      // too, so every token issued under the old password is dead immediately.
      await database.prepare('UPDATE admins SET password_hash = ?, token_version = token_version + 1, updated_at = ? WHERE id = ?')
        .run(hashPassword(password), now, current.id);
    }
    await database.prepare(
      "INSERT INTO settings (key, value) VALUES ('admin_password_source', 'env') ON CONFLICT (key) DO UPDATE SET value = 'env'"
    ).run();
  })();
}

let starting = null;

/**
 * Schema, one-time data changes and the main admin. Runs once per server instance; app.js waits
 * for it before the first request. A failed start is tried again on the next request.
 */
function ready() {
  if (!starting) {
    starting = runMigrations(database).then(ensureBootstrapAdmin);
    starting.catch(() => { starting = null; });
  }
  return starting;
}

module.exports = { ...database, ready, isProduction, MAIN_ADMIN_EMAIL };
