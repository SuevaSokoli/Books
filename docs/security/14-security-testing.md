# 14: Security testing

Which security tests must exist. Rules for writing tests: CLAUDE.md §6 and §9.

## 1. Levels

| Level | What | When | Today |
|---|---|---|---|
| Unit / integration | Vitest + Supertest against `createApp()` and the real `lexojme_test` database | Every change (`docker compose exec api npm test`) | ✅ |
| Type check | `tsc --noEmit` | Every change | ✅ |
| Browser E2E | `scripts/e2e-browser.mjs`: login, frontend ↔ API, refresh, logout | Auth or frontend changes | ✅ by hand |
| Static | Semgrep, gitleaks | Every PR (CI, doc 11) | ✘ |
| Dependencies and images | `npm audit`, Trivy | Every PR / release | ✘ |
| Dynamic | OWASP ZAP baseline scan | Before go-live, then monthly | ✘ |
| Load | Not needed for one class; a short burst test of `POST /api/reads` before go-live | Before go-live | ✘ |
| Pentest | External, against ASVS L2 | Once several schools use it; yearly after | ✘ |

## 2. Mandatory automated tests

Existing tests are named after their acceptance criterion (`ACn …`); new ones need an AC in
SPEC-API §7 first.

| Group | Existing | To add (with the matching spec change) |
|---|---|---|
| 2.1 Permission matrix | AC14: no session → 401 on `/api/state`, health still 200 | Every registered route × {no session, valid session} — a route list test (doc 04 §3); later every route × role |
| 2.2 Login and 2FA | AC15 cookie flags · AC16 wrong password · AC17 logout · AC18 expiry · AC19 lockout | Idle timeout (Q4); per-account lockout survives restart (Q7); `Secure` with `COOKIE_SECURE=true`; 2FA steps (Q2) |
| 2.3 Tenant isolation | — (one class) | Class A × class B for every route → 404 (doc 04 §4) |
| 2.4 Input rejection | AC4 (missing, blank, too long title) · AC5 duplicate title · AC10 unknown ids | Future dates in `PUT /api/state` (Q13); a name with `<img onerror>` shown as text in the browser test |
| 2.5 Business logic | AC9 mark twice → `added: 0` · AC8 delete counts · AC11 cascade · AC12 state round trip | Step-up on replace/wipe (Q6) |
| 2.6 Integrations | AC2, AC13: database down and restarting | Per provider, when one exists (doc 05) |
| 2.7 Logging redaction | — | Log output has no password, token or pupil name (doc 12 §3) |
| 2.8 Headers | — | Every response has CSP, `nosniff`, `frame-ancestors`, `Referrer-Policy` (Q8) |
| 2.9 Errors | — | A forced database error → 500 `internal` with no stack, SQL or path |

## 3. Test data

- Synthetic only (rule 21); the tests empty the tables of `lexojme_test` before each test.
- Fixtures: today one class; once tenants exist, **always two classes (A and B) and every role**.
- Albanian text through Node `fetch` or Supertest, never curl from Windows (CLAUDE.md §9).
- A refusal test also has a request that succeeds, and each new test fails first for the right reason (CLAUDE.md §9).

## 4. Go-live gate

Before the first real use online, all of these are green, with evidence in the
[go-live checklist](checklists/go-live-checklist.md):
- every mandatory test group above that applies, in CI;
- ZAP baseline: no high findings;
- `npm audit --omit=dev` and Trivy: no fixable critical/high;
- external port scan: only 443 (and 80) answer;
- a backup restored in a test.

## 5. Tools

| Tool | Checks | Installed? |
|---|---|---|
| Vitest, Supertest | API behaviour | ✅ dev dependencies |
| `scripts/e2e-browser.mjs` | Real browser flow | ✅ (uses the installed Edge or Chrome) |
| `npm audit` / OSV-Scanner | Vulnerable dependencies | npm built-in / external |
| gitleaks | Secrets in commits | external |
| Semgrep | Risky code patterns | external |
| Trivy, hadolint | Images, Dockerfiles | external |
| OWASP ZAP | Headers, cookies, common web issues | external |
| SSL Labs, Mozilla Observatory | TLS and headers online | web |

Playwright or Testcontainers would be new packages: ask first (rule 23).

## 6. Threat-model template

[threat-models/_template.md](threat-models/_template.md). Copy it for every new feature (doc 01 §6).
