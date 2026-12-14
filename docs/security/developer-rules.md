# Developer security rules (mandatory)

These rules apply to every change, also under deadline pressure. If one blocks you, raise an
exception ([README](README.md#exceptions)); don't work around it. Reviews cite rules by number
("rule 14"). Status today: ✅ met · ◐ partly · ✘ not met · — N/A today (becomes mandatory when the
design changes).

## Secrets
1. ✅ Never commit secrets: local values live in `.env` (git-ignored), and `.env.example` holds only safe local defaults. ([09](09-secrets-and-cryptography.md))
2. ✅ Never paste real credentials or real pupil data into issues, chat, commit messages or screenshots. ([09](09-secrets-and-cryptography.md), [10](10-data-protection-and-privacy.md))
3. ✅ Never disable TLS certificate checks (`rejectUnauthorized: false`, `NODE_TLS_REJECT_UNAUTHORIZED=0`). ([09](09-secrets-and-cryptography.md) §4)

## Access control and tenants
4. ✅ Every `/api` route is **denied by default**: it is registered after `requireSession`; the only public ones are those SPEC-API names (`GET /api/health`, `POST /api/auth/login`). ([04](04-authorization-roles-and-tenancy.md) §3)
5. — The **tenant id** (class, school) comes only from the session, never from the body, query or a header. ([04](04-authorization-roles-and-tenancy.md) §4)
6. — Another tenant's object returns **404**, the same as a missing one. ([04](04-authorization-roles-and-tenancy.md) §4)
7. ◐ Responses contain only the fields the spec lists; repositories map rows to response objects explicitly, never `SELECT *` straight to the client. ([02](02-owasp-application-security.md) §3)
8. — Admin and back-office work stays outside the teacher app: own app or command, own session. ([04](04-authorization-roles-and-tenancy.md) §5)

## Records and bulk changes (the "money" group: Lexojmë! has no money)
9. ✅ The server decides counts, dates ("today", `Europe/Tirane`) and "already read"; it never trusts them from the client. ([13](13-business-logic-and-fraud.md))
10. ✅ Every "only once" or "must exist" rule also has a database constraint (primary key, unique key, foreign key). ([13](13-business-logic-and-fraud.md) §3)
11. ✘ Replacing or wiping the class needs a fresh re-authentication, writes an audit event, and has a way back (backup). ([03](03-authentication-2fa-and-sessions.md) §8, [13](13-business-logic-and-fraud.md) §6)
12. ✅ Repeating a request never double-counts (`added: 0`, same loan); a change across tables runs in one transaction (`tx()`). ([13](13-business-logic-and-fraud.md))

## Input and output
13. ✅ Every input (body, path, query) is parsed by a Zod schema from `src/schemas.ts`, with lengths, ranges and enums as named constants. ([02](02-owasp-application-security.md) §4)
14. ✅ SQL uses bound parameters only (`$1`), only in repositories; never join input into SQL. ([02](02-owasp-application-security.md) A05)
15. ◐ Never put user data into HTML unescaped: use `textContent` or `esc()`; no inline event handlers, `eval` or `javascript:` URLs. ([02](02-owasp-application-security.md) A05)
16. — Validate every reply from another API with Zod; call only URLs from config. ([05](05-services-and-external-integrations.md))
17. ✅ Errors use the one format `{ error, message, details? }` from `errors.ts`, with Albanian messages and no stack trace, SQL or path. ([02](02-owasp-application-security.md) A10)

## Personal data
18. ✅ Never log passwords, 2FA codes, session tokens, cookies, request bodies or pupil names. ([12](12-logging-audit-and-incident-response.md) §3)
19. — Restricted data (future TOTP secrets) is encrypted per field with AES-256-GCM. ([09](09-secrets-and-cryptography.md) §5)
20. ✅ Prohibited data is never entered or stored: surnames, birth dates, photos, health, grades, ID numbers, card data. ([10](10-data-protection-and-privacy.md) §2)
21. ✅ Only synthetic (fictional) data in code, seeds, tests, demos and screenshots. ([10](10-data-protection-and-privacy.md) §3)

## Code and dependencies
22. ✅ Reuse the shared blocks: `HttpError` and `errorHandler`, `requireSession`, `tx()`, `normalize.ts`, `config.ts`. ([05](05-services-and-external-integrations.md) §7)
23. ✅ Add a package only with the user's approval and a written reason (CLAUDE.md §2). ([11](11-sdlc-ci-and-supply-chain.md) §6)
24. ◐ Dockerfiles follow doc 06: non-root user, multi-stage, no secrets in layers, `.dockerignore`. ([06](06-containers-and-docker.md) §1)
25. — CI actions are pinned to a full commit SHA with `permissions: contents: read`. ([11](11-sdlc-ci-and-supply-chain.md) §5)
26. ◐ The quality gate (typecheck, tests, `npm audit`) must pass; never weaken a check, change a test to pass or use `--no-verify`. ([11](11-sdlc-ci-and-supply-chain.md) §4)

## When something isn't decided
27. Build the secure default from [doc 15](15-open-decisions.md), mark it `// TODO(security): <question> (doc 15 / Qnn)`, and mention it in the commit or PR.

## Definition of done (security part)

Copy into the PR description ([full PR checklist](checklists/pr-security-checklist.md)). Tick, or write N/A + reason.

- [ ] Spec first: the endpoint, field or rule is in `SPEC-API.md` with an acceptance criterion, and the user reviewed it.
- [ ] Access: the route is behind the session guard (rule 4); later also a permission and isolation tests (other tenant, other role, logged out).
- [ ] Schemas: strict request schema (rule 13); response lists only spec fields (rule 7).
- [ ] Tests: one per acceptance criterion, including the refusals (400, 401, 404, 409, 429), each failing first for the right reason.
- [ ] Audit event for destructive or security actions, once the security log exists ([12](12-logging-audit-and-incident-response.md) §4).
- [ ] Logs clean: no secrets or pupil names (rule 18); diff has no `.env`, dump or real name (rules 1, 21).
- [ ] Quality gate: `npm run typecheck` and `npm test` clean in the container; the report says what ran.
- [ ] Threat register and data inventory updated if the change adds a threat or personal data.
