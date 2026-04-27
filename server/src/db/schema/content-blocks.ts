import { pgTable, serial, varchar, jsonb, timestamp, uuid } from 'drizzle-orm/pg-core';

// Generic key/value store for editable page content. Each row is one
// "block" — string, list, or object — keyed by a namespaced slug
// (e.g. `hero.headline`, `pricing.tiers`). Renderers merge DB rows
// over baked-in defaults (src/services/content-defaults.ts) so the page
// never breaks when a key is missing.
//
// HTML-bearing values are sanitized at WRITE time in the admin route
// (Red Team #6) — DB stores already-clean HTML.
export const contentBlocks = pgTable('content_blocks', {
  id: serial('id').primaryKey(),
  key: varchar('key', { length: 200 }).notNull().unique(),
  // jsonb so we can store strings, arrays, or objects uniformly.
  value: jsonb('value').notNull(),
  updatedBy: uuid('updated_by'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export type ContentBlock = typeof contentBlocks.$inferSelect;
export type NewContentBlock = typeof contentBlocks.$inferInsert;
