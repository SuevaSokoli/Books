# 02: OWASP application and API security (Express 4, Zod, `pg`, vanilla JS)

How endpoints and pages are built safely. Deep topics are in 03 (login), 04 (access) and
09 (crypto). Status markers as in [developer-rules.md](developer-rules.md).

## 1. Request path

```mermaid
flowchart LR
  B["Browser: web/js, esc(), textContent"] -->|"cookie, JSON"| E["Edge (online only): TLS, rate limit, headers"]
  E --> A["Express app.ts"]
  A --> C["corsFor: one origin"] --> J["express.json 2 MB"] --> S["requireSession"] --> R["route: Zod parse"] --> V["service: rules, tx()"] --> P["repository: bound SQL"] --> D[("PostgreSQL: constraints")]
```

| Check | Runs in |
|---|---|
| TLS, rate limits, size limit (online) | Edge (doc 08) |
| CORS, body size, `Cache-Control: no-store` | `api/src/app.ts`, `api/src/cors.ts` |
| Session | `requireSession` (`api/src/auth.ts`) |
| Input schema | Routes, with schemas from `api/src/schemas.ts` |
| Business rules, existence, transactions | `api/src/services/` |
| SQL | `api/src/repositories/` |
| Unique keys, foreign keys, checks | Migrations (`api/migrations/`) |
| Output escaping | `web/js/` (`esc()`, `textContent`) |

## 2. OWASP Top 10:2025 → our rules

### A01 Broken Access Control: ◐
- MUST: one global guard denies every `/api` route except health and login (rule 4). ✅
- MUST: unknown `/api` paths answer 401 before 404. ✅
- MUST: once tenants exist, the class is in the `WHERE` of every query, and other classes' objects answer 404 (rules 5, 6). —
- MUST: CORS allows only `CORS_ORIGIN`. ✅

### A02 Security Misconfiguration: ◐
- MUST: `x-powered-by` off. ✅
- MUST: security headers on every response (§5). ✘
- MUST: no published database port outside development (doc 06, doc 08). ✘
- MUST: `config.ts` refuses to start on missing or invalid settings. ✅

### A03 Software Supply Chain Failures: ◐
- MUST: no new package without approval (rule 23); lockfile and `npm ci`. ✅
- MUST: `npm audit --omit=dev` and an image scan before release (doc 11). ✘

### A04 Cryptographic Failures: ◐
- MUST: HTTPS outside `localhost`, `COOKIE_SECURE=true` (doc 08). ✘
- MUST: tokens from `crypto.randomBytes`, stored as SHA-256 only (doc 09). ✅

### A05 Injection: ◐
- MUST: bound parameters only, never `pool.query(\`… ${input}\`)` (rule 14). ✅
- MUST: user data reaches the DOM only through `textContent` or `esc()` (rule 15). ◐ `web/js/app.js` builds HTML with template strings; every value must be escaped.
- MUST: values in `style=` come only from numbers or the fixed colour list, never from user text. ✅

### A06 Insecure Design: ✅
- MUST: spec and acceptance criteria before code; threat model for new features (doc 01 §6).

### A07 Authentication Failures: ◐
- MUST: login rate limit; constant-time comparison; session ≤ 12 h (doc 03). ✅
- MUST: 2FA and per-account lockout (doc 03). ✘

### A08 Software or Data Integrity Failures: ◐
- MUST: `PUT /api/state` validates the whole body, then replaces in one transaction. ✅
- MUST: bulk replace and wipe need step-up and an audit event (rule 11). ✘

### A09 Security Logging and Alerting Failures: ✘
- MUST: security events logged without secrets; alerts reach a person (doc 12).

### A10 Mishandling of Exceptional Conditions: ✅
- MUST: one error handler; unexpected errors become 500 `internal` without details (rule 17).
- MUST: fail closed: a failing session check gives an error, never access.
- MUST: `pool.on('error')` keeps the API alive when the database restarts (AC13).

## 3. OWASP API Security Top 10:2023

