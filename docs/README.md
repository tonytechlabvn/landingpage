# Documentation Index

Canonical documentation for the Vibe Coding backend (Node.js 20 + TypeScript + Fastify 5 + Postgres 16).

## Quick Links

| Document | Purpose | Audience |
|----------|---------|----------|
| [Project Overview & PDR](./project-overview-pdr.md) | Goals, requirements, success criteria, known limitations | Product managers, stakeholders |
| [System Architecture](./system-architecture.md) | Stack diagram, component map, data flow, security mitigations | Architects, backend developers |
| [Code Standards](./code-standards.md) | Coding conventions, patterns, Red Team findings applied | Developers |
| [Codebase Summary](./codebase-summary.md) | File structure, key modules, dependencies, quick reference | All developers |
| [Deployment Runbook](./deployment-runbook.md) | First-time setup, routine deploy, rollback, restore, ops tasks | DevOps, on-call |

## Key Facts

- **Status:** v1.0 shipped (all 7 phases complete).
- **Public URL:** https://vibecoding.tonytechlab.com
- **Admin Email:** tony.nguyen@tonytechlab.com
- **Deployment:** Docker Compose at `/opt/tonytechlab/landingpage/`
- **Backup:** Nightly 03:00 UTC, 14-day rotation + permanent monthly archive.
- **Monitoring:** Kuma health check every 60s on `/api/health`.

## For First-Time Readers

1. **What is this?** → Start with [Project Overview & PDR](./project-overview-pdr.md) (3 min read).
2. **How does it work?** → [System Architecture](./system-architecture.md) (5 min read).
3. **How do I deploy it?** → [Deployment Runbook](./deployment-runbook.md) (10 min read).
4. **Where's the code?** → [Codebase Summary](./codebase-summary.md) (5 min read).
5. **What rules do I follow?** → [Code Standards](./code-standards.md) (10 min read).

## All 15 Red Team Findings Applied

Security and reliability hardened per critical review:

- ✅ **#1:** trustProxy CIDR whitelist (no IP spoof via CF Tunnel).
- ✅ **#2:** Seed idempotency (INSERT...ON CONFLICT, never UPSERT).
- ✅ **#3:** Entrypoint robustness (set -eu, no masked failures).
- ✅ **#4:** Backup integrity (pipefail, monthly archive outside rotation).
- ✅ **#5:** Schema collision avoidance (phase lock order).
- ✅ **#6:** Stored-XSS mitigation (write-time HTML sanitizer).
- ✅ **#7:** Session fixation prevention (password_version invalidates cookies).
- ✅ **#8:** CSRF + sameSite scoping (encapsulated to admin routes).
- ✅ **#9:** Cron durability (Postgres advisory lock).
- ✅ **#10:** Cache staleness (no render cache, Cache-Control header only).
- ✅ **#11:** Honeypot logic (Zod enforces, bots can't skip).
- ✅ **#12:** Migration replay prevention (one-shot service).
- ✅ **#13:** Tailwind self-hosting (no CDN runtime dependency).
- ✅ **#14:** Session simplification (signed cookie, no DB table).
- ✅ **#15:** CSV streaming (QueryStream cursor, no OOM).

See [Code Standards](./code-standards.md) § Red Team Findings Applied for pattern details.

## Support & Escalation

- **Emergency:** Contact tony.nguyen@tonytechlab.com.
- **Non-emergency:** Check [Deployment Runbook](./deployment-runbook.md) § 10. Common ops.
- **Bugs:** File in project issue tracker with error logs from `docker compose logs landingpage`.
