import { eq, sql } from 'drizzle-orm';
import { db } from '../client.js';
import { contentBlocks, type ContentBlock } from '../schema/content-blocks.js';

// Repository for content_blocks. `getAllAsMap` returns a flat
// {key: value} map — render layer merges defaults over this.
// `getVersion` is the cache key for the in-memory render cache.
export const contentRepo = {
  async getAllAsMap(): Promise<Record<string, unknown>> {
    const rows = await db.select().from(contentBlocks);
    const out: Record<string, unknown> = {};
    for (const r of rows) out[r.key] = r.value;
    return out;
  },

  async getByKey(key: string): Promise<ContentBlock | undefined> {
    const rows = await db.select().from(contentBlocks).where(eq(contentBlocks.key, key)).limit(1);
    return rows[0];
  },

  // Returns max(updated_at) ms epoch — usable as a cache key.
  // Returns 0 when table is empty.
  async getVersion(): Promise<number> {
    const r = await db.execute<{ v: string | null }>(
      sql`select coalesce(extract(epoch from max(updated_at)) * 1000, 0)::bigint::text as v from ${contentBlocks}`,
    );
    const row = r.rows[0];
    return row && row.v != null ? Number(row.v) : 0;
  },

  // INSERT … ON CONFLICT DO NOTHING. Used by seed-content-defaults
  // (Red Team #2: never UPSERT on boot — would clobber admin edits).
  async insertIfMissing(key: string, value: unknown): Promise<boolean> {
    const result = await db
      .insert(contentBlocks)
      .values({ key, value: value as object })
      .onConflictDoNothing({ target: contentBlocks.key })
      .returning({ id: contentBlocks.id });
    return result.length > 0;
  },

  // Admin write path. Bumps updated_at automatically (used as cache version).
  async upsertByKey(key: string, value: unknown, updatedBy: string): Promise<void> {
    await db
      .insert(contentBlocks)
      .values({ key, value: value as object, updatedBy })
      .onConflictDoUpdate({
        target: contentBlocks.key,
        set: { value: value as object, updatedBy, updatedAt: new Date() },
      });
  },

  async count(): Promise<number> {
    const r = await db.execute<{ c: string }>(sql`select count(*)::text as c from ${contentBlocks}`);
    const row = r.rows[0];
    return row ? Number(row.c) : 0;
  },
};
