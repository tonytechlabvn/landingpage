import 'dotenv/config';
import { z } from 'zod';

// Centralized env loader. Fails fast if anything required is missing
// or malformed. Imported once at process start (src/index.ts).
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),

  DATABASE_URL: z.string().url(),

  SESSION_SECRET: z.string().min(32, 'SESSION_SECRET must be ≥32 chars'),
  ADMIN_USERNAME: z.string().min(2).default('admin'),
  // Optional at runtime: only required for `seed-admin` script.
  ADMIN_PASSWORD_HASH: z.string().optional(),

  TURNSTILE_SITE_KEY: z.string().optional(),
  TURNSTILE_SECRET_KEY: z.string().optional(),

  GITHUB_TOKEN: z.string().optional(),

  // Comma-separated list of CIDRs / IPs the reverse proxy lives behind.
  // Empty in dev. Examples: "127.0.0.1,10.0.0.0/8" or CF ranges.
  TRUST_PROXY: z.string().optional(),

  BACKUP_ALERT_URL: z.string().url().optional().or(z.literal('')),

  PUBLIC_URL: z.string().url().default('http://localhost:3000'),
});

export type AppConfig = z.infer<typeof envSchema> & {
  trustProxyList: string[];
};

function loadConfig(): AppConfig {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `  - ${i.path.join('.')}: ${i.message}`)
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${issues}`);
  }
  const trustProxyList = (parsed.data.TRUST_PROXY ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return { ...parsed.data, trustProxyList };
}

export const config: AppConfig = loadConfig();

export const isProd = config.NODE_ENV === 'production';
