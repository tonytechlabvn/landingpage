import { defineConfig } from 'drizzle-kit';
import { config } from './src/config.js';

// Drizzle Kit config — reads schema from src/db/schema/*.ts and emits
// SQL migrations into ./drizzle. `db:generate` produces, `db:migrate`
// applies (via scripts/migrate.ts using node-postgres).
export default defineConfig({
  schema: './src/db/schema/*.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: { url: config.DATABASE_URL },
  strict: true,
  verbose: true,
});
