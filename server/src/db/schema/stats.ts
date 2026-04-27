import { pgTable, varchar, integer, boolean, timestamp } from 'drizzle-orm/pg-core';

// Live counters surfaced on landing page (e.g. seats_remaining, total_enrolled).
// `manual_override` flags values the admin pinned manually so jobs/imports
// know not to trample them. Derived values (days_to_start) are computed
// at API time, NOT stored.
export const stats = pgTable('stats', {
  key: varchar('key', { length: 100 }).primaryKey(),
  value: integer('value').notNull(),
  manualOverride: boolean('manual_override').notNull().default(false),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export type Stat = typeof stats.$inferSelect;
export type NewStat = typeof stats.$inferInsert;
