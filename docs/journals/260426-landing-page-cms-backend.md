# Landing Page CMS Backend Shipped in One Session

**Date**: 2026-04-26 20:41
**Severity**: Medium
**Component**: Landing page backend + admin CMS
**Status**: Resolved (with deferred integration testing)

## What Happened

Shipped a complete production backend + CMS for the static landing-page.html in one 7-phase sprint. Node 20 + TypeScript, Fastify 5, Drizzle ORM + Postgres 16, Nunjucks templates, HTMX admin UI, bcryptjs + signed-cookie sessions, Cloudflare Turnstile anti-spam. All code builds, lints clean, smoke-tests pass locally under both dev (tsx) and prod bundle (npm start). Git-pushed to origin/main.

## The Brutal Truth

Shipped a lot of code in one session without running it against a real Postgres instance or exercising the full Docker Compose stack. Local Mac has neither Docker nor Postgres—schema validated only via `drizzle-kit generate`, migrations untested, bootstrap logic untested, cron + Turnstile integration untested. Feels like launching a car that passed the assembly line but hasn't hit the road yet. The VPS deploy will be the real test.

## Technical Details

- **Views path bug**: Originally used `__dirname` to locate Nunjucks templates. Broke under bundled prod—process.cwd() not set correctly in dist/. Fixed mid-phase by switching to `process.cwd()` with relative paths. Caught via smoke test before declaring victory.
- **Schema + seeds**: All 15 red-team findings applied (sessions table dropped, signed cookie + password_version for revocation, INSERT ON CONFLICT for idempotent seeds, advisory lock for cron, real pg-query-stream cursor for CSV export).
- **VPS convention mismatch**: Plan assumed shared reverse proxy (Caddy/Traefik). Inspection revealed Cloudflare Tunnel + per-project docker-compose.yml at /opt/tonytechlab/<project>/. Phase 07 adapted mid-stream.

## What We Tried

- Local Fastify server + HTML file serving: works fine.
- Delegated template rendering to subagents (14 landing-page partials, 6 admin templates): faster, fewer context switches.
- Smoke test via `npm start` + curl to localhost:3000: caught views path bug immediately.
- Could not test Postgres flow (no local instance), migrations (no local schema), or Turnstile (would need real credentials).

## Root Cause Analysis

Shipped a monolithic feature in one sprint without infrastructure parity. Mac dev env lacks Docker + Postgres, so integration surface was skipped. Mitigated via heavy local smoke testing and linting, but DB-layer correctness remains unvalidated. This is acceptable for a single-dev sprint (integration gates are cheap to add later), but risky if schema assumptions are wrong.

## Lessons Learned

- Phase scaffolding + task delegation scales for this volume.
- Smoke testing under *both* dev and prod builds is essential—caught a real bug.
- Without local infrastructure, lean hard on static analysis (schema generate, linting, type checks).
- Cwd-relative paths break under bundling; always test prod build locally before claiming done.

## Next Steps

1. First VPS deploy: run `landingpage-migrate` service, validate schema creation, test bootstrap seeds.
2. Integration test: hit /health, POST a contact form, verify Turnstile validation, check cron logs.
3. Fix duplicate `id="register-cta"` → class (noted in subagent reports; no functional impact).
4. Monitor initial Cloudflare Tunnel + Turnstile event flow on prod.
