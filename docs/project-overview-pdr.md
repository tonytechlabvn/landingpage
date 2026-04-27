# Project Overview & Product Development Requirements

## Project Summary

**Vibe Coding Landing Page Backend + CMS**

A production-grade backend for the existing static `landing-page.html` (Vibe Coding course). Adds dynamic content editing (CMS), lead registration, live statistics counters, and GitHub repo catalog. Single-admin interface. Deployed on VPS behind Cloudflare Tunnel.

**Status:** v1.0 complete (all 7 phases shipped).

## Goals & Audience

### Goals
1. Enable course owner to edit hero headline, pricing, schedule, FAQ, testimonials without redeploying.
2. Capture visitor registrations (name, email, phone) for course enrollment.
3. Display live counters (seats remaining, course graduates, etc.).
4. Maintain curated GitHub repo catalog, auto-sync hourly from GitHub API.
5. Secure single-admin dashboard accessible at `/admin/*` (HTMX, no SPA build step).

### Audience
- **Primary:** Vietnamese course owner (non-technical, low volume).
- **Secondary:** Future English-language course expansion (same backend, different content defaults).

## Functional Requirements

### Public Surface
| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/` | GET | Render landing page (Nunjucks + dynamic content blocks from DB). |
| `/repos` | GET | Repo catalog (list view, data from Postgres). |
| `/api/health` | GET | Health check (status, timestamp, version). |
| `/api/stats` | GET | Live counters (leads_count, repos_count, etc.). |
| `/api/leads` | POST | Form submission (honeypot + Turnstile + rate-limit + DB insert). |

### Admin Surface
| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/admin/login` | GET/POST | Login form (username + password). |
| `/admin` | GET | Dashboard (protected, overview links). |
| `/admin/content` | GET/POST | Edit content blocks (hero, pricing, FAQ, etc.). |
| `/admin/leads` | GET | View leads list, CSV export button. |
| `/admin/leads/csv` | GET | Streaming CSV download (no OOM). |
| `/admin/stats` | GET/POST | Edit counter values (seats, graduates, etc.). |
| `/admin/repos` | GET/POST | View repos, trigger one-shot sync. |
| `/admin/account` | GET/POST | Change admin password (bumps password_version). |
| `/admin/logout` | POST | Clear session cookie. |

### Database
- **Tables:** admin_users, content_blocks, leads, stats, repos, audit_events.
- **Constraints:** content sanitized at write-time; seeds idempotent (INSERT...ON CONFLICT).
- **Audit:** all admin actions logged to audit_events.

### Jobs
- **Repo sync:** node-cron hourly trigger → Octokit fetch → Postgres upsert (with advisory lock for cross-replica safety).

## Non-Functional Requirements

### Performance
- Page load: < 1s (static assets cached at CDN, dynamic content Cache-Control header only).
- API response: < 200ms (p95).
- CSV export: constant memory (QueryStream cursor, no OFFSET OOM).
- DB connection pool: 10 (pg driver).

### Availability
- Uptime: 99.5% (monitored via Kuma).
- Graceful degradation: if GitHub API blips, show cached repos (synced_at timestamp in UI).
- Backup: nightly at 03:00 UTC, 14-day daily rotation + permanent monthly archive.
- Restore-test: weekly Sunday 04:00 UTC (catch silent backup failures).

### Security
- **Auth:** bcryptjs cost 12 + brute-force throttle (5 failed per 15 min/IP).
- **Encryption:** TLS at Cloudflare edge + encrypted tunnel hop to origin.
- **XSS mitigation:** write-time HTML sanitizer (no render-time `| safe`).
- **CSRF:** token on admin forms, signed-cookie-tied.
- **Secrets:** rotatable via `.env` (SESSION_SECRET, ADMIN_PASSWORD_HASH, GITHUB_TOKEN).
- **Audit:** all admin actions logged (actor, action, resource_id, timestamp).
- **No MFA v1:** acceptable for single admin; defer post-launch (documented risk).

### Maintainability
- **Code:** TypeScript strict mode, Zod validation, kebab-case modular files.
- **Migrations:** Drizzle forward-only, one-shot service (never crash-loop re-runs).
- **Backups:** shell script with pipefail + integrity check, monthly archive outside rotation.
- **Runbook:** `/docs/deployment-runbook.md` (first-time setup, routine deploy, rollback, restore).

