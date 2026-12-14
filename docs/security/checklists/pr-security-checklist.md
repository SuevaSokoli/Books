# PR security checklist

Copy into the PR description (or go through it before each commit while there are no PRs).
Tick each item, or write **N/A + reason**. Numbers are [developer rules](../developer-rules.md).

### Spec
- [ ] The endpoint, field or rule is in `SPEC-API.md` with an acceptance criterion, and the user reviewed it (CLAUDE.md §5)
- [ ] New feature, data or service: threat model in `threat-models/` (doc 01 §6)

### Access
- [ ] New routes sit behind `requireSession`; any public route is named in SPEC-API (rule 4)
- [ ] (once tenants exist) Route declares a permission; tenant id from the session (rules 5, 6; doc 04 §3)
- [ ] Tests: logged out → 401; (later) other class → 404, other role → 403 (doc 14 §2.1, §2.3)

### Input / output
- [ ] Zod schema for every input, limits as named constants (rule 13)
- [ ] Bound SQL only, only in repositories (rule 14)
- [ ] Response contains only the spec's fields (rule 7)
- [ ] Errors through `HttpError`, Albanian message, nothing internal (rule 17)

### Frontend
- [ ] User data through `textContent` or `esc()`; no inline handlers or `eval` (rule 15)
- [ ] No third-party scripts, fonts or CDNs (doc 05 §3)
- [ ] No secrets or personal data in `localStorage` or the code

### Records and bulk changes (if touched)
- [ ] Counts and dates computed on the server (rule 9)
- [ ] Database constraint for every "only once" / "must exist" rule (rule 10)
- [ ] Repeating the request doesn't double-count; multi-table changes in `tx()` (rule 12)
- [ ] Abuse-case checklist done (doc 13 §9)

### Integrations (if touched)
- [ ] Replies validated with Zod; timeouts; URLs only from config (rule 16, doc 05 §3)

### Data and secrets
- [ ] gitleaks clean, or the diff checked by hand: no `.env`, keys, dumps, exports (rule 1)
- [ ] Only synthetic data in code, tests and screenshots (rule 21)
- [ ] Nothing sensitive in logs (rule 18)
- [ ] [data-inventory.md](../data-inventory.md) updated for new personal-data columns

### Dependencies, CI, containers
- [ ] No new package, or the user approved it with a reason (rule 23)
- [ ] (once CI exists) Actions pinned to a SHA (rule 25)
- [ ] Dockerfile and Compose follow doc 06 (rule 24)

### Tests and gate
- [ ] One test per acceptance criterion, refusals included; each failed first for the right reason
- [ ] `docker compose exec api npm run typecheck` and `docker compose exec api npm test` clean; the report says what ran
- [ ] Auth or frontend change: `node scripts/e2e-browser.mjs …` passes

### Logging and docs
- [ ] (once the logger exists) Audit events added for security or destructive actions (doc 12 §4)
- [ ] Security docs, threat register and doc 15 updated if behaviour changed
