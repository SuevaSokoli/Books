# 03: Authentication, 2FA and sessions

How the teacher proves who they are. **Today:** one shared password in `.env`, sessions in the
`sessions` table (SPEC-API §3.0, §4 rule 8, decided 2026-12-10). **Target:** personal accounts
with argon2id and mandatory 2FA, before a second user exists or the app goes online (Q1, Q2 in
doc 15). Every number below gets a test (doc 14).

## 1. Choosing the library

Today there is no auth library: Node's `crypto` and hand-parsed cookies (SPEC-API §8). Moving to
accounts needs a password-hashing package, which needs the user's approval (CLAUDE.md §2, Q3).
Acceptance criteria for any package:
- actively maintained (release in the last 12 months), widely used, no open critical advisories;
- **argon2id** with configurable parameters (e.g. the `argon2` package);
- TOTP per RFC 6238, or a 30-line implementation with Node's `crypto` (HMAC-SHA1) and tests;
- **server-side sessions** in PostgreSQL (we keep our `sessions` table; no JWT in cookies).

## 2. Passwords

| Rule | Today | Target |
|---|---|---|
| Hash | Not stored: SHA-256 of both sides + `timingSafeEqual` (exception, doc 15 D-list) | **argon2id `m=19456` (19 MiB), `t=2`, `p=1`**, PHC string, re-hash when parameters rise |
| Length | ≥ 8 (`config.ts`), ≤ 200 in the login body | **12–128 characters** with 2FA; ≥ 15 while the password is the only factor (NIST; Q17) |
| Composition | None | None: no "one digit, one symbol" rules, no forced periodic change |
| Breach check | None | Refuse passwords from a breach list (a local list; an outside k-anonymity API would be a new integration, doc 05) |
| Logging | Never logged | Never logged, returned or emailed |
| Reset flow | Edit `.env`, `docker compose up -d` | Admin-issued single-use link (24 h) or in person; all sessions end |

## 3. Two-factor authentication (target, MUST for every account)

- **Allowed:** authenticator app (TOTP: 6 digits, 30 s, ±1 step). **Email code** only if email is ever specified (doc 05). **No SMS.**
- **Enrolment:** at first login, QR code + manual key; confirm with one code before it is active. No "skip".
- **Recovery codes:** 10 single-use codes, shown once, stored hashed (SHA-256), each use logged.
- **Secret storage:** TOTP secret encrypted with AES-256-GCM (doc 09 §5); never shown again.
- **Replay:** each code accepted once (store the last used time step).
- **Reset:** by an admin, in person, logged (`auth.2fa.reset`), after which all sessions end.

## 4. Login flow

**Today** (`POST /api/auth/login`, `services/auth.ts`):
1. Address blocked (5 wrong in 15 min)? → 429 `too_many_attempts`, "Shumë përpjekje, provoni pas pak".
2. Compare SHA-256 hashes with `timingSafeEqual`. Wrong → count it, 401 `wrong_password`, "Fjalëkalim i gabuar", no cookie.
3. Right → reset the count, delete expired sessions, create a new 32-byte token, store its hash, set the cookie, 204.

**Target** (with accounts):
1. Username + password → rate-limit check (per IP and per account).
2. Verify with argon2id; for an unknown user verify against a **dummy hash** so timing is the same. Same message for both: **"Emri i përdoruesit ose fjalëkalimi është i gabuar."**
3. Pre-auth session (5 min), usable only for the 2FA step → code, max 5 tries.
4. New full session id (never reuse the pre-auth one) · audit `auth.login.success` (doc 12).

## 5. Throttling and lockout

| Limit | Today | Target | Effect |
|---|---|---|---|
| Wrong passwords per IP | 5 in 15 min (AC19) | 20 in 15 min | 429 until the window passes |
| Wrong passwords per account | — | 10 in 15 min | lock 15 min, doubling each time (max 24 h) |
| Wrong 2FA codes per pre-auth session | — | 5 | pre-auth session ends; counts as a wrong password |
| Storage | In memory: reset by an API restart (T17) | Database | — |
| Reset | Right password | Right password + code | Counters cleared |

- A lockout MUST NOT block the admin reset of the password.
- The whole school shares one public IP, so the IP limit is kept higher than the account limit (T17).
- Behind a proxy, Express `trust proxy` MUST equal the number of proxies, or every request has the proxy's IP (doc 08 §4).
- 429 answers carry `Retry-After`.

## 6. Sessions

| Rule | Value | Status |
|---|---|---|
| Id | 256 bits (`randomBytes(32)`), base64url | ✅ |
| Stored | SHA-256 hex only | ✅ |
| Cookie | `HttpOnly; SameSite=Strict; Path=/`; `Secure` and `__Host-` online | ◐ |
| Idle timeout | 30 min | ✘ (Q4) |
| Absolute timeout | 12 h | ✅ (AC18) |
| New id at login | Always | ✅ |
| Logout | Deletes the row (AC17) | ✅ |
| Revoke on password change | All sessions | ✘ (today: `DELETE FROM sessions;`, [runbook](runbooks/revoke-all-sessions.md)) |

## 7. Account lifecycle (target)

invite → active → disabled → deleted.
- **Invite:** an admin creates the account; a single-use link valid 24 h; the teacher sets a password and 2FA.
- **Active:** the teacher sees their active sessions and can end them.
- **Disabled:** leavers are disabled **the same day**; all sessions end.
- **Deleted:** after the school's retention period (doc 10 §4); audit entries keep only the user id.
- Today: changing who knows the password = [rotate-teacher-password runbook](runbooks/rotate-teacher-password.md).

## 8. Step-up

Re-enter the password or a 2FA code (valid 5 min) before:
- `PUT /api/state` (import or undo replace), `DELETE /api/state` (wipe), `POST /api/state/demo`;
- exporting the whole class (future server-side export);
- changing a password or 2FA, or managing accounts.
Status: ✘ (rule 11, Q6).