| Risk | Our rule | Enforced in | Status |
|---|---|---|---|
| API1 Broken Object Level Authorization | Class filter in every query; other class → 404 (rules 5, 6) | Repositories (target) | — |
| API2 Broken Authentication | Doc 03 | `services/auth.ts` | ◐ |
| API3 Broken Object Property Level Authorization (mass assignment) | Zod picks the allowed fields; `title_key`, `created_at` are set by the server | Routes, schemas | ✅ |
| API4 Unrestricted Resource Consumption | 2 MB body; max 100 pupils / 200 reads per request; rate limits at the edge | `app.ts`, schemas, edge | ◐ |
| API5 Broken Function Level Authorization | Permission per route (doc 04 §3) | Guard (target) | — |
| API6 Unrestricted Access to Sensitive Business Flows | Step-up on replace/wipe (rule 11) | Services (target) | ✘ |
| API7 Server Side Request Forgery | The API fetches no URLs; URLs only from config (rule 16) | — | ✅ |
| API8 Security Misconfiguration | §2 A02 | `app.ts`, Compose | ◐ |
| API9 Improper Inventory Management | Every endpoint is in SPEC-API §3; no old versions | SPEC-API | ✅ |
| API10 Unsafe Consumption of APIs | No external APIs (doc 05) | — | — |

## 4. Input validation

- **Library and folder:** Zod, all schemas in `api/src/schemas.ts`; routes parse before calling a service.
- **Objects:** unknown fields are **stripped**, as SPEC-API §5 specifies. The slides' standard is `z.strictObject` (refuse unknown fields): open question Q5 in doc 15.
- **Strings:** tidied (`normalize.ts`), then length-checked (title ≤ 200, author ≤ 120, name ≤ 100, class ≤ 20, id ≤ 64).
- **Numbers:** integers with ranges (`goal` 1–100000, `colorIndex` 0–7); no coercion (`"150"` is refused).
- **Enums:** `gender` `f`/`m`; `read` `true`/`false`.
- **Dates:** `yyyy-mm-dd` strings by regex, never `Date` objects. Future dates are currently accepted in `PUT /api/state` (doc 13 BL4).
- **Money:** none in this app.
- **Uploads:** none. The JSON backup is a request body (≤ 2 MB). If uploads come: spec first; check magic bytes; size limit before reading; random server-side names outside `web/`; re-encode images to strip metadata; no SVG.

## 5. Security headers

Target (✘ today): set once for every response, in `app.ts` or at the edge but not both with
different values (Q8 in doc 15), and checked by a test (doc 14):

| Header | Value |
|---|---|
| `Content-Security-Policy` | `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'` |
| `Strict-Transport-Security` | `max-age=31536000`, only behind HTTPS |
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `no-referrer` |
| `X-Frame-Options` | `DENY` (older browsers; `frame-ancestors` for new ones) |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=()` |

- **No nonce is needed** while there are no inline scripts (`web/index.html` loads only `js/*.js`). If an inline script is ever needed, use a per-response nonce, never `'unsafe-inline'` for scripts.
- `style-src 'unsafe-inline'` is an exception: `web/js/app.js` writes `style="--cv: …"` and `style="width: …%"` in HTML strings. Removing it means setting them with `element.style.setProperty()`.
- Roll out as `Content-Security-Policy-Report-Only` first, then run `scripts/e2e-browser.mjs`.

## 6. Cookies and CSRF

| | Today | Target online |
|---|---|---|
| Name | `lexojme_session` | `__Host-lexojme_session` |
| `HttpOnly` | ✅ | ✅ |
| `Secure` | when `COOKIE_SECURE=true` | always |
| `SameSite` | `Strict` | `Strict` |
| `Path` | `/` | `/` |
| Lifetime | browser session, server max 12 h | same, plus 30 min idle (doc 03) |

**CSRF:** no token (SPEC-API §8): `SameSite=Strict`, JSON-only writes and one CORS origin
already stop cross-site writes. Online, add an **`Origin` check** on every write (refuse when
`Origin` is present and not `CORS_ORIGIN`). A CSRF token becomes MUST if `SameSite` is relaxed,
a write accepts form data, or the frontend moves to another site than the API.

## 7. ASVS

We verify against **OWASP ASVS 5.0 Level 2**: [asvs-l2-matrix.md](asvs-l2-matrix.md).
