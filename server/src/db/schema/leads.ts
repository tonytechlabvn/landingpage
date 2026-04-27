import { pgTable, uuid, varchar, text, jsonb, timestamp, index } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

// Form submissions from /api/leads. `meta` captures honeypot/turnstile
// outcomes, IP, UA — useful for triage. `notes` is admin-only.
// Indexed by created_at desc for the admin paginated list.
export const leads = pgTable(
  'leads',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    name: varchar('name', { length: 200 }).notNull(),
    email: varchar('email', { length: 320 }).notNull(),
    phone: varchar('phone', { length: 30 }).notNull(),
    tier: varchar('tier', { length: 100 }),
    message: text('message'),
    source: varchar('source', { length: 100 }),
    notes: text('notes'),
    meta: jsonb('meta'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('leads_created_at_idx').on(t.createdAt.desc()),
    index('leads_email_idx').on(t.email),
  ],
);

export type Lead = typeof leads.$inferSelect;
export type NewLead = typeof leads.$inferInsert;
