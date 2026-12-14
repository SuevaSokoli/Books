# Lexojmë!: Security standards

**Status:** v0.1 (2026-12-11), draft for review · **Owner:** the repository owner (security owner) ·
**Applies to:** `api/`, `web/`, `docker-compose.yml`, the PostgreSQL database, and CI once it exists.

The keywords MUST / MUST NOT / SHOULD / MAY follow [RFC 2119](https://www.rfc-editor.org/rfc/rfc2119).
These documents are the security **target**. Each rule says where the app stands today. They
add no product rules: `SPEC-API.md` remains the source of truth, and a gap becomes work only
after it is in `SPEC-API.md` with an acceptance criterion and the user has reviewed it (CLAUDE.md §5).

## Start here

| If you are… | Read |
|---|---|
| Any developer, first day | [developer-rules](developer-rules.md) |
| Writing an endpoint, page or form | [02 OWASP application security](02-owasp-application-security.md) |
| Touching login, passwords, sessions or 2FA | [03 Authentication, 2FA, sessions](03-authentication-2fa-and-sessions.md) |
| Deciding who may do what; adding classes, schools or admin tools | [04 Authorization and tenancy](04-authorization-roles-and-tenancy.md) |
| Designing a new feature, or adding a service, role or data | [01 Principles and threat model](01-principles-and-threat-model.md) · [threat-model template](threat-models/_template.md) |
| Calling another service or adding a CDN, email or integration | [05 Services and integrations](05-services-and-external-integrations.md) |
| Changing `Dockerfile` or `docker-compose.yml` | [06 Containers and Docker](06-containers-and-docker.md) |
| Choosing hosting; runtime settings; backups | [07 Hosting and runtime](07-hosting-and-runtime.md) |
| Opening ports; TLS, proxy, firewall | [08 Network, firewall and edge](08-network-firewall-and-edge.md) |
| Handling `.env`, keys, tokens or crypto code | [09 Secrets and cryptography](09-secrets-and-cryptography.md) |
| Adding or changing data about pupils; answering a parent | [10 Data protection and privacy](10-data-protection-and-privacy.md) · [data inventory](data-inventory.md) |
| Adding a package, setting up CI, releasing | [11 CI and supply chain](11-sdlc-ci-and-supply-chain.md) |
| Adding logging; something went wrong | [12 Logging, audit, incidents](12-logging-audit-and-incident-response.md) · [runbooks](runbooks/) |
| Adding or changing a business rule (reads, loans, import, undo) | [13 Business logic and fraud](13-business-logic-and-fraud.md) |
| Writing security tests | [14 Security testing](14-security-testing.md) · [ASVS L2 matrix](asvs-l2-matrix.md) |
| Not sure what was decided | [15 Open decisions](15-open-decisions.md) |
| Opening a PR or committing | [PR checklist](checklists/pr-security-checklist.md) |
| Preparing to go online | [Go-live checklist](checklists/go-live-checklist.md) |

## Scope

- **Users:** one teacher (Ms Dervishi, class 3B), one shared password. No pupil or parent accounts.
- **Deployables:** the `api` container (Express, also serves `web/`) and the `db` container (PostgreSQL 16), started with Docker Compose.
- **Data stores:** the `lexojme` database (pupils, books, reads, loans, settings, sessions); `lexojme_test` for tests; JSON exports the teacher saves.
- **Out of scope:** payments and card data (none), email and SMS (none), pupil accounts, several schools (SPEC-API §6), and hosting on the internet, which these documents prepare for but don't do.

## Reference standards

[OWASP Top 10:2025](https://owasp.org/Top10/) · [OWASP API Security Top 10:2023](https://owasp.org/API-Security/) ·
[OWASP ASVS 5.0](https://owasp.org/www-project-application-security-verification-standard/), Level 2 ([matrix](asvs-l2-matrix.md)) ·
[NIST SP 800-63B](https://pages.nist.gov/800-63-4/sp800-63b.html) (passwords, 2FA, sessions) ·
[NIST SP 800-218 SSDF](https://csrc.nist.gov/pubs/sp/800/218/final) (development process) ·
[CIS Benchmarks](https://www.cisecurity.org/cis-benchmarks) for Docker and PostgreSQL ·
Albania's personal data protection law and the GDPR (to confirm with the school, doc 10).

## What changed

- **v0.1 (2026-12-11):** first version. 17 documents aligned with the intern-training slides
  ("Security .md Files"), plus the checklists, data inventory, ASVS matrix, threat-model
  template and runbooks. Statuses checked against the code at commit `e2e4a31`.

## Exceptions

A rule may be broken only with a written exception:
1. Record it in [15-open-decisions.md](15-open-decisions.md) §2 and in `SPEC-API.md` §8: the rule, the reason, the scope, the compensating control, an **expiry ≤ 90 days**, and the approver. Once the repository uses GitHub issues, also open an issue labelled `security-exception`.
2. **Approver:** the repository owner. Nobody approves their own exception in a team of more than one.
3. In code, put the marker next to the exception: `// SECURITY-EXCEPTION: <doc 15 D-id>`.
4. On expiry, renew it with a reason, or fix the gap.

The current exceptions (one shared password, no 2FA, no HTTPS, no argon2id, no CSRF token) are
listed in doc 15 §2. Their expiry is 2027-03-11.

## Reporting a vulnerability

- Report **privately** to the repository owner. Never in PR titles, commit messages, public issues or chat.
- Include how to reproduce it on a local copy (`docker compose up`) with the sample class (`npm run seed`). **Never** include real pupils' names or a copy of a real database.
- The owner answers within 7 days. A fix comes with a test and a row in the threat register (doc 01).
- Once the app is online, publish `/.well-known/security.txt` with the contact and an expiry date (go-live checklist).
