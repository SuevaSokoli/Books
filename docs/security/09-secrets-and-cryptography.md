# 09: Secrets and cryptography

Where secrets live and which crypto we use. Names only, never values.

## 1. Secrets inventory

Every item of `.env.example`, plus the secrets that aren't in it.

| Name | Secret? | Used by | Stored in | Rotation | Owner |
|---|---|---|---|---|---|
| `POSTGRES_USER` | no | `db` | `.env` | — | maintainer |
| `POSTGRES_PASSWORD` | **yes** | `db` (creates the role) | `.env` | yearly, and on any leak | maintainer |
| `POSTGRES_DB` | no | `db` | `.env` | — | maintainer |
| `DB_HOST_PORT` | no | Compose | `.env` | — | developer |
| `DATABASE_URL` | **yes** (contains the password) | `api` | `.env` | with `POSTGRES_PASSWORD` | maintainer |
| `TEST_DATABASE_URL` | **yes** (local test DB) | `api` tests | `.env` | with `POSTGRES_PASSWORD` | developer |
| `PORT` | no | `api` | `.env` | — | developer |
| `CORS_ORIGIN` | no | `api` | `.env` | — | maintainer |
| `TEACHER_PASSWORD` | **yes** | `api` login | `.env` | when someone else may know it; when a teacher leaves ([runbook](runbooks/rotate-teacher-password.md)) | teacher + maintainer |
| `COOKIE_SECURE` | no | `api` | `.env` | — | maintainer |
| Session tokens | **yes** | browser | cookie; SHA-256 in `sessions` | every login; ≤ 12 h | — |
| (future) TOTP key `TOTP_ENC_KEY` | **yes** | `api` | `.env` / secret store | yearly, with re-encryption | maintainer |
| (future) backup key | **yes** | maintainer | offline, never on the server | yearly | maintainer |
| (future) TLS private key | **yes** | edge | edge host | automatic | maintainer |

Last rotation: none recorded yet (development values only).

## 2. Rules

- MUST: never in Git, images, logs, issues, chat or screenshots (rules 1, 2). `.gitignore` and `.dockerignore` list `.env`. ✅
- MUST: injected at runtime (`env_file`), never baked into an image. ✅
- MUST: the app refuses to start on missing or invalid values: `config.ts` checks every variable and `TEACHER_PASSWORD` ≥ 8. ✅ Target: also refuse the `.env.example` values (`ndrysho-kete-fjalekalim`, `lexojme`) when `NODE_ENV=production`. ✘
- MUST: different values for dev, test and every real copy.
- MUST: hand a password to the teacher in person or through a password manager, never by email or chat.

## 3. Leak response

1. **Rotate first:** change the leaked value in `.env` and where it is used (for the database: `ALTER ROLE … PASSWORD …` too), then `docker compose up -d` (a `restart` keeps the old environment).
2. **End sessions:** for the teacher password, [revoke all sessions](runbooks/revoke-all-sessions.md).
3. **Tell** the repository owner; the school if pupil data may be exposed (doc 10 §7).
4. **Check misuse:** logs for logins and destructive actions since the leak (doc 12); compare the class data with the last backup.
5. **If it was committed:** don't push; if pushed, rotate anyway. Cleaning history only with the user's agreement (CLAUDE.md §7).

## 4. Encryption in transit

- Browser ↔ edge: TLS 1.2+ (doc 08 §7). ✘ today (local only).
- Edge ↔ `api`: same host or private network; TLS if they ever run on different hosts.
- `api` ↔ `db`: Compose network on one host today. If the database moves to another host or a managed service: `sslmode=verify-full`.
- MUST NOT: turn off certificate checks (rule 3).

## 5. Encryption at rest

- **Disk:** the host's disk encryption (provider default, or LUKS on a school server).
- **Database:** no field encryption today: no Restricted fields are stored (the password isn't stored; tokens are hashed).
- **Field encryption (target, rule 19):** AES-256-GCM, a random 96-bit IV per value, the key version stored next to the value (`v1:iv:ciphertext:tag`) so keys can rotate. First use: TOTP secrets.
- **Backups:** encrypted with `age` before leaving the host (doc 07 §4).

## 6. Hashing and randomness

| Purpose | Use | Never | Today |
|---|---|---|---|
| Stored passwords | argon2id (`m=19456, t=2, p=1`) | MD5, SHA-1, plain SHA-256 | — none stored |
| Checking the one `.env` password | SHA-256 of both + `timingSafeEqual` | `===` on strings | ✅ |
| Session tokens | `crypto.randomBytes(32)`, base64url | `Math.random()`, UUID v4 as a secret | ✅ |
| Token at rest | SHA-256 hex | storing the token | ✅ |
| Recovery codes (future) | `randomBytes`, stored as SHA-256 | storing them plain | — |
| Signatures (future, e.g. links) | HMAC-SHA-256 with a key from `.env` | home-made schemes | — |

Use `node:crypto` only; never your own algorithm.

## 7. Key management

- Keys live in `.env` (or a secret store later), readable only by the `api` container and the maintainer.
- Each key has a version; new values use the newest; a script re-encrypts old values, then the old key is removed.
- Rotation yearly or on suspicion; record the date in §1.
- The backup private key is kept offline by the maintainer, with a second copy at the school.