## Technical Architecture

### Stack
- **Runtime:** Node.js 20 + TypeScript 5.9.
- **Framework:** Fastify 5 (schema-driven, production-ready).
- **Database:** PostgreSQL 16 (dedicated `landingpage-db` container).
- **ORM:** Drizzle ORM (typed, lightweight).
- **Templating:** Nunjucks (server-render, preserves static design).
- **Styling:** Tailwind CSS (build-time, no CDN runtime dependency).
- **Auth:** bcryptjs + signed-cookie sessions (no DB sessions table).
- **Anti-spam:** Cloudflare Turnstile + honeypot + rate-limit.
- **Cron:** node-cron + Postgres advisory lock (distributed-safe).

### Deployment
- **Container:** Docker Compose at `/opt/tonytechlab/landingpage/docker-compose.yml`.
- **Networking:** internal `tony-net` bridge (no public port exposure).
- **Ingress:** Cloudflare Tunnel (outbound-initiated, zero-trust).
- **Origin firewall:** UFW deny inbound except SSH (trustProxy-spoof impossible).
- **DNS:** CNAME `vibecoding` → `<tunnel-id>.cfargotunnel.com` (proxy ON).
- **Subdomain:** `https://vibecoding.tonytechlab.com`.

### Data Flow
1. Visitor loads `/` → Fastify renders Nunjucks template with live content_blocks from DB.
2. Visitor submits lead form → honeypot filter → rate-limit check → Turnstile challenge → Zod validation → DB insert.
3. Admin logs in → signed cookie created (holds username + password_version).
4. Admin edits content → CSRF token verified → HTML sanitized at write-time → DB update.
5. Cron job every 60 min → acquire advisory lock → fetch repos from GitHub → upsert to DB (INSERT...ON CONFLICT).

## Data Models

### admin_users
```
username (PK): text
password_hash: text (bcryptjs, cost 12)
password_version: int (bumped on password change, invalidates all old cookies)
created_at: timestamp
```

### content_blocks
```
key (PK): text ("hero_headline", "pricing_text", etc.)
value: text (HTML, sanitized at write-time)
updated_at: timestamp
```

### leads
```
id (PK): uuid
name: text
email: text (indexed)
phone: text (nullable, normalized)
ip: inet (source IP, per trustProxy)
tags: text[] (future expansion)
created_at: timestamp (indexed)
```

### stats
```
key (PK): text ("seats_remaining", "graduates", etc.)
value: int
updated_at: timestamp
```

### repos
```
id (PK): uuid
owner: text
name: text
url: text
stars: int
description: text (nullable)
archived: bool
synced_at: timestamp (indexed)
created_at: timestamp
```

### audit_events
```
id (PK): uuid
actor: text (admin username)
action: text ("content_updated", "lead_exported", etc.)
resource_id: text (nullable, e.g., content block key)
details: jsonb (nullable, change details)
created_at: timestamp (indexed)
```

## Known Limitations & Deferred Features

### Limitations (Acceptable v1)
- **Single-replica:** brute-force throttle + CSV cursor not distributed (add Redis for scale).
- **No MFA:** acceptable for single admin; document as known risk, revisit if account expands.
- **Hourly sync only:** GitHub repo list updates once per hour (webhook integration deferred).
- **CDN dependency:** HTMX + FontAwesome from cdnjs (graceful degradation if CDN blips).
- **No API versioning:** public `/api/leads` + `/api/stats` unversioned (break on schema change).

### Deferred Features (Post-v1)
- **MFA** (TOTP or hardware keys).
- **Email notifications** (lead alerts, backup failures).
- **Redis caching** (multi-replica scale, distributed brute-force throttle).
- **Webhook GitHub sync** (real-time repo updates instead of hourly cron).
- **API versioning** (e.g., `/api/v2/leads`).
- **Localization** (i18n, multiple language support).
- **Content scheduling** (publish date/time for posts).
- **Two-way content sync** (e.g., fetch testimonials from external CMS).

## Hosting & Operations

### VPS Specifications
- **Host:** Ubuntu 24.04 LTS.
- **Docker:** 29.1.3 / Compose v5.0.0.
- **Location:** `/opt/tonytechlab/landingpage/`.
- **Subdomain:** `vibecoding.tonytechlab.com`.
- **Public URL:** `https://vibecoding.tonytechlab.com`.

