import { and, asc, eq, sql } from 'drizzle-orm';
import { db } from '../client.js';
import { repos, type Repo, type NewRepo } from '../schema/repos.js';

export type RepoCategoryGroup = { category: string; items: Repo[] };

// Repository for repos. Sync job + admin UI both consume this.
export const reposRepo = {
  async list(): Promise<Repo[]> {
    return db.select().from(repos).orderBy(asc(repos.category), asc(repos.displayOrder));
  },

  async findById(id: string): Promise<Repo | undefined> {
    const r = await db.select().from(repos).where(eq(repos.id, id)).limit(1);
    return r[0];
  },

  async findByOwnerName(owner: string, name: string): Promise<Repo | undefined> {
    const r = await db
      .select()
      .from(repos)
      .where(and(eq(repos.owner, owner), eq(repos.name, name)))
      .limit(1);
    return r[0];
  },

  // Group active repos by category, ordered for the catalog page render.
  async listGroupedByCategory(): Promise<RepoCategoryGroup[]> {
    const rows = await db
      .select()
      .from(repos)
      .where(eq(repos.archived, false))
      .orderBy(asc(repos.category), asc(repos.displayOrder));
    const groups = new Map<string, Repo[]>();
    for (const r of rows) {
      const existing = groups.get(r.category);
      if (existing) existing.push(r);
      else groups.set(r.category, [r]);
    }
    return Array.from(groups.entries()).map(([category, items]) => ({ category, items }));
  },

  async insertIfMissing(row: NewRepo): Promise<boolean> {
    const r = await db
      .insert(repos)
      .values(row)
      .onConflictDoNothing()
      .returning({ id: repos.id });
    return r.length > 0;
  },

  async insert(row: NewRepo): Promise<Repo> {
    const [r] = await db.insert(repos).values(row).returning();
    if (!r) throw new Error('repo insert returned no rows');
    return r;
  },

  async updateMetadata(
    id: string,
    patch: Partial<Pick<Repo, 'description' | 'stars' | 'license' | 'topics' | 'lastPushedAt' | 'etag' | 'archived'>>,
  ): Promise<void> {
    await db
      .update(repos)
      .set({ ...patch, lastSyncedAt: new Date(), updatedAt: new Date() })
      .where(eq(repos.id, id));
  },

  async touchSyncedAt(id: string): Promise<void> {
    await db.update(repos).set({ lastSyncedAt: new Date() }).where(eq(repos.id, id));
  },

  async setDisplayOrder(id: string, displayOrder: number): Promise<void> {
    await db.update(repos).set({ displayOrder, updatedAt: new Date() }).where(eq(repos.id, id));
  },

  async deleteById(id: string): Promise<void> {
    await db.delete(repos).where(eq(repos.id, id));
  },

  async lastSyncedAtMax(): Promise<Date | null> {
    const r = await db.execute<{ t: string | null }>(
      sql`select max(last_synced_at)::text as t from ${repos}`,
    );
    const row = r.rows[0];
    return row?.t ? new Date(row.t) : null;
  },

  async count(): Promise<number> {
    const r = await db.select({ c: sql<string>`count(*)::text` }).from(repos);
    const row = r[0];
    return row ? Number(row.c) : 0;
  },
};
