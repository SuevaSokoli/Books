# 12: Logging, audit and incident response

Detect and respond to attacks. **Today:** the API writes to stdout only at start-up, on
unexpected errors (`console.error` in `errors.ts`) and when a database connection drops
(`db.ts`). There is no audit trail (T19, Q11). See logs with `docker compose logs -f api`.

## 1. Log types

| Type | Contains | Goes to | Kept |
|---|---|---|---|
| Application | Start-up, errors, warnings | stdout → Docker | 30 days |
| Access | Requests at the edge (no cookies, no bodies) | Edge logs | 90 days |
| Audit | Who did what to class data or accounts | stdout, tagged `audit`, shipped daily off the host; append-only | 1 year (Q14) |
| Security | Logins, failures, lockouts | Same as audit | 90 days |

Docker's default log driver grows without limit: set `max-size` and `max-file` (doc 06).

## 2. Format

One JSON line per event, written by one logger module (`api/src/log.ts`, target):

```json
{"time":"2026-12-11T08:15:02+01:00","level":"info","service":"api","traceId":"7f3c…","userId":"teacher","tenantId":"3B","event":"auth.login.success","ip":"203.0.113.7"}
```

`userId` and `tenantId` are fixed (`teacher`, the class) until accounts and tenants exist.
`traceId` is a request id, also returned in `X-Request-Id` and in 500 answers so the teacher can quote it.

## 3. Never log

Passwords · 2FA and recovery codes · session tokens or their hashes in full · `Cookie`,
`Set-Cookie` and `Authorization` headers · `DATABASE_URL` and any `.env` value · request and
response bodies · pupil names (log ids).

**Redaction test (target):** a test logs in, makes a few requests, and checks that the captured
log output contains neither the password, the token nor a pupil name (doc 14 §2.7).

## 4. Audit events

| Event | When | Fields |
|---|---|---|
| `auth.login.success` | Right password (and later 2FA) | ip, session id prefix (8 hex characters of the hash) |
| `auth.login.failure` | Wrong password | ip, reason |
| `auth.login.blocked` | 429 | ip |
| `auth.logout` | Logout | session id prefix |
| `class.replaced` | `PUT /api/state` | counts before and after |
| `class.wiped` | `DELETE /api/state` | counts before |
| `class.demo_loaded` | `POST /api/state/demo` | counts before |
| `pupil.deleted` / `book.deleted` | Deletes | id, how many reads went |
| `config.invalid` | Start-up refused | variable name only |
| (future) `user.role.changed`, `auth.2fa.reset`, `account.disabled`, `backup.restored` | doc 03, 04 | actorId, userId, from, to |

Each event gets a test once the logger exists (rule: definition of done).

## 5. Alerts

| Alert | Threshold | Goes to |
|---|---|---|
| Failed logins | > 20 in 15 min, or any `auth.login.blocked` | repository owner |
| Class wiped or replaced | every time | repository owner |
| Server errors | > 5 in 10 min | repository owner |
| Health check from outside | fails twice in a row | repository owner |
| TLS certificate | expires within 14 days | repository owner |
| Disk | > 80 % | repository owner |
| (future) Cross-tenant 404s | > 10 from one session in 5 min | repository owner |

Alerts contain event names and counts, never pupil names.

## 6. Incident response

**Severity:** **High**: pupil data may have leaked or been changed by someone else · **Medium**:
an attack without known impact, the app down in school hours · **Low**: everything else.

1. **Detect and triage:** alert, the teacher reports something odd, or a vulnerability report (README). Write down times and what you see.
2. **Contain:** follow a runbook: [revoke all sessions](runbooks/revoke-all-sessions.md), [rotate the teacher password](runbooks/rotate-teacher-password.md); take the app offline at the edge if an attack is ongoing.
3. **Keep evidence:** copy logs and an encrypted dump before changing more.
4. **Fix and recover:** find the cause; a test that fails before the fix (named after the threat, e.g. `T04 …`); restore from backup if data changed.
5. **Notify:** the school at once for High; the school decides on the authority (**72 h**) and parents (doc 10 §7).
6. **Blameless review:** what happened, impact, what changes; update the threat register; add to CLAUDE.md "Mistakes to avoid" if a development mistake caused it.

## 7. Runbooks

In [runbooks/](runbooks/):
- [revoke-all-sessions.md](runbooks/revoke-all-sessions.md): lost tablet, leaked cookie or password ✅
- [rotate-teacher-password.md](runbooks/rotate-teacher-password.md): the password may be known ✅
- `restore-backup.md`: to write once backups exist (doc 07 §4)
- `take-app-offline.md`: to write once there is an edge (doc 08)
