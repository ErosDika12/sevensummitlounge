#!/usr/bin/env node
/**
 * Operator-only. Replaces the content of the database in SITE_DATABASE_URL with a backup.
 *
 *   npm run restore                                   lists the stored backups, changes nothing
 *   npm run restore -- backups/2026-12-16T....json    restores a stored backup
 *   npm run restore -- ./file.json                    restores a file on this computer
 *
 * Asks to type RESTORE. Non-interactive use needs CONFIRM_RESTORE=YES. See BACKUPS.md.
 */
const fs = require('fs');
const path = require('path');
const readline = require('readline');
const db = require('../db');
const storage = require('../storage');
const { restore, listBackups } = require('../backup');

async function load(name) {
  if (fs.existsSync(name)) return JSON.parse(fs.readFileSync(name, 'utf8'));
  return storage.withTempDir(async (dir) => {
    const file = path.join(dir, 'backup.json');
    if (!(await storage.readPrivate(name, file))) throw new Error(`backup not found: ${name}`);
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  });
}

async function confirm() {
  if (process.env.CONFIRM_RESTORE === 'YES') return true;
  if (!process.stdin.isTTY) return false;
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const answer = await new Promise((resolve) => rl.question('Type RESTORE to continue: ', resolve));
  rl.close();
  return answer.trim() === 'RESTORE';
}

async function main() {
  const name = process.argv[2];
  if (!name) {
    const all = await listBackups();
    console.log(all.length ? all.map((f) => `${f.key}  ${(f.size / 1024).toFixed(1)} KB`).join('\n') : 'No backups yet.');
    return;
  }
  const data = await load(name);
  const target = new URL(process.env.SITE_DATABASE_URL);
  console.log(`Backup of ${data.created_at}\nDatabase: ${target.hostname}${target.pathname}\nEverything in that database now is replaced.`);
  if (!(await confirm())) {
    console.error('Cancelled. Nothing was changed.');
    process.exitCode = 1;
    return;
  }
  await restore(data);
  console.log('Restored. All admins have to sign in again.');
}

main()
  .catch((err) => {
    console.error(`Restore failed, nothing was changed: ${err.message}`);
    process.exitCode = 1;
  })
  .finally(() => db.close());