### Backup Strategy
- **Frequency:** Nightly 03:00 UTC.
- **Retention:** 14 daily backups (rotated).
- **Archive:** Permanent monthly copy (first day of month) at `/opt/tonytechlab/backups/landingpage/archive/`.
- **Restore test:** Weekly Sunday 04:00 UTC (validates backup integrity).
- **Restore time objective (RTO):** < 5 minutes (restore from backup + app restart).
- **Recovery point objective (RPO):** < 24 hours (nightly backup).

### Monitoring
- **Health check:** `/api/health` polled every 60s (Kuma).
- **Alerts:** 2 consecutive failures trigger notification.
- **Logs:** JSON format (pino), max-size 5m, max-file 2 (Docker json-file driver).

### Admin Contact
- **Email:** tony.nguyen@tonytechlab.com.
- **Access:** SSH to VPS, then `docker compose logs -f landingpage`.

## Red Team Findings (All Applied)

15 findings reviewed; all accepted and applied:

| # | Finding | Severity | Applied |
|---|---------|----------|---------|
| 1 | trustProxy hop count (IP spoof + brute-force bypass) | Critical | CIDR whitelist (no `1`) + CF Tunnel eliminates spoof |
| 2 | Seed UPSERT clobbers admin edits on restart | Critical | INSERT...ON CONFLICT (never UPSERT) |
| 3 | Entrypoint `\|\| true` masks seed failures | Critical | `set -eu`, no `|| true` |
| 4 | Backup script missing pipefail / rotation integrity | Critical | Shell pipefail + monthly archive outside rotation |
| 5 | Schema mutation by parallel phases | Critical | Phase dates lock execution order |
| 6 | Stored-XSS via content blocks (no sanitizer) | High | Write-time `sanitize-html` whitelist |
| 7 | Session fixation + password change doesn't invalidate | High | `password_version` column, bump on change |
| 8 | CSRF scoping ambiguous, sameSite=lax weak | High | Scope encapsulation on `/admin/*`, sameSite=strict |
| 9 | In-process cron lock not durable | High | Postgres advisory lock (cross-replica safe) |
| 10 | Render cache stale on stats updates | High | No render cache; Cache-Control header only |
| 11 | Honeypot `.optional()` lets bots skip | High | Zod schema enforces presence check |
| 12 | Migrations re-run every restart | High | One-shot `landingpage-migrate` service |
| 13 | Tailwind CDN production runtime dependency | High | Build-time CSS (no CDN runtime dep) |
| 14 | Postgres-backed sessions over-engineered | High | Signed cookie only, no DB sessions table |
| 15 | CSV export claims streaming but no cursor OOM | High | QueryStream cursor (constant memory) |

See `docs/code-standards.md` § Red Team Findings Applied for pattern details.

## Success Criteria (v1.0 Shipped)

✅ Admin logs in at `/admin`, edits hero headline / pricing / schedule / FAQ / testimonials, changes live on landing page.
✅ Visitor submits form → row persists in `leads` table → admin sees in `/admin/leads`.
✅ Counters (seats, graduates) reflect current `stats` table values on landing page.
✅ `/repos` displays GitHub repos, refreshed hourly from API.
✅ Stack runs via `docker compose up -d --build`, accessible behind Cloudflare, no public ports exposed.
✅ Single compose file at `/opt/tonytechlab/landingpage/docker-compose.yml` (per-project pattern, not shared).

## Next Steps

1. **Ongoing:** Weekly backup restore-test + monitor Kuma alerts.
2. **Post-v1:** Evaluate MFA, Redis, webhook GitHub sync based on traffic + risk.
3. **Expansion:** If second course launches, duplicate backend (same code, different `ADMIN_USERNAME` + content defaults).

## References

- **Architecture:** `docs/system-architecture.md`
- **Code standards:** `docs/code-standards.md`
- **Codebase map:** `docs/codebase-summary.md`
- **Deployment runbook:** `docs/deployment-runbook.md`
- **Implementation plan:** `plans/260426-1909-landing-page-backend-cms/plan.md` + 7 phase files
- **VPS inspection:** `plans/260426-1909-landing-page-backend-cms/reports/vps-inspection-260426.md`
