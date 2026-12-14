# OWASP ASVS 5.0 Level 2 matrix

**Owner:** the repository owner · **Reviewed:** 2026-12-11 (against commit `e2e4a31`) ·
Status: Met · Partly · Not met · N/A (reason required). Review quarterly and before any pentest.

> **ASVS ids are still to be filled in.** They MUST be copied exactly from the official
> [OWASP ASVS 5.0](https://github.com/OWASP/ASVS) list, not guessed, so this version leaves them
> as `<id>`. The requirements below are in our own words. Start with authentication, sessions and
> access control, as below; add the remaining L2 chapters as rows.

## Authentication

| ASVS id | Requirement (short) | Status | Control | Test |
|---|---|---|---|---|
| `<id>` | Stored passwords use a slow, salted hash | N/A | No password is stored (D04); target argon2id (doc 03 §2) | — |
| `<id>` | Minimum password length enforced | Partly | `config.ts`: ≥ 8 (target 12/15, Q17) | start-up check, no test |
| `<id>` | Brute-force protection | Partly | 5 wrong per IP / 15 min (`services/auth.ts`); not per account, in memory | AC19 `auth.test.ts` |
| `<id>` | Same response for all failed logins | Met | One `wrong_password` answer; no usernames | AC16 `auth.test.ts` |
| `<id>` | Multi-factor authentication | Not met | Exception D01 (doc 03 §3) | — |
| `<id>` | Credentials compared in constant time | Met | `timingSafeEqual` on SHA-256 | — (code review) |
| `<id>` | Credentials never logged | Met | No request logging; errors logged without bodies | — (redaction test planned, doc 14 §2.7) |

## Session management

| ASVS id | Requirement (short) | Status | Control | Test |
|---|---|---|---|---|
| `<id>` | Session tokens ≥ 128 bits from a CSPRNG | Met | `randomBytes(32)` | AC15 |
| `<id>` | New session token at login | Met | New token every login | AC15 |
| `<id>` | Tokens stored hashed on the server | Met | `sessions.token_hash` (SHA-256) | — (schema check) |
| `<id>` | Cookie `HttpOnly`, `Secure`, `SameSite` | Partly | `HttpOnly`, `SameSite=Strict` ✓; `Secure` only with `COOKIE_SECURE=true` | AC15 |
| `<id>` | Absolute session timeout | Met | 12 h | AC18 |
| `<id>` | Idle session timeout | Not met | Q4 | — |
| `<id>` | Logout invalidates the session on the server | Met | Row deleted | AC17 |

## Authorization

| ASVS id | Requirement (short) | Status | Control | Test |
|---|---|---|---|---|
| `<id>` | Access denied by default; enforced on the server | Met | `requireSession` before all routes | AC14 |
| `<id>` | Function-level access checks (roles) | N/A | One role (D01); doc 04 §3 | — |
| `<id>` | Object-level access checks (tenants) | N/A | One class; doc 04 §4 | — |
| `<id>` | Sensitive operations need re-authentication | Not met | Q6 (doc 03 §8) | — |

## Validation, encoding and injection

| ASVS id | Requirement (short) | Status | Control | Test |
|---|---|---|---|---|
| `<id>` | All input validated on the server against a schema | Met | Zod in `schemas.ts` | AC4, AC10 |
| `<id>` | Parameterized queries | Met | Repositories | — (code review) |
| `<id>` | Output encoded for HTML context | Partly | `esc()` / `textContent` in `web/js` | — (browser test planned) |
| `<id>` | Content Security Policy | Not met | Doc 02 §5 (Q8) | — |

## Errors, logging, configuration, communication

| ASVS id | Requirement (short) | Status | Control | Test |
|---|---|---|---|---|
| `<id>` | Generic error messages, no stack traces | Met | `errors.ts` | AC4 (format) |
| `<id>` | Security events logged | Not met | Doc 12 (Q11) | — |
| `<id>` | TLS for all connections | Not met | Local only (D06); doc 08 §7 | — |
| `<id>` | Security headers set | Not met | Doc 02 §5 | — |
| `<id>` | Dependencies checked for known vulnerabilities | Not met | Doc 11 §6 | — |
| `<id>` | Secrets not in source code | Met | `.env`, `config.ts` | — (gitleaks planned) |
