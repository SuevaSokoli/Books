# 10: Data protection and privacy

Lexojmë! stores personal data about **children**. This document says what the app does and what
developers must do. It is not legal advice: everything about the law is **to confirm with the
school's legal or data-protection contact** (Q16 in doc 15).

## 1. Legal context (to confirm with legal)

- Albania's law on personal data protection, which follows the GDPR model.
- The GDPR, if data is processed in the EU (e.g. EU hosting) or the school falls under it.
- School rules on pupil records.
Children's data needs extra care under all of these.

## 2. Data classification

| Class | Examples in Lexojmë! | Controls |
|---|---|---|
| **Public** | App name, the frontend files | None needed |
| **Internal** | Books, class name, reading goal, source code | Login to change; not published |
| **Confidential** | Pupil first names, genders, reading records, loans, JSON exports, backups | Login; tenant isolation (later); never in logs; synthetic data in dev and tests; encrypted backups |
| **Restricted** | Teacher password, session tokens, database password, future TOTP secrets | Never stored in clear (hash or encrypt); never logged; `.env` only |
| **Prohibited** | Surnames, birth dates, photos of pupils, health or special needs, grades, ID numbers, parents' contacts, card data | Never entered or stored (rule 20); adding one needs a spec change and the school's agreement |

Column-by-column list: [data-inventory.md](data-inventory.md).

## 3. Data minimisation

- Only what the chart needs: first name, optional gender (picks the girl/boy avatar), reading records, loans.
- Structured fields only: there is no free-text "notes" field about a pupil, and none may be added without a spec change.
- Synthetic data only outside the real database: the sample class in `api/src/db/demo-data.ts` (rule 21).
- No analytics, tracking or third-party scripts (doc 05).

## 4. Retention

| Data | Kept for | Deleted by |
|---|---|---|
| Class data | The school year + up to 3 months (proposed) | The teacher exports if the school wants, then wipes (`DELETE /api/state`) |
| A pupil who leaves | Until the teacher deletes them | `DELETE /api/pupils/:id` (also deletes reads and loans, AC11) |
| Sessions | 12 h | Deleted at the next login |
| Security logs (future) | 90 days (proposed) | Log rotation (doc 12) |
| Backups (future) | 30 daily + 12 monthly (proposed) | Backup job (doc 07) |
| JSON exports on the teacher's devices | The teacher's responsibility | The teacher |

The real periods are the school's decision: Q14 in doc 15. Until then, the secure default is
**delete nothing automatically**, keep backups encrypted, and keep no copies outside the app.

## 5. People's rights

Requests come from parents and are answered by the **school** within **one month**. The app makes them easy:

| Right | How | Who |
|---|---|---|
| Access | Show or print the pupil's records (parents' report in the frontend) | Teacher |
| Correction | Edit the name (`PATCH /api/pupils/:id`) or remove a wrong record | Teacher |
| Deletion | `DELETE /api/pupils/:id`; backups keep it until they expire, so say so | Teacher; maintainer for backups |
| Export | Printed report, or the JSON export filtered to that pupil by hand | Teacher |

## 6. Roles of the parties

- **Controller:** the school (decides why and how reading is recorded).
- **User:** the class teacher.
- **Processor:** whoever hosts the app for the school; needs a written processing agreement (Q16).
- **Developers:** never see real data.

## 7. Breach handling

Steps in doc 12 §6. If pupil data may have leaked (lost tablet with an open session, leaked
backup, unauthorized access): tell the school **at once**; the controller has **72 hours** to
notify the data-protection authority when there is a risk to the children, and decides whether to
tell parents.

## 8. Payments

Out of scope: Lexojmë! takes no payments. Card numbers and bank details are Prohibited data and
are never entered or stored.
