# Code Standards

Project-specific coding conventions, patterns, and constraints for the Vibe Coding landing page backend.

## File Organization & Naming

- **kebab-case filenames** with descriptive names (e.g., `html-sanitizer.ts`, `sync-repos-job.ts`, `admin-repo.ts`).
- **Directory structure mirrors responsibilities:**
  ```
  src/
    routes/           HTTP handlers (public + admin/*).
    routes/admin/     Admin-scoped routes (auth-wrapped).
    plugins/          Fastify plugins (views, auth).
    services/         Business logic (content, leads, CSV).
    lib/              Utilities (sanitizer, validators, clients).
    jobs/             Cron tasks (sync, runner).
    db/               Drizzle schema, client, repositories.
    views/            Nunjucks templates.
  ```

## Code Size & Modularization

- **200-LOC soft cap per file** — if approaching, split into focused modules.
- **Composition over inheritance** — use functions + object composition for shared logic.
- **Extract utilities** — reusable validation, formatting, or DB operations into `lib/` or `services/`.

## Database Patterns

### ORM & Queries
- **Drizzle ORM** — typed, lightweight, zero-magic migrations.
- **pg client** — connection pool size 10 (see `db/client.ts`).
- **Repositories** — each table gets a repo file (`admin-repo.ts`, `leads-repo.ts`, etc.) encapsulating queries.

### Critical Constraint: Seed Idempotency (Red Team #2)
- **Bootstrap seeds use `INSERT ... ON CONFLICT DO NOTHING`** — NEVER UPSERT.
- Rationale: preventing admin content edits from being clobbered on app restart.
- Pattern:
  ```ts
  await db.insert(contentBlocks).values([...]).onConflictDoNothing()
  ```

