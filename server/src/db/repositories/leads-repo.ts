import { and, desc, eq, ilike, or, sql } from 'drizzle-orm';
import { db } from '../client.js';
import { leads, type Lead, type NewLead } from '../schema/leads.js';

export interface PaginateOptions {
  offset: number;
  limit: number;
  search?: string;
}

// Repository for leads. CSV export uses a raw cursor, NOT this repo
// (see services/leads-csv-stream.ts) — Drizzle buffers full results
// per Red Team #15.
export const leadsRepo = {
  async insert(row: NewLead): Promise<{ id: string }> {
    const [r] = await db.insert(leads).values(row).returning({ id: leads.id });
    if (!r) throw new Error('insert returned no rows');
    return r;
  },

  async paginate(opts: PaginateOptions): Promise<Lead[]> {
    const { offset, limit, search } = opts;
    if (search) {
      const q = `%${search}%`;
      return db
        .select()
        .from(leads)
        .where(or(ilike(leads.email, q), ilike(leads.phone, q), ilike(leads.name, q)))
        .orderBy(desc(leads.createdAt))
        .limit(limit)
        .offset(offset);
    }
    return db.select().from(leads).orderBy(desc(leads.createdAt)).limit(limit).offset(offset);
  },

  async count(search?: string): Promise<number> {
    if (search) {
      const q = `%${search}%`;
      const r = await db
        .select({ c: sql<string>`count(*)::text` })
        .from(leads)
        .where(or(ilike(leads.email, q), ilike(leads.phone, q), ilike(leads.name, q)));
      const row = r[0];
      return row ? Number(row.c) : 0;
    }
    const r = await db.select({ c: sql<string>`count(*)::text` }).from(leads);
    const row = r[0];
    return row ? Number(row.c) : 0;
  },

  async countSince(date: Date): Promise<number> {
    const r = await db
      .select({ c: sql<string>`count(*)::text` })
      .from(leads)
      .where(sql`${leads.createdAt} >= ${date}`);
    const row = r[0];
    return row ? Number(row.c) : 0;
  },

  async deleteById(id: string): Promise<void> {
    await db.delete(leads).where(eq(leads.id, id));
  },

  async findById(id: string): Promise<Lead | undefined> {
    const r = await db.select().from(leads).where(eq(leads.id, id)).limit(1);
    return r[0];
  },

  // Composable: leave here so tests can re-use.
  whereSearch(search: string) {
    const q = `%${search}%`;
    return and(or(ilike(leads.email, q), ilike(leads.phone, q), ilike(leads.name, q)));
  },
};
