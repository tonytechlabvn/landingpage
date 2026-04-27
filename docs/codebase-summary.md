# Codebase Summary

Terse map of the landingpage backend (Node.js 20 + TypeScript + Fastify 5 + Postgres 16).

## Root Structure

```
/Users/tonynguyen/Documents/landingpage/
├── server/                  Backend codebase
├── landing-page.html        Static landing page (ported to Nunjucks)
├── repo-catalog.html        Static catalog (ported to Nunjucks)
├── .env.production.example  Env template
├── docker-compose.yml       Service orchestration
├── Dockerfile               App image definition
├── drizzle.config.ts        Drizzle CLI config
└── (docs/, plans/)          Documentation
```

## Server Codebase

```
server/
├── src/
│   ├── index.ts             Entry point (signal handling, cron start)
│   ├── app.ts               Fastify factory, plugin registration
│   ├── config.ts            Zod env loader, validation
│   │
│   ├── routes/
│   │   ├── health-route.ts          GET /api/health
│   │   ├── landing-route.ts         GET /
│   │   ├── api-stats-route.ts       GET /api/stats
│   │   ├── api-leads-route.ts       POST /api/leads (honeypot, Turnstile, rate-limit)
│   │   ├── repos-page-route.ts      GET /repos
│   │   │
│   │   └── admin/
│   │       ├── plugin.ts            Scope encapsulation (auth + CSRF decorator)
│   │       ├── login-route.ts       GET /admin/login, POST /admin/login
│   │       ├── dashboard-route.ts   GET /admin
│   │       ├── content-route.ts     GET/POST /admin/content (HTMX rows)
│   │       ├── leads-route.ts       GET /admin/leads, GET /admin/leads/csv
│   │       ├── stats-route.ts       GET/POST /admin/stats
│   │       ├── repos-route.ts       GET /admin/repos, POST sync
│   │       └── account-route.ts     GET/POST /admin/account (password change)
│   │
│   ├── plugins/
│   │   ├── views.ts         @fastify/view + Nunjucks registration
│   │   └── auth-plugin.ts   Signed cookie validation, scope decorator
│   │
│   ├── services/
│   │   ├── content-service.ts       Load blocks, merge defaults, sanitize
│   │   ├── content-defaults.ts      Baked-in fallback content
│   │   └── leads-csv-stream.ts      QueryStream export (no OOM)
│   │
│   ├── lib/
│   │   ├── html-sanitizer.ts        sanitize-html wrapper (write-time)
│   │   ├── lead-schema.ts           Zod validation schema
│   │   ├── phone-normalizer.ts      Format phone numbers
│   │   ├── turnstile-verifier.ts    CF Turnstile token verification
│   │   └── github-client.ts         Octokit instance, repo fetch
│   │
│   ├── db/
│   │   ├── client.ts                pg pool, Drizzle instance
│   │   ├── schema/
│   │   │   ├── index.ts
│   │   │   ├── admin-users.ts       username, password_hash, password_version
│   │   │   ├── content-blocks.ts    key (hero, pricing, ...), value (HTML)
│   │   │   ├── leads.ts             name, email, phone, ip, tags
│   │   │   ├── stats.ts             key, value (counters)
│   │   │   ├── repos.ts             owner, name, stars, archived, synced_at
│   │   │   └── audit-events.ts      actor, action, resource_id, details
│   │   │
│   │   └── repositories/
│   │       ├── admin-repo.ts        admin_users queries
│   │       ├── content-repo.ts      content_blocks queries
│   │       ├── leads-repo.ts        leads queries
│   │       ├── stats-repo.ts        stats queries
│   │       ├── repos-repo.ts        repos queries
│   │       └── audit-repo.ts        audit_events queries
│   │
│   ├── jobs/
│   │   ├── cron-runner.ts           node-cron scheduler
│   │   └── sync-repos-job.ts        GitHub sync (advisory lock)
│   │
│   ├── views/
│   │   ├── base.njk                 Layout wrapper
│   │   ├── landing-page.njk         Hero, pricing, FAQ, testimonials
│   │   ├── repos-page.njk           Repo catalog grid
│   │   │
│   │   ├── admin/
│   │   │   ├── layout.njk           Dashboard header/nav
│   │   │   ├── login.njk            Login form
│   │   │   ├── dashboard.njk        Overview / quick links
│   │   │   ├── content.njk          Content editor grid
│   │   │   ├── leads.njk            Lead list + CSV export button
│   │   │   ├── stats.njk            Counters editor
│   │   │   ├── repos.njk            Repo list + resync buttons
│   │   │   ├── account.njk          Password change form
│   │   │   │
│   │   │   └── partials/
│   │   │       ├── content-row.njk  Editable content block row (HTMX)
│   │   │       └── ...              Other partials
│   │   │
│   │   └── partials/
│   │       ├── header.njk
│   │       ├── nav.njk
│   │       ├── footer.njk
│   │       └── ...
│   │
│   └── styles/
│       └── input.css                Tailwind entry point
│
├── scripts/
│   ├── migrate.ts                   Run Drizzle migrations
│   ├── bootstrap.ts                 Seed idempotently (INSERT...ON CONFLICT)
│   ├── seed-admin.ts                Create/update admin user
│   ├── seed-content-defaults.ts     Insert default content blocks
│   ├── seed-repos.ts                Insert initial 37 repos from JSON
│   ├── integrity-check.ts           Verify schema + admin exists
│   ├── backup-db.sh                 Nightly backup (14-day rotation + monthly archive)
│   └── restore-test.sh              Weekly restore-test from latest backup
│
├── data/
│   └── initial-repos.json           37 curated GitHub repos (owner/repo)
│
├── drizzle/
│   └── <auto-generated migrations>  SQL migrations (forward-only)
│
├── public/
│   ├── css/
│   │   └── site.css                 Built Tailwind output (minified)
│   ├── js/
│   │   └── landing.js               Public JS (form submission)
│   │
│   └── (static assets)
│
├── Dockerfile                       Multi-stage: compile TS → run Node
├── entrypoint.sh                    Bootstrap + integrity check + npm start
├── dev-compose.yml                  Local dev compose (if needed)
├── drizzle.config.ts                Drizzle CLI config (migrations dir, DB URL)
├── package.json                     Dependencies + build scripts
├── tsconfig.json                    TypeScript strict config
├── tailwind.config.ts               Tailwind customization
└── .gitignore                       Node modules, env, build artifacts
```

