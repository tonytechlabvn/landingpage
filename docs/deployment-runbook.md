# Deployment Runbook — `vibecoding.tonytechlab.com`

VPS: `srv1141069` (Ubuntu 24.04). Deploy root: `/opt/tonytechlab/landingpage/`. Reverse proxy: **Cloudflare Tunnel** (`ops-tunnel.tonytechlab.com`). Network: external `tony-net`.

> Sensitive values (SSH creds, hashes) are NOT in this file. See `~/.claude/projects/-Users-tonynguyen-Documents-landingpage/memory/deployment_server.md`.

---

## 1. First-time setup

### 1.1 DNS / Cloudflare Tunnel
1. Cloudflare → DNS → add **CNAME** `vibecoding` → `<tunnel-id>.cfargotunnel.com` (proxy ON, orange).
2. Cloudflare → Zero Trust → Networks → Tunnels → `ops-tunnel` → Public Hostnames → add:
   - Subdomain: `vibecoding`
   - Domain: `tonytechlab.com`
   - Service: `http://vibecoding.tonytechlab.com:3000`  *(matches container_name on `tony-net`)*
3. Save. Tunnel auto-routes; no labels in compose.

### 1.2 SSH + clone
```sh
ssh root@<vps>
mkdir -p /opt/tonytechlab/landingpage
cd /opt/tonytechlab/landingpage
git clone <repo-url> .       # OR rsync the project
```

### 1.3 .env.production (chmod 600)
Copy `.env.production.example` → `.env.production`, fill every value. Generate secrets:
```sh
openssl rand -hex 32                                   # SESSION_SECRET, POSTGRES_PASSWORD
node -e "console.log(require('bcryptjs').hashSync('your-strong-password', 12))"   # ADMIN_PASSWORD_HASH
```

**CRITICAL — escape `$` in `ADMIN_PASSWORD_HASH`:** Docker Compose v2's `env_file` interpolates `$VAR` references in values. A bcrypt hash starts with `$2b$12$...` — the `$2`, `$12`, `$<salt>` chunks would be silently expanded to empty, corrupting the hash. **Double every `$` to `$$`** before saving:

```
# raw:    $2b$12$jjlmadAV.s2Lu9scvz2fvOej5J...
# saved:  $$2b$$12$$jjlmadAV.s2Lu9scvz2fvOej5J...
```

Inside the container the value gets de-escaped back to a single `$`, matching what bcrypt expects. The same applies to **any** value containing literal `$` (rare otherwise — POSTGRES_PASSWORD/SESSION_SECRET from `openssl rand -hex` are hex only).

