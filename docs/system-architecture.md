# System Architecture

Single-admin CMS backend for static landing page (Vibe Coding course). Fastify + Postgres + Node.js 20 (TypeScript). Public surface: landing page renderer, lead registration, repo catalog. Admin surface: HTMX-powered dashboard for content edits, lead management, stats. Hourly GitHub sync via node-cron + advisory lock.

## Stack Diagram

```
┌─────────────────────────────────────────────────────────┐
│                  User / Admin Browser                    │
└──────────────────────┬──────────────────────────────────┘
                       │ HTTPS
                       │
┌──────────────────────▼──────────────────────────────────┐
│  Cloudflare Tunnel (ops-tunnel.tonytechlab.com)         │
│  ├─ TLS termination at edge                             │
│  └─ Outbound-initiated to origin (no inbound ports)     │
└──────────────────────┬──────────────────────────────────┘
                       │ HTTP
                       │ (encrypted hop to origin)
┌──────────────────────▼──────────────────────────────────┐
│  tony-net (Docker external bridge)                      │
└──────────────────────┬──────────────────────────────────┘
         ┌─────────────┼──────────────────┐
         │             │                  │
    ┌────▼────┐ ┌─────▼──────┐ ┌─────────▼──────┐
    │Fastify  │ │Postgres 16 │ │node-cron       │
    │:3000    │ │:5432       │ │(hourly sync)   │
    │───────  │ │─────────── │ │───────────────┘
    │Routes  │ │Tables:     │
    │Plugins │ │├─admin_    │
    │Services│ │  users     │
    │        │ │├─content_  │
    │        │ │  blocks    │
    │        │ │├─leads     │
    │        │ │├─stats     │
    │        │ │├─repos     │
    │        │ │├─audit_    │
    │        │ │  events    │
    └────────┘ └───────────┘
```

## Network & Deployment

- **Container orchestration:** Docker Compose at `/opt/tonytechlab/landingpage/docker-compose.yml`.
- **App container:** `vibecoding.tonytechlab.com` (listens on `:3000` inside `tony-net`).
- **DB container:** `landingpage-db` (Postgres 16, named volume `landingpage-pgdata`).
- **Migrations:** separate `landingpage-migrate` one-shot service (runs before app starts).
- **Volumes:** 
  - `/opt/tonytechlab/landingpage/` — codebase, scripts.
  - `/opt/tonytechlab/backups/landingpage/` — 14-day daily rotation.
  - `/opt/tonytechlab/backups/landingpage/archive/` — permanent monthly archives.
- **Firewall:** UFW denies inbound except SSH; CF Tunnel is sole ingress (outbound-initiated, eliminates trustProxy-spoof vector).

## Component Map

### Routes

#### Public (no auth, no CSRF)
- `GET /` — Landing page (Nunjucks render, content_blocks merged over defaults).
- `GET /api/health` — Health check (JSON `{status, timestamp, version}`).
- `GET /api/stats` — Live counters (`leads_count`, `repos_count`, etc.; Cache-Control header).
- `POST /api/leads` — Form submission (honeypot + rate-limit 5/15min/IP + Turnstile + Zod + DB insert).
- `GET /repos` — Repo catalog (Nunjucks render, read from repos table).

#### Admin (auth + scope-encapsulated CSRF)
- `GET /admin/login` — Login form (no auth needed, honeypot field).
- `POST /admin/login` — Auth (verify password hash + bcrypt, set signed cookie).
- `GET /admin` — Dashboard (protected, 302-redirects unauthenticated).
- `GET /admin/content` — Content editor grid (HTMX rows).
- `POST /admin/content/:blockId` — Update block (CSRF + auth + HTML sanitizer at write-time).
- `GET /admin/leads` — Lead list (CSV export button triggers streaming).
- `GET /admin/leads/csv` — CSV stream (QueryStream cursor, no OOM).
- `GET /admin/stats` — Counters editor.
- `GET /admin/repos` — Repo list, resync buttons.
- `POST /admin/repos/:repoId/sync` — Trigger one-shot sync.
- `GET /admin/account` — Password change form.
- `POST /admin/account/password` — Change password (bcrypt + bump `password_version`).
- `POST /admin/logout` — Clear cookie.

### Database Tables

| Table | Purpose |
|-------|---------|
| `admin_users` | Single admin row. `username`, `password_hash`, `password_version` (for mass-revocation). |
| `content_blocks` | Editable text: hero headline, pricing, schedule, FAQ, testimonials, etc. HTML-bearing fields sanitized at **write time**. |
| `leads` | Form submissions: name, email, phone (normalized), ip, created_at, tags. |
| `stats` | Counter rows: `key` (e.g., "seats_remaining"), `value`. Read-heavy, Cache-Control only (no render cache). |
| `repos` | GitHub repos: owner, name, url, stars, description, synced_at, archived, visibility. Upserted hourly. |
| `audit_events` | Admin action log: actor, action, resource_id, details, created_at. |

### Services

- **content-defaults.ts** — Baked-in defaults (fallback if content_blocks row missing). Used at render and schema validation.
- **content-service.ts** — Load content blocks from DB, merge over defaults, sanitize at write-time.
- **leads-csv-stream.ts** — QueryStream export (no `SELECT * OFFSET X LIMIT Y` OOM).
- **html-sanitizer.ts** — `sanitize-html` wrapper (whitelist: `<p>`, `<strong>`, `<em>`, etc.; no `<script>`, `<iframe>`).
- **turnstile-verifier.ts** — POST to Cloudflare API, verify token, return `success` bool.
- **github-client.ts** — Octokit instance, fetch repos by owner, upsert to DB.

