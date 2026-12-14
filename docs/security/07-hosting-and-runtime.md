# 07: Hosting and runtime requirements

Requirements any host must meet before Lexojmë! runs anywhere but a developer's machine.
Provider-neutral. **Today:** local only (`docker compose up`, SPEC-API §6); where to host is Q1
in doc 15. The full gate is the [go-live checklist](checklists/go-live-checklist.md).

## 1. Requirements (MUST)

| ID | Requirement | How verified | Today |
|---|---|---|---|
| H1 | Database not reachable from the internet or the local network | External port scan (`nmap`) from another network | ✘ `5433` published |
| H2 | TLS 1.2+ for every browser connection; HTTP only redirects | SSL Labs test; config review | ✘ |
| H3 | Secrets injected at runtime from `.env` (mode `600`) or a secret store, not in images | Image scan; `docker history` | ✅ |
| H4 | Admin access (SSH, provider console) only with MFA and named accounts | Access review | — no host |
| H5 | Containers run hardened (doc 06 §5) | `docker inspect` review | ✘ |
| H6 | Backups daily, encrypted, restored in a test (§4) | Restore log with date | ✘ |
| H7 | Data stored in the EU or a country the school approves (doc 10) | Provider contract | — |
| H8 | Health checked from outside every 5 min; alert reaches a person | Monitoring config; test alert | ✘ |

## 2. Host-level baseline (if we run the server)

- CIS benchmark for the OS as a baseline; only Docker and SSH installed.
- SSH with keys only; no password or root login; limited to known addresses or a VPN.
- Automatic security updates; clock synced with NTP.
- Firewall as in doc 08 §6 (remember: Docker bypasses UFW).

## 3. Runtime settings

| Setting | Value | Today |
|---|---|---|
| `NODE_ENV` | `production` | not set |
| Express `trust proxy` | exactly the number of proxies in front (usually `1`) | not set (right for direct access only) |
| `TZ` | `Europe/Tirane` | ✅ |
| `COOKIE_SECURE` | `true` | `false` (local) |
| `CORS_ORIGIN` | the real `https://` address | `http://localhost:3000` |
| Health checks | `db` and `api` | `db` only |
| Graceful shutdown | SIGTERM closes the server, then the pool | ✅ `server.ts` |
| Resource limits | memory and CPU per container | none |
| Node | active LTS, updated within 30 days of a security release | 22 ✅ |

## 4. Backups and recovery

- **What:** a daily `pg_dump` of `lexojme` (not `lexojme_test`). Point-in-time recovery is optional for one class.
- **Encryption:** encrypted before it leaves the host (`age` public key; the private key is not on the server).
- **Where:** a second location (another provider or school storage).
- **Kept:** 30 daily and 12 monthly copies (proposed; the school decides, Q14).
- **RPO** 24 h (at most one day of marks lost) · **RTO** 4 h (proposed).
- **Restore test:** every quarter into an empty database, checked with `GET /api/state`. **Last: never** (no backups yet).
- The teacher's JSON export is a convenience, not a backup.

## 5. Environments

| Environment | Where | Data | Who has access |
|---|---|---|---|
| dev | Developer machines | Sample class only | Developers |
| test | `lexojme_test` in the same container | Created and emptied by tests | Developers, CI |
| prod | Not yet (Q1) | The real class | The teacher (app), the maintainer (host) |

No production data outside production: no dumps on developer machines, no real names in test or dev.

## 6. Later

Not built and not to be assumed: production deployment, the production image (Q10), backups,
monitoring and alerts, a reverse proxy with TLS, a security log (Q11), CI (Q12).
