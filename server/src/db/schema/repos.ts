import {
  pgTable, uuid, varchar, text, integer, jsonb,
  boolean, timestamp, index, uniqueIndex,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

// All columns defined here — Phase 05 only consumes (Red Team #5).
// `etag` powers conditional-GET to GitHub; `archived` flags 404'd repos
// without deleting; `code_snippet` is admin-curated; `difficulty` mirrors
// the existing repo-catalog UI.
export const repoDifficulty = ['easy', 'medium', 'hard'] as const;
export type RepoDifficulty = (typeof repoDifficulty)[number];

export const repos = pgTable(
  'repos',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    owner: varchar('owner', { length: 100 }).notNull(),
    name: varchar('name', { length: 200 }).notNull(),
    description: text('description'),
    stars: integer('stars').notNull().default(0),
    license: varchar('license', { length: 100 }),
    topics: jsonb('topics').$type<string[]>(),
    lastPushedAt: timestamp('last_pushed_at', { withTimezone: true }),
    lastSyncedAt: timestamp('last_synced_at', { withTimezone: true }),
    category: varchar('category', { length: 50 }).notNull(),
    displayOrder: integer('display_order').notNull().default(0),
    etag: text('etag'),
    archived: boolean('archived').notNull().default(false),
    codeSnippet: text('code_snippet'),
    difficulty: varchar('difficulty', { length: 10 }).notNull().default('medium'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('repos_owner_name_idx').on(t.owner, t.name),
    index('repos_category_order_idx').on(t.category, t.displayOrder),
  ],
);

export type Repo = typeof repos.$inferSelect;
export type NewRepo = typeof repos.$inferInsert;