## Key Files (Quick Reference)

| File | Purpose |
|------|---------|
| `src/app.ts` | Fastify instance, plugins, routes mounted |
| `src/config.ts` | Zod env schema (all vars required for prod) |
| `src/db/client.ts` | pg pool (size 10), Drizzle instance |
| `src/plugins/auth-plugin.ts` | Signed-cookie validation, scope decorator |
| `src/services/content-service.ts` | Merge DB content over defaults + sanitize |
| `src/lib/html-sanitizer.ts` | `sanitize-html` whitelist (write-time only) |
| `scripts/bootstrap.ts` | Runs seed scripts in order (INSERT...ON CONFLICT) |
| `scripts/backup-db.sh` | Nightly backup, 14-day rotation, monthly archive |
| `.env.production.example` | Env template (all secrets listed) |
| `docker-compose.yml` | App + DB + migrate service, volumes, networks |
| `entrypoint.sh` | bootstrap → integrity-check → npm start |

## Database Tables

| Table | Key Columns | Constraints |
|-------|-------------|-------------|
| `admin_users` | `username (PK)`, `password_hash`, `password_version`, `created_at` | Single row, NOT NULL |
| `content_blocks` | `key (PK)`, `value (TEXT)`, `updated_at` | Sanitized at write-time |
| `leads` | `id (PK)`, `name`, `email`, `phone`, `ip`, `tags`, `created_at` | Indexed on email, created_at |
| `stats` | `key (PK)`, `value (INT)`, `updated_at` | Counters only |
| `repos` | `id (PK)`, `owner`, `name`, `stars`, `archived`, `synced_at` | Upsert on (owner, name) |
| `audit_events` | `id (PK)`, `actor`, `action`, `resource_id`, `details`, `created_at` | Append-only log |

## Dependencies (Key)

