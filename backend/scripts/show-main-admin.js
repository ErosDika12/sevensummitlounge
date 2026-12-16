#!/usr/bin/env node
// Operator-only: shows who the main admin is. Never prints password data.
// Usage: npm run admin:show-main
const db = require('../db');

async function main() {
  const rows = await db
    .prepare("SELECT id, email, name, role, status FROM admins WHERE role = 'main_admin' ORDER BY id ASC")
    .all();
  if (!rows.length) {
    console.log('No main_admin account found.');
    process.exitCode = 1;
    return;
  }
  console.table(rows);
  if (rows.length > 1) console.log(`Note: ${rows.length} main admins. admin:recover resets the first one (#${rows[0].id}).`);
}

main()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => db.close());