### Jobs & Cron

- **cron-runner.ts** — `node-cron` schedule string parser, runs at specified interval.
- **sync-repos-job.ts** — GitHub Octokit fetch + Postgres upsert. Acquires advisory lock (PG `SELECT pg_advisory_lock(...)`) to prevent cross-replica collisions.

### Plugins

- **views.ts** — `@fastify/view` + Nunjucks (templates in `src/views/` directory).
- **auth-plugin.ts** — Fastify plugin: signed-cookie session validation, scope encapsulation, `request.user` decorator.

### Middleware & Rate-Limiting

- **@fastify/rate-limit** — Public routes: 5 leads per IP per 15 minutes.
- **@fastify/csrf-protection** — Admin routes: CSRF token in form, validated per request.
- **Honeypot field** — Both `/api/leads` and `/admin/login` have a fake `website` field (CSS-hidden, bots fill it → reject).

## Auth Model

- **No MFA** (v1 acceptable for single admin; deferred post-launch per Validation Session 1).
- **Signed cookie sessions** (Red Team #14): no Postgres sessions table. Cookie holds `{username, passwordVersion}`, signed with `SESSION_SECRET`. On password change, `password_version` bumps; stale cookies fail validation.
- **Brute-force throttle** — In-process (single-replica safe for v1). Fastify rate-limit plugin, 5 failed login attempts per IP per 15 min → 429 response.
- **Password storage** — bcryptjs, cost factor 12.
- **Mass revocation** — Bump `SESSION_SECRET` in `.env` + restart app. All cookies immediately invalid.

## Content Render Pipeline

1. **Request to `GET /`** arrives.
2. **Load from DB:** `SELECT * FROM content_blocks` (or use defaults if row missing).
3. **HTML sanitize:** only at WRITE time (when admin POSTs), not at render.
4. **Merge over defaults:** admin-edited fields override baked-in defaults.
5. **Render Nunjucks template** (`base.njk` + `landing-page.njk` + partials) with merged data.
6. **Response:** public landing page with live content.

**No render-time cache.** Cache-Control headers sent to CDN (Cloudflare edge) instead.

## Anti-Spam Pipeline

1. **Honeypot field** (`website`) in form (CSS-hidden). If filled, reject immediately (bot signature).
2. **Too-fast detection** — If submission < 2 seconds after page load, reject (replay attack).
3. **Cloudflare Turnstile** — Client-side challenge token sent to `/api/leads`, verified with secret key against CF API.
4. **Zod schema validation** — Email format, phone length, required fields.
5. **Rate-limit** — 5 per IP per 15 minutes (via Fastify rate-limit plugin).
6. **DB insert** — Row persisted; auditable via admin lead list.

## Cron Flow (Repo Sync)

```
Every 60 minutes:
  1. node-cron trigger
  2. sync-repos-job.ts starts
  3. Acquire PG advisory lock (SELECT pg_advisory_lock(123456))
  4. If lock acquired:
       - Fetch repos from GitHub (Octokit)
       - For each repo: INSERT INTO repos ... ON CONFLICT DO NOTHING
       - Release advisory lock
  5. If lock held (another replica syncing):
       - Wait / skip (lock-wait timeout)
       - Log "sync already in progress"
```

Advisory lock makes cron safe cross-replica (if scaled later). Single-replica v1 always acquires lock.

## Security Considerations

- **Stored XSS** (Red Team #6) — Mitigated: HTML fields sanitized at write-time via `sanitize-html` whitelist.
- **Brute-force** (Red Team #1, #7) — Mitigated: Fastify rate-limit (5/15min/IP) + bcryptjs cost 12 + trustProxy CIDR-list (no spoof via CF Tunnel).
- **CSRF** (Red Team #8) — Mitigated: `@fastify/csrf-protection` on admin routes only; public routes use honeypot + Turnstile instead.
- **Session fixation** (Red Team #7, #14) — Mitigated: signed cookie + `password_version` in token payload. Password change bumps version → all old cookies invalid.
- **Cron collision** (Red Team #9) — Mitigated: Postgres advisory lock (durable, cross-replica-safe).
- **CSV OOM** (Red Team #15) — Mitigated: `pg-query-stream` cursor (no `OFFSET`, constant memory).
- **Seed idempotency** (Red Team #2) — Mitigated: `INSERT ... ON CONFLICT DO NOTHING` (bootstrap never clobbers admin edits).
- **Entrypoint robustness** (Red Team #3) — Mitigated: entrypoint uses `set -eu && ... || false` (no silent failures).
- **Backup integrity** (Red Team #4) — Mitigated: backup script pipefail-equivalent, verifies gunzip success, integrity-check script at startup.

## Known Limitations (Post-v1)

- **Single-replica** — in-process brute-force throttle + CSV cursor not distributed. Scale to ≥2 replicas → move to shared Redis (already on `tony-net`).
- **No MFA** — acceptable for single admin v1; defer to post-launch if risk profile changes.
- **CDN dependencies** — HTMX + FontAwesome loaded from cdnjs; if CDN blips, functionality intact (icons gracefully absent).
- **Hourly sync only** — GitHub repo list updates once per hour (cron interval). Real-time sync requires webhook (post-v1).
