import path from 'node:path';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { db, closeDb } from '../src/db/client.js';

// Standalone migration runner — used by the landingpage-migrate one-shot
// service and `npm run db:migrate`. Drizzle Kit emits SQL into ./drizzle.
//
// Path resolution: cwd-relative so dev (cwd=server/) and prod (cwd=/app
// per Dockerfile WORKDIR) both resolve to <cwd>/drizzle. Override with
// MIGRATIONS_DIR env if you ever need to relocate.
const migrationsFolder = process.env.MIGRATIONS_DIR
  ? path.resolve(process.env.MIGRATIONS_DIR)
  : path.resolve(process.cwd(), 'drizzle');

async function main(): Promise<void> {
  console.log('[migrate] applying migrations from', migrationsFolder);
  await migrate(db, { migrationsFolder });
  console.log('[migrate] done');
  await closeDb();
}

main().catch(async (err) => {
  console.error('[migrate] failed:', err);
  await closeDb().catch(() => {});
  process.exit(1);
});