Also add a fully-formed `DATABASE_URL` line (we don't use Compose `${VAR}` interpolation to construct it, to avoid the same bug):
```
DATABASE_URL=postgresql://landingpage:<POSTGRES_PASSWORD>@landingpage-db:5432/landingpage
```

```sh
chmod 600 .env.production
chown root:root .env.production
# DO NOT symlink .env → .env.production. Compose's project-level .env
# parser also interpolates $-references; the env_file: directive in
# docker-compose.yml loads .env.production directly without that risk
# (when escaped as above).
```

### 1.4 Backups dir
```sh
mkdir -p /opt/tonytechlab/backups/landingpage/archive
```

### 1.5 Origin firewall (Red Team #1)
Cloudflare Tunnel uses outbound-initiated connections — **no inbound public ports needed**. Confirm UFW closes everything except SSH:
```sh
ufw status verbose             # default deny incoming, allow ssh
ufw default deny incoming
ufw allow 22/tcp
ufw enable
```
This eliminates the trustProxy-spoof attack vector entirely (no path from internet → 3000 except via Tunnel).

### 1.6 Bring up
```sh
cd /opt/tonytechlab/landingpage
docker compose up -d --build
docker compose logs -f landingpage
```
Expect: `[entrypoint] bootstrap...` → `integrity check ok` → `Server listening at http://0.0.0.0:3000`.

### 1.7 Verify
- `curl -fsS https://vibecoding.tonytechlab.com/api/health` → `{ "status": "ok", ... }`
- Browser: `https://vibecoding.tonytechlab.com/` → landing page renders.
- Browser: `/admin/login` → form. Log in with `ADMIN_USERNAME` + the password you hashed.

### 1.8 Cron — backup + restore-test
Add to host root crontab (`crontab -e`):
```cron
# nightly backup at 03:00 UTC
0 3 * * * /opt/tonytechlab/landingpage/server/scripts/backup-db.sh >> /var/log/landingpage-backup.log 2>&1

# weekly restore-test, Sunday 04:00 UTC
0 4 * * 0 /opt/tonytechlab/landingpage/server/scripts/restore-test.sh >> /var/log/landingpage-backup.log 2>&1
```
Trigger once manually to seed `latest.sql.gz`:
```sh
BACKUP_ALERT_URL=$(grep ^BACKUP_ALERT_URL /opt/tonytechlab/landingpage/.env.production | cut -d= -f2-) \
  /opt/tonytechlab/landingpage/server/scripts/backup-db.sh
```

### 1.9 Uptime monitoring (Kuma)
Add a `kuma.tonytechlab.com` HTTP monitor for `https://vibecoding.tonytechlab.com/api/health` — 60s interval, alert on 2 consecutive failures.

---

## 2. Routine deploy
```sh
cd /opt/tonytechlab/landingpage
git pull --ff-only
docker compose up -d --build landingpage-migrate landingpage
docker compose logs --tail 50 -f landingpage
```
- `landingpage-migrate` runs once (`restart: "no"`), exits 0 on clean migrate, then app starts.
- App `depends_on` `service_completed_successfully` for migrate — if migrate fails, app never starts (loud).
- Healthcheck flips to `healthy` within ~30s.

The shared `/opt/tonytechlab/deploy.sh` script also works: `deploy.sh landingpage` (auto-pulls + rebuilds + waits for `/api/health`).

---

## 3. Rollback
```sh
cd /opt/tonytechlab/landingpage
git log --oneline -10
git checkout <previous-good-sha>
docker compose up -d --build landingpage
```
**Schema rollbacks:** Drizzle migrations are forward-only. If a destructive migration shipped, restore from backup (§4) and revert code in lockstep.

---

## 4. Restore from backup
```sh
# 1. Stop the app (DB stays up)
docker compose stop landingpage

# 2. Drop + recreate the DB
docker exec -it landingpage-db psql -U landingpage -d postgres \
  -c "DROP DATABASE landingpage; CREATE DATABASE landingpage;"

# 3. Restore (pick the file)
gunzip -c /opt/tonytechlab/backups/landingpage/landingpage-YYYYMMDD-HHMMSS.sql.gz \
  | docker exec -i landingpage-db psql -U landingpage -d landingpage

# 4. Restart app
docker compose up -d landingpage
```

---

## 5. Rotate admin password
**Preferred:** log into `/admin/account`, change password. The `password_version` bumps automatically and every signed cookie immediately invalidates (Red Team #7) — including the current session. Re-login required.

**Emergency (forgot password):** generate a new bcrypt hash locally, edit `.env.production`'s `ADMIN_PASSWORD_HASH`, then run:
```sh
docker exec -it landingpage-db psql -U landingpage -d landingpage \
  -c "DELETE FROM admin_users WHERE username='admin';"
docker compose restart landingpage   # bootstrap re-seeds with new hash
```

---

## 6. Rotate `SESSION_SECRET` (mass-revoke all sessions)
1. Generate new secret: `openssl rand -hex 32`.
2. Edit `.env.production`.
3. `docker compose restart landingpage`.
All cookies become invalid; users must re-login.

---

## 7. Migration policy
- **Expand-then-contract.** Never destructive in a single deploy.
- A reversible migration ships with a paired down-migration committed *before* deploy (in case of rollback).
- The one-shot `landingpage-migrate` service runs migrations **once** per deploy, separate from the app container — a crash-loop never re-runs migrations (Red Team #12).

---

## 8. trustProxy verification (Red Team #1)
After deploy, tail logs for the first 10 minutes and confirm `request.ip` is the visitor's real IP, NOT the Cloudflare/proxy IP:
```sh
docker compose logs landingpage | grep '"remoteAddress"'
```
Cross-check against your own IP via `curl ifconfig.me` from a known client.

If `remoteAddress` shows internal IPs only, the `TRUST_PROXY` env in `.env.production` is wrong. Refresh from <https://www.cloudflare.com/ips/>.

---

## 9. Common ops
```sh
# Logs
docker compose logs -f landingpage
docker compose logs --tail 100 landingpage-db

# DB shell
docker exec -it landingpage-db psql -U landingpage -d landingpage

# Force a one-off repo sync (admin UI button OR via psql)
# (Use admin UI /admin/repos → "Resync" per-row.)

# Restart just the app
docker compose restart landingpage

# Tear down (preserves DB volume)
docker compose down

# Tear down + WIPE DB (dangerous)
docker compose down -v
```

---

## 10. Known risks (deferred mitigations)
- **MFA deferred** (Validation Session 1). Single-admin v1; revisit if traffic / risk grows. Optional Cloudflare Access in front of `/admin/*` is a one-toggle stop-gap.
- **CDN dependency for HTMX + FontAwesome** — both pinned via cdnjs. If cdnjs blips, `/admin` and the public icon render degrade gracefully (functionality intact, icons absent).
- **In-process brute-force throttle + CSV export quota** — single-replica. If/when we scale to ≥2 app replicas, move both to Redis (the `redis.tonytechlab.com` shared service is already on `tony-net`).
- **Cron jobs in-process** (node-cron + Postgres advisory lock) — also single-replica safe; advisory lock makes it correct cross-replica too if we ever scale.
