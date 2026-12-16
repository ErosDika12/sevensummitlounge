// A real Postgres server on this computer, for development and tests. Data stays in .data/postgres.
//   npm run db:local        (leave it running; stop with Ctrl+C)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import EmbeddedPostgres from 'embedded-postgres';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '.data', 'postgres');
const PORT = 5433;
const pg = new EmbeddedPostgres({
  databaseDir: dir, user: 'postgres', password: 'local', port: PORT, persistent: true,
  initdbFlags: ['--encoding=UTF8', '--locale=C'], onLog: () => {}, onError: (e) => e && console.error(String(e))
});
if (!fs.existsSync(path.join(dir, 'PG_VERSION'))) await pg.initialise();
await pg.start();
await pg.createDatabase('seven_summits').catch(() => {}); // exists already
console.log(`Postgres is running.\nSITE_DATABASE_URL=postgres://postgres:local@127.0.0.1:${PORT}/seven_summits`);
const stop = async () => { await pg.stop(); process.exit(0); };
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
setInterval(() => {}, 1 << 30);
