#!/usr/bin/env node
/**
 * Operator-only Main Admin recovery. There is NO web endpoint for this on purpose:
 * it only runs from a trusted computer that has the database address (SITE_DATABASE_URL).
 *
 *   npm run admin:recover                          new password, keep the email
 *   npm run admin:recover -- --email new@x.com     new password and a new login email
 *
 * What it does, in one transaction on the database in SITE_DATABASE_URL:
 *   - finds the existing main_admin (lowest id); never creates a second one
 *   - sets a new random password (24 characters, scrypt-hashed like every login)
 *   - optionally changes the email, keeps the main_admin role, sets status active
 *   - bumps token_version, so every existing session is signed out at once
 *   - marks the password as operator-set, so ADMIN_PASSWORD never overwrites it on restart
 *
 * The new password is printed ONCE to this terminal. It is never stored in plain text,
 * logged, written to a file, or sent anywhere.
 *
 * Confirmation: type the word RESET when asked. Non-interactive use needs
 * CONFIRM_MAIN_ADMIN_RESET=YES in the environment.
 */
const crypto = require('crypto');
const readline = require('readline');

function parseArgs(argv) {
  const args = { email: null };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--email') args.email = String(argv[++i] || '').trim();
    else if (argv[i].startsWith('--email=')) args.email = argv[i].slice(8).trim();
    else throw new Error(`Unknown option: ${argv[i]}`);
  }
  if (args.email !== null && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(args.email)) {
    throw new Error('That email address does not look valid.');
  }
  return args;
}

// 18 random bytes → 24 URL-safe characters (~144 bits).
function generatePassword() {
  return crypto.randomBytes(18).toString('base64url');
}

async function confirm(admin, newEmail) {
  const summary =
    `Main admin #${admin.id} <${admin.email}>` + (newEmail ? ` → new email <${newEmail}>` : '') +
    '\nThis sets a NEW password and signs out every session of this account.';
  if (process.env.CONFIRM_MAIN_ADMIN_RESET === 'YES') {
    console.log(summary);
    return true;
  }
  if (!process.stdin.isTTY) {
    console.error('Refusing: no terminal to confirm in. Set CONFIRM_MAIN_ADMIN_RESET=YES to run non-interactively.');
    return false;
  }
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const answer = await new Promise((resolve) => rl.question(`${summary}\nType RESET to continue: `, resolve));
  rl.close();
  return answer.trim() === 'RESET';
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const db = require('../db');
  const { hashPassword } = require('../password');

  await db.ready();
  const admin = await db.prepare("SELECT * FROM admins WHERE role = 'main_admin' ORDER BY id ASC LIMIT 1").get();
  if (!admin) {
    console.error('No main_admin account found. Nothing was changed.');
    process.exitCode = 1;
    return;
  }
  if (args.email) {
    const clash = await db.prepare('SELECT id FROM admins WHERE LOWER(email) = LOWER(?) AND id <> ?').get(args.email, admin.id);
    if (clash) {
      console.error(`Another admin (#${clash.id}) already uses that email. Nothing was changed.`);
      process.exitCode = 1;
      return;
    }
  }
  if (!(await confirm(admin, args.email))) {
    console.error('Cancelled. Nothing was changed.');
    process.exitCode = 1;
    return;
  }

  const password = generatePassword();
  const now = Date.now();
  await db.transaction(async () => {
    await db.prepare(
      `UPDATE admins
       SET password_hash = ?, email = COALESCE(?, email), role = 'main_admin', status = 'active',
           token_version = token_version + 1, updated_at = ?
       WHERE id = ?`
    ).run(hashPassword(password), args.email, now, admin.id);
    await db.prepare(
      "INSERT INTO settings (key, value) VALUES ('admin_password_source', 'user') ON CONFLICT(key) DO UPDATE SET value = 'user'"
    ).run();
  })();

  const after = await db.prepare('SELECT id, email, role, status FROM admins WHERE id = ?').get(admin.id);
  console.log('\nMain admin recovered. All previous sessions are signed out.');
  console.log(`Login email: ${after.email}`);
  // The only place the password ever appears. Copy it now; it cannot be shown again.
  process.stdout.write(`New password (shown once): ${password}\n`);
  console.log('Change it after login: Admin → Settings → Change password.');
}

main().catch((err) => {
  console.error(`Recovery failed, nothing was changed: ${err.message}`);
  process.exitCode = 1;
}).finally(() => require('../db').close());
