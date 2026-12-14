# 04: Authorization, roles and tenant isolation

Who may do what, and how classes (tenants) are kept apart. **Today:** one teacher, one class;
a valid session is the only permission (rule 4). Roles and tenants are out of scope (SPEC-API §6).
Everything marked — becomes MUST before a second user or a second class exists (Q15 in doc 15).

## 1. Roles

| Role | Side | Description |
|---|---|---|
| `teacher` | school | Manages their own class(es): pupils, books, reads, loans, settings |
| `school_admin` | school | Manages the school's teacher accounts; reads all classes of the school |
| `operator` | back office | Runs hosting, backups and restores; sees no pupil data in daily work |

Today only `teacher` exists, as the one shared password. Pupils and parents have no accounts.

## 2. Permission matrix

Permissions are `resource:action`. ✓ allowed · – refused · * depends on a doc 15 question.

| Permission | Endpoints | teacher | school_admin | operator |
|---|---|---|---|---|
| `class:read` | `GET /api/state`, `/books`, `/books/:id`, `/pupils`, `/settings` | ✓ own class | ✓ own school | – |
| `read:write` | `POST /api/reads`, `DELETE /api/reads/:pupilId/:bookId` | ✓ | – | – |
| `loan:write` | `POST /api/loans`, `DELETE /api/loans/:bookId/:pupilId` | ✓ | – | – |
| `book:write` | `POST`/`PATCH`/`DELETE /api/books…` | ✓ | ✓* | – |
| `pupil:write` | `POST /api/pupils`, `PATCH /api/pupils/genders`, `PATCH`/`DELETE /api/pupils/:id` | ✓ | ✓* | – |
| `settings:write` | `PATCH /api/settings` | ✓ | ✓* | – |
| `class:replace` | `PUT /api/state`, `DELETE /api/state`, `POST /api/state/demo` (step-up, doc 03 §8) | ✓ | ✓* | – |
| `account:manage` | future account endpoints | – | ✓ own school | – |
| `audit:read` | future security log view | – | ✓ own school | ✓ (no pupil names) |
| `backup:restore` | Compose commands, never an endpoint | – | – | ✓ |
| public | `GET /api/health`, `POST /api/auth/login` | ✓ | ✓ | ✓ |

\* Whether a school admin may change class data: Q15 in doc 15.

## 3. Enforcement

- MUST: one global guard denies every route by default. Today `requireSession` in `api/src/app.ts` runs before all routes except health and login; unknown `/api` paths answer 401. ✅
- MUST (target): every route declares its permission, e.g. `router.post('/', allow('book:write'), …)`; the guard checks **permissions, never role names**.
- MUST (target): a test lists every registered route and fails for a route without a permission (doc 14 §2.1).
- MUST: the public list (health, login) lives in SPEC-API §3 and changes only through a spec review.
- A valid session without the permission → **403** `forbidden` (a new code: SPEC-API change first).

## 4. Tenant isolation

- MUST: the class id comes **only from the session** (rule 5), never from the body, query or a header.
- MUST: the class is part of every query, `WHERE id = $1 AND class_id = $2`, never read-then-compare in code.
- MUST: another class's object → **404**, the same as a missing one (rule 6), so ids can't be probed.
- MUST: `PUT /api/state` refuses ids that belong to another class instead of overwriting them.
- SHOULD: PostgreSQL row-level security as a second wall, with the API role without `BYPASSRLS`.
- Data model (new migrations): `schools`, `classes`, `class_id NOT NULL` on every class table; `UNIQUE (class_id, title_key)`.
- Tests: two classes A and B in the fixtures; every route tested from A against B's ids (doc 14 §2.3).

## 5. Admin separation

- Back-office work (backups, restores, migrations, logs) runs **outside** the teacher app: Compose commands today, a separate app on its own domain and its own session cookie later.
- Separate database roles: owner/migrations vs. the API's read-write role (doc 06).
- No support login "as the teacher".

## 6. Accountability

- Every privileged action writes an audit event (doc 12 §4): `class.replaced`, `class.wiped`, `pupil.deleted`, and later `account.*`, `auth.2fa.reset`, `backup.restored`.
- Four-eyes approval is not needed for one school; reconsider if operators restore data for several schools.