| Package | Version | Use |
|---------|---------|-----|
| `fastify` | ^5.6.1 | Web framework |
| `@fastify/view` | ^11.1.0 | Nunjucks templating |
| `@fastify/csrf-protection` | ^7.1.0 | CSRF tokens (admin) |
| `@fastify/rate-limit` | ^10.3.0 | Rate-limiting (5/15min) |
| `@fastify/cookie` | ^11.0.2 | Signed cookies |
| `drizzle-orm` | ^0.44.6 | ORM + migrations |
| `pg` | ^8.16.3 | Postgres client (pool size 10) |
| `pg-query-stream` | ^4.10.3 | Streaming query (CSV) |
| `bcryptjs` | ^3.0.2 | Password hashing (cost 12) |
| `zod` | ^4.1.12 | Runtime validation |
| `sanitize-html` | ^2.17.0 | HTML whitelist sanitizer |
| `node-cron` | ^4.2.1 | Cron scheduler |
| `octokit` | ^5.0.4 | GitHub API client |
| `nunjucks` | ^3.2.4 | Template engine |
| `tailwindcss` | ^3.4.18 | CSS framework (build-time) |

## Build & Runtime Commands

```bash
# Development
npm install
npm run dev              # Hot-reload via tsx watch

# Production
npm run build            # Compile TS + build CSS
npm start                # node dist/index.js

# Database
npm run db:generate      # Generate migrations from schema
npm run db:migrate       # Apply migrations (called by bootstrap)
npm run bootstrap        # Seed idempotently
npm run integrity-check  # Verify schema + admin

# Docker
docker compose up -d --build         # Full stack
docker compose logs -f landingpage   # App logs
```

## Testing Smoke Tests (Manual v1)

- `GET /` → landing page renders (dev via tsx, prod via npm start).
- `GET /api/health` → `{status: "ok", ...}`.
- `POST /api/leads` → form submission persists.
- `GET /admin/login` → form. Login with admin credentials.
- `GET /repos` → repo catalog from DB.

Integration tests deferred to v2.

## Environment Variables

See `.env.production.example`:
- `POSTGRES_PASSWORD` — DB password.
- `SESSION_SECRET` — Cookie signing (32+ hex bytes).
- `ADMIN_PASSWORD_HASH` — bcryptjs hash (generated locally).
- `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` — Cloudflare anti-spam.
- `GITHUB_TOKEN` — Public repo read access.
- `PUBLIC_URL` — Canonical domain.
- `TRUST_PROXY` — Cloudflare CIDR list.

## Deployment Paths

- **Code:** `/opt/tonytechlab/landingpage/` (git clone).
- **DB:** `landingpage-db` container, volume `landingpage-pgdata`.
- **Backups:** `/opt/tonytechlab/backups/landingpage/` (14-day rotation) + `/opt/tonytechlab/backups/landingpage/archive/` (permanent monthly).
- **App port:** `:3000` (internal `tony-net`), routed via Cloudflare Tunnel.
- **Healthcheck:** `GET /api/health`.

## Scaling Notes (Post-v1)

- **Single-replica:** in-process brute-force throttle + CSV cursor. Add Redis for multi-replica.
- **Cron:** advisory lock safe cross-replica (already implemented).
- **Sessions:** signed cookie safe (no DB session table).
- **Database:** dedicated `landingpage-db` container; no shared Postgres.

## Security Mitigations (All Red Team Findings Applied)

See `docs/code-standards.md` and `docs/system-architecture.md` for full pattern details:
- **Red Team #1:** trustProxy CIDR list + CF Tunnel eliminates spoof vector.
- **Red Team #2:** INSERT...ON CONFLICT prevents seed clobber.
- **Red Team #6:** Write-time HTML sanitizer (no render-time).
- **Red Team #7:** Signed cookie + password_version bumps invalidate all sessions on password change.
- **Red Team #8:** CSRF token scoped to admin routes; public routes use honeypot + Turnstile.
- **Red Team #9:** Postgres advisory lock ensures single cron replica.
- **Red Team #14:** No Postgres sessions table; signed cookie only.
- **Red Team #15:** QueryStream cursor (no OOM).

Refer to `system-architecture.md` § Security Considerations for full list.
