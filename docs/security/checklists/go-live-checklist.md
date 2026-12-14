# Go-live security checklist (production gate)

Nothing is used by a real class online until every item is ticked **with a link to evidence**
(a test run, a scan report, a screenshot, a dated note), or has an approved exception (README).
Reuse for every major release. Status today: nothing ticked; the app runs locally only (Q1).

## Decisions and legal
- [ ] Blocking questions in [doc 15](../15-open-decisions.md) answered: Q1 hosting, Q2 2FA, Q9 ports, Q10 container, Q11 logging, Q14 retention, Q16 data-protection contact
- [ ] The school agreed to the data in [data-inventory.md](../data-inventory.md) and the hosting location (doc 10)
- [ ] Processing agreement with the host signed, if the host isn't the school (doc 10 §6)
- [ ] `/.well-known/security.txt` live with contact and expiry (README)

## Testing
- [ ] All mandatory test groups that apply pass in CI (doc 14 §2)
- [ ] Every route covered by the logged-out test; isolation tests for 100 % of routes once tenants exist
- [ ] OWASP ZAP baseline: no high findings
- [ ] External pentest with no open critical/high (when several schools use the app)

## Login and access
- [ ] 2FA enforced, or exception D01 renewed with a date (doc 03)
- [ ] `TEACHER_PASSWORD` ≥ 15 characters, new, handed over in person (doc 09)
- [ ] `.env.example` values replaced everywhere, including the database password
- [ ] No default or test accounts; admin access reviewed

## Application
- [ ] `NODE_ENV=production`, `COOKIE_SECURE=true`, `CORS_ORIGIN` = the real `https://` address (doc 07 §3)
- [ ] Security headers and CSP enforced, not report-only (doc 02 §5)
- [ ] `Origin` check on writes (doc 02 §6)
- [ ] No debug, source maps or admin endpoints public

## Infrastructure
- [ ] Only the edge answers from outside: port scan shows 443 (and 80) only (H1, doc 08)
- [ ] TLS 1.2+, HSTS, certificate auto-renewal (H2, doc 08 §7)
- [ ] Containers hardened: non-root, read-only, limits (H5, doc 06)
- [ ] Database private; API uses a least-privilege role (doc 05 §1)
- [ ] Backup restored in a test, dated (H6, doc 07 §4)

## Pipeline
- [ ] `npm audit --omit=dev`, Trivy, gitleaks, Semgrep running and blocking (doc 11 §4)
- [ ] The deployed image is the tested one (same digest)

## Operations
- [ ] Security log and audit events on; logs leave the host (doc 12)
- [ ] Alerts reach a person; a test alert was received (H8)
- [ ] Runbooks written and practised: revoke sessions, rotate password, restore backup (doc 12 §7)
- [ ] Who is on call during school hours is known

## Sign-off

| Role | Name | Date |
|---|---|---|
| Security owner (repository owner) | | |
| Tech lead | | |
| Product (the teacher / school) | | |
| Data protection (school contact) | | |
