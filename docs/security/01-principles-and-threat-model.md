# 01: Principles and threat model

Why we do security in Lexojmë!: what we protect, and from whom. Update this document when a
service, role or kind of data is added. Rules are cited by number from
[developer-rules.md](developer-rules.md).

## 1. Principles

1. **Deny by default.** Every route is closed unless the spec opens it.
2. **Least privilege.** Each part gets only the access it needs: the API's database role, the container user, a future role.
3. **Tenant isolation first.** When a second class exists, no query runs without its class (doc 04).
4. **The server is the truth.** The UI's checks are for comfort; the server validates and decides.
5. **Fail closed.** If the database, a session check or the config fails, refuse.
6. **Defense in depth.** Zod *and* database constraints; `SameSite` *and* CORS *and* JSON bodies; `esc()` *and* CSP.
7. **Secure defaults.** A fresh clone is safe without extra steps: login required, short passwords refused.
8. **Collect less.** Store only what the reading chart needs: children's data is never "nice to have".
9. **Keep it simple.** Few packages, plain SQL, Node's `crypto`.
10. **No secrets in code.** `.env` only, validated at start-up, never logged.
11. **Prove it with a test.** Every control that matters has an acceptance criterion and a test.

## 2. Assets

Data classes are defined in doc 10 §2.

| Asset | Why it matters | Class |
|---|---|---|
| Pupil names and genders | Personal data of children | Confidential |
| Reading records and loans | Show a child's activity and progress | Confidential |
| Teacher password (`TEACHER_PASSWORD`) | Opens all class data | Restricted |
| Session tokens | Equal to the password for up to 12 h | Restricted |
| Database password, `.env` | Bypasses the API entirely | Restricted |
| Database volume and backups | Hold all of the above | Confidential |
| Source code and repository | A planted change reaches every copy | Internal |
| Books, class name, goal | Not personal | Internal |
| Availability of the chart | The teacher has 10–20 s between lessons | — |

## 3. Attackers

| Actor | Can | Wants |
|---|---|---|
| External attacker | Reach the app once online; scan; guess passwords | Data or vandalism |
| Someone on the school Wi-Fi | Read unencrypted traffic; shares the school's public IP | The password or the cookie |
| Logged-in user misusing a session (a pupil at the open tablet) | Everything the teacher can do | Change records, see classmates' data |
| Other tenant (future: another class or school) | A valid session for their own class | Another class's data |
| Insider (operator, developer) | Database, logs, backups | Curiosity, mistakes |
| Hijacked package or image | Code execution in the API | All secrets and data |
| Malicious website the teacher visits | Make the browser send requests, frame the app | Act with the teacher's session |
| Bad external API (future) | Send crafted replies | Inject data |

## 4. Trust boundaries

```mermaid
flowchart LR
  Browser["Browser / tablet"] -->|TB1 HTTP today, HTTPS online| API["api container: Express + web/"]
  API -->|TB2 SQL, Compose network| DB[("db container: PostgreSQL 16")]
  Host["Docker host"] -.->|TB3 published ports, volume| DB
  Dev["Developer"] -->|TB4 git push| Repo["GitHub repository"]
  Repo -->|TB5 clone, npm ci, image pull| Host
```

| Boundary | What crosses it | Controls |
|---|---|---|
| TB1 Browser ↔ API | Password, session cookie, every request | Login + session guard, Zod, `SameSite=Strict` cookie, CORS one origin, 2 MB limit; HTTPS online (doc 08) |
| TB2 API ↔ database | SQL and all data | Bound parameters, constraints, transactions; least-privilege role (target, doc 06) |
| TB3 Host ↔ database | Port `5433`, the `pgdata` volume | Today: password only, port open on all interfaces (T10). Target: no published port |
| TB4 Developer ↔ repository | Code, config, test data | `.gitignore`, review, synthetic data, no `.env` |
| TB5 Repository/registries ↔ host | Packages and images | Lockfile, `npm ci`, official images; scanning (doc 11) |

## 5. Threat register

IDs are never renumbered or reused; a threat that no longer applies is marked so. Ranked by
impact on the class: data disclosure or loss first.

| ID | Threat | Actor | Asset | Controls | Status | Doc |
|---|---|---|---|---|---|---|
| T02 | Password or cookie read off the network (no HTTPS) | Wi-Fi | Password, session | Local only today; `COOKIE_SECURE` ready | ✘ online | 08 |
| T10 | Direct database access through the published port | Wi-Fi, external | Database | None: `5433` on all interfaces, default password | ✘ | 06, 08 |
| T01 | Online password guessing | External, pupil | Password | 5 wrong per IP / 15 min; ≥ 8 characters | ◐ | 03 |
| T08 | Teacher password leaked, reused or weak | External, insider | Password | `.env` not committed; never logged; no 2FA | ◐ | 03, 09 |
| T11 | Whole class wiped or replaced (`PUT`/`DELETE /api/state`) | Pupil with session | Records | Frontend confirmation, in-browser undo | ◐ | 13 |
| T03 | Session theft through XSS | External, pupil | Session | `HttpOnly` cookie; `esc()`; no CSP yet | ◐ | 02 |
| T04 | Stored XSS through a name, title or author | Pupil with session | Teacher's browser | Zod lengths; `esc()` before `innerHTML` | ◐ | 02 |
| T09 | Database copy or backup leaked | Insider | All data | Only token hashes stored; minimal data; no encrypted backups | ◐ | 07, 09 |
| T07 | Session left open on the shared tablet | Pupil | Records | Cookie ends with the browser; 12 h max; logout; no idle timeout | ◐ | 03 |
| T20 | One class or school sees another's data | Other tenant | Records | One class only | — | 04 |
| T06 | SQL injection | External | Database | Bound parameters in repositories | ✅ | 02 |
| T05 | CSRF from another site | Malicious site | Records | `SameSite=Strict`, JSON bodies, one CORS origin | ✅ | 02 |
| T18 | A route left unprotected | Developer mistake | All data | One guard before all routes; unknown paths 401 | ✅ | 04 |
| T16 | Real pupils' names committed to git | Developer | Pupil data | Synthetic data only; review | ✅ | 10 |
| T14 | Malicious or vulnerable dependency or image | Hijacked package | Everything | Few packages, lockfile; no scanning | ◐ | 11 |
| T17 | Lockout used against the teacher (shared school IP), or reset by restarting the API | Pupil, external | Availability | In-memory counter per IP | ◐ | 03 |
| T19 | Attack goes unnoticed (no security log) | Any | All | None | ✘ | 12 |
| T15 | Clickjacking | Malicious site | Records | None (`frame-ancestors` missing) | ✘ | 02 |
| T12 | Oversized or malformed requests | External | Availability | 2 MB body, array and string limits | ◐ | 02, 08 |
| T13 | Error responses leak internals | External | Code, DB | One error format, no stack | ✅ | 02 |

## 6. Threat modelling for new work

**When:** before the spec of a new endpoint, a new field with personal data, a new kind of
user, a new place data goes (export, email, backups, another service), or any change to
hosting, ports or secrets.

**How (30 minutes, with the security owner):**
1. Copy [threat-models/_template.md](threat-models/_template.md) to `threat-models/<feature>.md`.
2. Draw the data flow on top of TB1–TB5 and mark each crossing.
3. Ask STRIDE at each crossing: Spoofing, Tampering, Repudiation, Information disclosure, Denial of service, Elevation of privilege. Always ask "could another class see this?".
4. Turn each control into a testable requirement, then into an acceptance criterion in `SPEC-API.md` §7.
5. Add new threats here with the next free id (T21…), and link the threat model from the commit or PR.
