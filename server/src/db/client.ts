import pg from 'pg';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { config } from '../config.js';
import * as schema from './schema/index.js';

// Single shared pg.Pool. Drizzle's `node-postgres` adapter wraps it.
// Pool size 10 — comfortable for a single-replica VPS deployment.
// `pg.Pool` reads `DATABASE_URL` from `connectionString`.
export const pool = new pg.Pool({
  connectionString: config.DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

pool.on('error', (err) => {
  // Most "idle client" errors are connection drops outside a query —
  // pg.Pool re-establishes on next acquire. Log and move on.
  console.error('[pg.Pool] idle client error:', err.message);
});

export type DbSchema = typeof schema;
export type Db = NodePgDatabase<DbSchema>;

export const db: Db = drizzle(pool, { schema });

// For ad-hoc raw SQL (advisory locks, CSV stream cursor) we need
// a borrowed pg client. Caller MUST `client.release()`.
export async function withPgClient<T>(fn: (client: pg.PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    return await fn(client);
  } finally {
    client.release();
  }
}

export async function closeDb(): Promise<void> {
  await pool.end();
}
