# 15: Open decisions and secure defaults

Until a question is answered, build the **secure default**. Never delete a row: mark it
decided. Code that depends on one carries `// TODO(security): <question> (doc 15 / Qnn)` (rule 27).
When a question is answered: record it in `SPEC-API.md` §8 (with acceptance criteria if it adds a
rule), move it to §2 here, update the affected docs, and add a line to the decision log.

## 1. Open questions with security impact

| Q | Question | Impact | Secure default until answered | Docs |
|---|---|---|---|---|
| Q1 | When does the app go online, and who hosts it? | Everything in 06–08 becomes MUST | Stay local; don't expose it | 07, 08 |
| Q2 | 2FA before going online, or only with accounts? | Shared password is the weakest point (T01, T08) | Don't go online without 2FA or an approved exception | 03 |
| Q3 | May we add an argon2id package? | Needed once passwords are stored | No stored passwords (today's design) | 03, 09 |
| Q4 | Idle timeout of 30 min? | Open tablet in class (T07) | Browser-close + 12 h (today) | 03 |
| Q5 | Refuse unknown fields (`z.strictObject`) instead of stripping them (SPEC-API §5)? | Mass assignment, clearer errors | Strip (as specified): unknown fields can't be stored either way | 02 |
| Q6 | Step-up for replace, wipe and demo? | Destroying the class (T11) | Confirmation + undo (today) | 03, 13 |
| Q7 | Login throttling in the database and per account? | Restart resets it; shared school IP (T17) | In memory per IP (today) | 03 |
| Q8 | Security headers in `app.ts`, at the edge, or both? | XSS, clickjacking (T03, T15) | `app.ts`, so they also apply locally | 02 |
| Q9 | Bind development ports to `127.0.0.1`? | Database open to the local network (T10) | Don't run on shared networks with `.env.example` values | 06, 08 |
| Q10 | Non-root user and a production stage in the Dockerfile? | Root in the container | Dev image locally only | 06 |
| Q11 | Add the security log and audit events? | Attacks unnoticed (T19) | — (nothing to fall back on) | 12 |
| Q12 | CI on GitHub, and which tools? | Manual gate can be skipped | Run the gate by hand before every commit | 11 |
| Q13 | Refuse future dates in `PUT /api/state`? | Faked progress (BL4) | Accept, as today | 13 |
| Q14 | Retention for class data, logs, backups (the school decides) | Storage limitation | Delete nothing automatically; no copies outside the app | 10, 12 |
| Q15 | Several classes or teachers? May a school admin change class data? | Roles and isolation become MUST | One class, one teacher | 04 |
| Q16 | Who is the school's data-protection contact? Processing agreement with the host? | 72-hour breach deadline | Tell the head teacher at once | 10, 12 |
| Q17 | Raise the `TEACHER_PASSWORD` minimum from 8 (to 12 with 2FA, 15 without)? | Guessing (T01) | Choose ≥ 15 characters anyway | 03, 09 |
| Q18 | Keep `GET /api/health` public, or only for the edge and monitoring? | Small information leak (up/down) | Public, revealing only up/down (today) | 05 |
| Q19 | Fix deadlines: critical 7, high 30, medium 90 days? | Patching speed | Use the proposed values | 06, 11 |
| Q20 | Is the GitHub repository public or private; 2FA on accounts with write access? | Which GitHub features are free; account takeover | Treat it as public: nothing secret or personal in it | 11 |

## 2. Security decisions

From `SPEC-API.md` §8. **Exceptions** (break a standard rule) expire **2027-03-11** (README).

| D | Decision | Reason | Date | Who | Exception? |
|---|---|---|---|---|---|
| D01 | One teacher password in `.env`; no accounts, roles or 2FA | One user; accounts would add sign-up and storage for nobody | 2026-12-10 | the user | yes: 2FA (doc 03), roles (doc 04) |
| D02 | Sessions in a `sessions` table, only the SHA-256 of the token stored | Survive restarts; a database copy can't log in | 2026-12-10 | the user | no |
| D03 | A login lasts until the browser closes, at most 12 h | Shared tablet | 2026-12-10 | the user | no |
| D04 | Node `crypto` only; the password compared as SHA-256 with `timingSafeEqual`; no slow hash | The password is never stored; rate limit slows guessing | 2026-12-10 | the user | yes: argon2id (doc 03, doc 09) |
| D05 | No CSRF token | `SameSite=Strict`, JSON-only writes, one CORS origin | 2026-12-10 | the user | yes: slides ask for a token or `Origin` check (doc 02 §6) |
| D06 | HTTPS, hosting and backups out of scope; local only | Assignment runs on `localhost` | 2026-12-09 | the user | yes: H1, H2, H6 (doc 07) |
| D07 | CORS for one origin, small own middleware | No extra package | 2026-12-09 | the user | no |
| D08 | Separate `lexojme_test` database | Tests never touch class data | 2026-12-09 | the user | no |
| D09 | Login rate limit 5 wrong per IP per 15 min, in memory | Simple; no package | 2026-12-10 | the user (limits shown for review) | no (Q7 open) |

## 3. Assumptions

To confirm; if one turns out false, revisit the docs named.
- A1: Only one teacher uses the app, from a school tablet or their own devices (03, 04).
- A2: The school is the controller and agrees to the data listed in doc 10 (10).
- A3: The app is used only during school hours, so maintenance can happen in the evening (07).
- A4: The school's internet uses one public IP for all devices (03 §5, T17).
- A5: No pupil uses the app on their own; pupils only see it on the teacher's tablet or the projector (01, 13).

## Decision log

- 2026-12-09: D06, D07, D08 decided by the user; SPEC-API §8 updated.
- 2026-12-10: D01–D05 and D09 decided by the user; SPEC-API §3.0, §4 rule 8 and §8 updated.
- 2026-12-11: security documents v0.1 written; Q1–Q20 opened; exceptions given expiry 2027-03-11.
