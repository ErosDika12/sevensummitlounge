#!/usr/bin/env node
// Makes a database backup right now, the same one the daily job makes. Usage: npm run backup
const db = require('../db');
const { backupNow } = require('../backup');

backupNow()
  .then((r) => console.log(JSON.stringify(r, null, 2)))
  .catch((err) => {
    console.error(`Backup failed: ${err.message}`);
    process.exitCode = 1;
  })
  .finally(() => db.close());
