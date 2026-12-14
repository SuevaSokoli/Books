# 05: Services and integrations

How the parts of Lexojmë! talk to each other and to the outside. **Today** there are two
deployables and **no external APIs**, background jobs or notifications. Keep it that way unless
a spec says otherwise; the sections for those are rules for the first one.

## 1. Deployables and what each may reach

Everything not listed is denied.

| Service | May call | Called by | DB user |
|---|---|---|---|
| `api` (Express + `web/`) | `db` on 5432 over the Compose network | Browsers (via the edge, online) | Today: `POSTGRES_USER` (database owner). Target: `lexojme_api` (read-write, no DDL), doc 06 |
| `db` (PostgreSQL 16) | Nothing | `api`; migrations (`npm run migrate`) | Owner role for migrations only |
| Browser (`web/`) | Only the same origin (`/api/…`, its own files) | — | — |

## 2. Service-to-service authentication

- `api` → `db`: password in `DATABASE_URL` from `.env`, compared by PostgreSQL. Rotate yearly or on any leak (doc 09).
- No other internal services. A future one MUST authenticate with a token from `.env` (≥ 32 random bytes), compared with `timingSafeEqual`, rotated every 90 days.
- Target: TLS on the database connection when `db` runs on another host (doc 09 §4).

## 3. External APIs (none today)

Before the first provider, add a section `## 3.x <Provider>` with:
- MUST: credentials in `.env`, least scope, one per environment.
- MUST: call only URLs from config (rule 16); refuse redirects to other hosts.
- MUST: validate every reply with a Zod schema in one adapter file in `services/` (rule 16); routes never call out.
- MUST: timeout 5 s; retry only network errors on read calls, at most 2 times with back-off.
- MUST: respect the provider's rate limits; cache where possible.
- MUST: if the provider is down, the chart keeps working and the feature says so in Albanian.
- MUST NOT: send pupil names unless the spec and the school allow it (doc 10).

Likely candidates and their extra rules: book data lookup (send only title or ISBN; re-encode images), off-site backups (encrypted before upload, doc 07), single sign-on for schools (OIDC with PKCE, 2FA at the identity provider).

## 4. Unknown results

No call today creates something outside the app. Rule for the future: a create or send call that
times out is recorded as **unknown** and checked later (by reading it back), never blindly retried.

## 5. Background jobs (none today)

Expired sessions are deleted during login (SPEC-API §4 rule 8.5), not by a job. A future job
(backups, clean-up) MUST: carry ids only in its payload, be idempotent, retry at most 5 times, and
log failures without data (doc 12).

## 6. Notifications (none today)

| Notification | Data it may contain |
|---|---|
| (future) Account invitation email | Link with a single-use token; no pupil data |
| (future) Password reset email | Link with a single-use token; no pupil data |
| (future) 2FA email code | The code only |
| (future) Alerts to the maintainer (doc 12 §5) | Event name, time, count; no pupil names |

Before the first email: SPF, DKIM and DMARC for the sending domain (doc 08 §8).

## 7. Shared building blocks

Every route and service MUST reuse these instead of writing its own (rule 22):

| Block | File | Does |
|---|---|---|
| Errors | `api/src/errors.ts` | `HttpError`, `route()` wrapper, the one error handler |
| Session guard and cookies | `api/src/auth.ts` | `requireSession`, cookie read/set/clear |
| Login rules | `api/src/services/auth.ts` | Password check, throttling, tokens |
| Transactions | `api/src/db.ts` | `tx()`, pool with `on('error')` |
| Input | `api/src/schemas.ts`, `api/src/normalize.ts` | Zod schemas, tidy text, title keys |
| Config | `api/src/config.ts` | Env vars validated with Zod |
| CORS | `api/src/cors.ts` | One allowed origin |
| Future | `api/src/log.ts`, HTTP client | Logger with fixed events (doc 12); one `fetch` wrapper with timeouts |

## 8. Health and internal endpoints

- `GET /api/health` is **public** today (SPEC-API §3.1, needed by Docker health checks and monitoring). It reveals only `ok`/`error` and `db: up/down`, no versions. The slides' standard says internal endpoints are never public: Q18 in doc 15 (option: allow it only from the proxy or monitoring).
- No metrics, debug or admin endpoints exist. Any future one MUST be reachable only from the internal network.
