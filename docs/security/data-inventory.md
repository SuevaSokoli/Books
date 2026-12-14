# Data inventory

**Owner:** the repository owner · **Reviewed:** 2026-12-11 (from `api/migrations/001_init.sql`, `002_sessions.sql`; SPEC-API §2) ·
Classes from [doc 10 §2](10-data-protection-and-privacy.md#2-data-classification). Never list real values here.

| Table.column | Class | Purpose | Retention | Encrypted | Masked |
|---|---|---|---|---|---|
| `pupils.id` | Internal | Link records | With the pupil | no | n/a |
| `pupils.name` | Confidential | Show who read what | School year (Q14) | no (disk only) | no: the teacher needs it |
| `pupils.gender` | Confidential | Girl/boy avatar | With the pupil | no | n/a |
| `pupils.color_index` | Internal | Avatar colour | With the pupil | no | n/a |
| `pupils.created_at` | Internal | Ordering | With the pupil | no | n/a |
| `books.*` | Internal | Catalogue | School year | no | n/a |
| `reads.pupil_id`, `reads.book_id`, `reads.date` | Confidential | The reading chart | School year (Q14) | no | n/a |
| `loans.pupil_id`, `loans.book_id`, `loans.date` | Confidential | Class library | Until returned | no | n/a |
| `settings.*` | Internal | Class name, goal, demo flag, last book | With the class | no | n/a |
| `sessions.token_hash` | Restricted | Login | 12 h | hashed (SHA-256) | n/a |
| `sessions.created_at`, `sessions.expires_at` | Internal | Login | 12 h | no | n/a |
| `schema_migrations.*` | Internal | Migrations | Permanent | no | n/a |
| `.env` `TEACHER_PASSWORD` | Restricted | Login | Until rotated | not stored in the database | n/a |
| JSON exports (teacher's device) | Confidential | Backup, moving devices | The teacher | no | no |

**Who can see it:** everything above, through the app: the one teacher. The database directly: the
maintainer. No reveal logging exists yet (doc 12).

## Rules

- Every Restricted value is hashed or encrypted, never shown again, and never logged.
- No Prohibited data (doc 10 §2) appears in this table; if a column would need it, stop and ask.
- Update this file in every change that adds a column with personal data (PR checklist).
