import { eq } from 'drizzle-orm';
import { db } from '../client.js';
import { stats, type Stat } from '../schema/stats.js';

// Repository for stats. v1: all values are admin-managed; no auto-decrement.
export const statsRepo = {
  async getAllAsMap(): Promise<Record<string, number>> {
    const rows = await db.select().from(stats);
    const out: Record<string, number> = {};
    for (const r of rows) out[r.key] = r.value;
    return out;
  },

  async list(): Promise<Stat[]> {
    return db.select().from(stats);
  },

  async insertIfMissing(key: string, value: number): Promise<boolean> {
    const r = await db
      .insert(stats)
      .values({ key, value })
      .onConflictDoNothing({ target: stats.key })
      .returning({ key: stats.key });
    return r.length > 0;
  },

  async upsertByKey(key: string, value: number, manualOverride = true): Promise<void> {
    await db
      .insert(stats)
      .values({ key, value, manualOverride })
      .onConflictDoUpdate({
        target: stats.key,
        set: { value, manualOverride, updatedAt: new Date() },
      });
  },

  async deleteByKey(key: string): Promise<void> {
    await db.delete(stats).where(eq(stats.key, key));
  },
};