### Migrations
- **Forward-only** (Drizzle; no built-in down migrations).
- **Expand-then-contract pattern** — destructive changes require paired rollback procedure and manual down-migration script.
- **One-shot service** — migrations run in separate `landingpage-migrate` container before app starts (prevents crash-loop re-runs per Red Team #12).

## HTML & Content Sanitization

### Write-Time Sanitization (Red Team #6)
- **Content-bearing fields sanitized at WRITE time**, not render time.
- Use `html-sanitizer.ts` wrapping `sanitize-html`:
  ```ts
  const clean = sanitizeHtml(userInput, {
    allowedTags: ['p', 'strong', 'em', 'a'],
    allowedAttributes: { a: ['href'] }
  });
  ```
- **Whitelist only safe tags** — no `<script>`, `<iframe>`, `<embed>`, event handlers.
- **Render templates** pass sanitized content as-is (Nunjucks escapes unless marked `| safe`).

### Nunjucks Templates
- Use `{{ variable }}` for auto-escaped content (default safe).
- Use `{{ variable | safe }}` ONLY for pre-sanitized content (admin edits after write-time sanitizer).
- Never use `| safe` on unsanitized user input.

## Authentication & Sessions

### Signed Cookies (Red Team #14, #7)
- **No Postgres sessions table** — use signed cookie holding `{username, passwordVersion}`.
- **Sign with `SESSION_SECRET`** — 32+ random bytes (hex), rotated via env change.
- **Cookie sameSite: "strict"** or "lax" (per Red Team #8).
- **password_version column** — on `admin_users`, bumped on password change. Stale cookies fail validation.

### Password Storage
- **bcryptjs, cost factor 12** — consistent with plan.
- Generate hash locally (never in app):
  ```sh
  node -e "console.log(require('bcryptjs').hashSync('your-pwd', 12))"
  ```
- Verify in login handler: `await bcryptjs.compare(inputPassword, storedHash)`.

### Rate-Limiting & Brute-Force (Red Team #1)
- **@fastify/rate-limit plugin** — 5 failed attempts per IP per 15 minutes.
- **trustProxy CIDR list** — whitelist Cloudflare IPs + Docker bridge (in `.env.production`), never `1`.
- Cloudflare Tunnel + UFW deny inbound → only tunnel can reach origin IP (trustProxy-spoof impossible).

## CSRF Protection (Red Team #8)

### Public Routes
- **No CSRF token** (stateless, no session state to tie to).
- **Honeypot field** (`website`) + Turnstile instead.

### Admin Routes
- **@fastify/csrf-protection plugin** — encapsulated to admin scope.
- Verify CSRF token in POST bodies (`_csrf` field hidden in forms).
- Token tied to signed cookie (cannot be exploited cross-origin).

## Content Block Defaults

- **Fallback baked-in defaults** in `content-defaults.ts` (hardcoded strings for hero, pricing, FAQ).
- **Load from DB** — if `content_blocks` row exists, merge over defaults.
- **Never upsert** — admin edits persist; seed-on-restart never clobbers them.

## HTML Rendering & Cache

### No Render-Time Cache
- Per Red Team #10, render cache stale on stats updates + not multi-replica safe.
- **Instead:** Cache-Control headers sent to CDN (Cloudflare edge).
- Static assets (CSS, JS) versioned in `public/` → cached aggressively.
- Dynamic content (`/`, `/repos`) marked `Cache-Control: max-age=0, must-revalidate` (edge revalidates origin).

## API Design

### Response Shape
```ts
// GET /api/health
{ status: "ok", timestamp: "2026-04-26T...", version: "0.1.0" }

// GET /api/stats
{ leads_count: 42, repos_count: 37, ... }

// POST /api/leads
{ success: true } or { error: "..." }
```

### Status Codes
- `200` — Success.
- `400` — Bad request (validation error).
- `401` — Unauthorized (auth required).
- `403` — Forbidden (CSRF/scope mismatch).
- `429` — Rate-limited.
- `500` — Server error.

## Admin Routes Scope Encapsulation

- All `/admin/*` routes encapsulated via `auth-plugin.ts`.
- Plugin adds `request.user` decorator (verified via signed cookie).
- Routes decorated with `@fastify/csrf-protection` (scoped to form methods).
- Return `302` redirect to `/admin/login` if not authenticated.

## TypeScript & Type Safety

- **strict mode** (`"strict": true` in `tsconfig.json`).
- **Zod for runtime validation** — schema-driven validation on all user input.
  ```ts
  const leadSchema = z.object({
    name: z.string().min(1),
    email: z.string().email(),
    phone: z.string().optional()
  });
  const lead = leadSchema.parse(body);
  ```

## Error Handling

- **Try-catch for async operations** — log error, return `500` or `400` (depending on cause).
- **Validation errors** — caught by Zod, return `400 { error: "..." }`.
- **DB errors** — log + return `500 { error: "Database error" }` (never expose internal detail).
- **Entrypoint robustness** — `set -eu && ... || false` in bash (Red Team #3), don't mask failures with `|| true`.

## Logging

- **Fastify pino logger** (imported from app context).
- **Log level** — info (startup), warn (non-critical failures), error (failures).
- Example:
  ```ts
  fastify.log.info({ action: "sync_repos", count: 42 }, "Repo sync complete");
  fastify.log.error({ action: "sync_repos", err }, "Sync failed");
  ```

## Secrets Management

- **.env.production** (not in git, chmod 600).
- **Environment-specific vars:**
  - `POSTGRES_PASSWORD` — DB password.
  - `SESSION_SECRET` — cookie signing key.
  - `ADMIN_PASSWORD_HASH` — bcryptjs hash.
  - `TURNSTILE_SITE_KEY` / `TURNSTILE_SECRET_KEY` — anti-spam.
  - `GITHUB_TOKEN` — repo sync PAT (public_repo scope).
  - `PUBLIC_URL` — canonical domain (used in CSP, CSRF validation).
  - `TRUST_PROXY` — Cloudflare CIDR list.

- **Never commit `.env`** — use `.env.production.example` as template.

## Build & Runtime

### Development
```bash
npm install
npm run dev          # tsx watch src/index.ts (hot-reload)
```

### Production
```bash
npm run build        # Compile TS + build CSS (tailwindcss)
npm start            # node dist/index.js
```

### CSS Build
- **Tailwind CLI** (build-time, no CDN dependency).
- `npm run build:css` → `public/css/site.css` (minified).
- CSP whitelists local CSS only (no cdnjs in production).

## Deployment Script Robustness (Red Team #3, #4)

### Entrypoint (entrypoint.sh)
```bash
#!/bin/bash
set -eu
# ...
npm run bootstrap       # Seed idempotently (INSERT ... ON CONFLICT)
npm run integrity-check # Verify schema + admin exists
exec npm start          # Replace shell with Node process
```

### Backup Script
```bash
#!/bin/bash
set -eu -o pipefail
docker exec landingpage-db pg_dump -U landingpage landingpage \
  | gzip > /opt/tonytechlab/backups/landingpage/landingpage-YYYYMMDD-HHMMSS.sql.gz
# Check exit code (pipefail ensures pg_dump errors propagate)
# On first-of-month, cp to archive/landingpage-YYYY-MM.sql.gz
```

## Git & Commits

- **Conventional commits:** `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`.
- **No secrets in commits** — `.env`, API keys, credentials must never be staged.
- **Pre-commit linting** (optional) — ensure no syntax errors via `npm run typecheck`.

## Testing (Deferred v1)

- Smoke tests documented in plan.md (manual verification).
- Unit test framework TBD (v2).
- Integration tests require local/containerized Postgres (deferred).

## Red Team Findings Applied

| Finding | Pattern | File(s) |
|---------|---------|---------|
| #1: trustProxy | CIDR list + CF Tunnel | `.env.production.example`, `config.ts` |
| #2: Seed idempotency | INSERT...ON CONFLICT | `scripts/seed-*.ts` |
| #3: Entrypoint | set -eu pipefail | `entrypoint.sh` |
| #4: Backup integrity | pipefail + rotation | `scripts/backup-db.sh` |
| #5: Schema collision | Phase dates lock order | `db/schema/` |
| #6: Stored XSS | Write-time sanitizer | `lib/html-sanitizer.ts`, POST handlers |
| #7: Session fixation | password_version | `db/schema/admin-users.ts`, auth checks |
| #8: CSRF/sameSite | Scope encapsulation | `routes/admin/`, `plugins/auth-plugin.ts` |
| #9: Cron collision | Advisory lock | `jobs/sync-repos-job.ts` |
| #10: Cache staleness | No render cache | `routes/landing-route.ts` |
| #11: Honeypot | Zod + validation | `lib/lead-schema.ts` |
| #12: Migrations | One-shot service | `docker-compose.yml` |
| #13: Tailwind | Build-time CSS | `package.json`, `tailwind.config.ts` |
| #14: Sessions | Signed cookie only | `plugins/auth-plugin.ts` |
| #15: CSV cursor | QueryStream | `services/leads-csv-stream.ts` |
