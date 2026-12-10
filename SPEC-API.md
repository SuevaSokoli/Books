# SPEC-API — "Lexojmë!" backend

> Companion to [SPEC.md](SPEC.md) (the product and UI spec). This file covers the server: what it stores, what it accepts and what it answers.
> Read it before writing or changing any backend code. If the code and this spec disagree, fix the spec first, then the code.

---

## 1. Goal

Ms Dervishi's reading chart currently lives in one browser's `localStorage`, so it is lost when the browser data is cleared and can't be opened from another device. The backend stores pupils, books, reading records and class-library loans in PostgreSQL behind a small JSON API, and the existing frontend reads and writes through it. Because the app will also be used outside the school network, only someone with the teacher password can read or change the data.

---

## 2. Data model

PostgreSQL 16. Tables are created only by migrations (`api/migrations/*.sql`). Dates are `date` and travel as `"yyyy-mm-dd"` strings. All text is tidied before it is stored: runs of whitespace become one space, and leading and trailing spaces are removed.

### `pupils`
| Field | Type | Limits |
|---|---|---|
| `id` | text, PK | 1–64 characters. Chosen by the client (see Decisions) or by the server if missing |
| `name` | text, not null | 1–100 characters after tidying |
| `gender` | char(1), nullable | `'f'` or `'m'` |
| `color_index` | integer, not null, default 0 | 0–7 (avatar colour) |
| `created_at` | date, not null, default today | |

### `books`
| Field | Type | Limits |
|---|---|---|
| `id` | text, PK | 1–64 characters |
| `title` | text, not null | 1–200 characters after tidying |
| `title_key` | text, not null, **unique** | Title in lower case, without accents and with single spaces. `"Çarli"` and `"carli"` give the same key |
| `author` | text, not null, default `''` | 0–120 characters (optional) |
| `created_at` | date, not null, default today | |

### `reads` (a pupil has read a book)
| Field | Type | Limits |
|---|---|---|
| `pupil_id` | text, FK → `pupils.id`, **ON DELETE CASCADE** | |
| `book_id` | text, FK → `books.id`, **ON DELETE CASCADE** | |
| `date` | date, not null, default today | |
| PK | (`pupil_id`, `book_id`) | A pupil reads a given book at most once |

### `loans` (a class-library book is at a pupil's home)
| Field | Type | Limits |
|---|---|---|
| `book_id` | text, FK → `books.id`, ON DELETE CASCADE | |
| `pupil_id` | text, FK → `pupils.id`, ON DELETE CASCADE | |
| `date` | date, not null, default today | |
| PK | (`book_id`, `pupil_id`) | |

### `settings` (exactly one row, `id = 1`)
| Field | Type | Limits |
|---|---|---|
| `class_name` | text, not null, default `'3B'` | 1–20 characters |
| `goal` | integer, not null, default 150 | 1–100000 (class reading goal) |
| `is_demo` | boolean, not null, default false | true while the sample data is loaded |
| `last_book_id` | text, nullable, FK → `books.id`, ON DELETE SET NULL | Book shown in "Vazhdo me…" |

### `sessions` (who is logged in)
| Field | Type | Limits |
|---|---|---|
| `token_hash` | text, PK | SHA-256 (hex) of the session token. The token itself is never stored |
| `created_at` | timestamptz, not null, default `now()` | |
| `expires_at` | timestamptz, not null | `created_at` + 12 hours |

### `schema_migrations`
Written by the migration runner: `name text PK`, `applied_at timestamptz`.

### Relations
```
pupils 1 ── * reads * ── 1 books
pupils 1 ── * loans * ── 1 books
settings.last_book_id ──> books (optional)
```
Deleting a pupil or a book deletes their reads and loans. Deleting the book in `last_book_id` sets it to null. `sessions` stands alone: it isn't linked to any other table.

---

## 3. Endpoints

Base path `/api`. JSON in and out. Field names are camelCase (`colorIndex`, `createdAt`, `pupilId`…), the same as the old `localStorage` state, so the frontend keeps its shapes.

**Error body (every error):** `{ "error": "<code>", "message": "<Albanian text>", "details"?: ... }`

| Code | Status | When |
|---|---|---|
| `validation` | 400 | The body, params or query fail the Zod schema. `details` = Zod `flatten()` output |
| `invalid_json` | 400 | The body is not valid JSON |
| `unauthorized` | 401 | No valid session: the cookie is missing, unknown, logged out or expired |
| `wrong_password` | 401 | Only from `POST /api/auth/login`: the password is wrong |
| `not_found` | 404 | The resource in the URL, or one the body refers to, doesn't exist |
| `title_exists` | 409 | Another book already has this title (case and accents ignored) |
| `id_exists` | 409 | A resource with the client-given `id` already exists |
| `too_many_attempts` | 429 | Only from `POST /api/auth/login`: 5 wrong passwords from this address in the last 15 minutes |
| `internal` | 500 | Anything unexpected. Logged on the server; no details are sent |
| `db_down` | 503 | Only from `/api/health`: the database doesn't answer |

No error response ever contains a stack trace.

**Login required:** every `/api` route needs a valid session cookie, except `GET /api/health` and `POST /api/auth/login`. Without one the answer is 401 `unauthorized`, before any validation or lookup. The frontend files (`/`, `/js/…`, `/css/…`) stay public: they contain no class data.

### 3.0 Login
The session cookie is `lexojme_session=<token>; HttpOnly; SameSite=Strict; Path=/`, with **no `Max-Age` or `Expires`**: the browser forgets it when it closes. `Secure` is added when `COOKIE_SECURE=true`. The token is 32 random bytes in base64url.

| Endpoint | Input | Success | Errors |
|---|---|---|---|
| `POST /api/auth/login` | `{ password }`, a string of 1–200 characters | **204**, with the session cookie in `Set-Cookie` | 400 `validation` (missing, empty, not a string, > 200)<br>401 `wrong_password` (no cookie is set)<br>429 `too_many_attempts` |
| `POST /api/auth/logout` | — (the cookie) | **204**. Deletes the session and clears the cookie (`Max-Age=0`) | 401 `unauthorized` (no valid session: missing, unknown, already logged out or expired) |
| `GET /api/auth/me` | — (the cookie) | **200** `{ "loggedIn": true }` | 401 `unauthorized` |

### 3.1 Health
| | |
|---|---|
| `GET /api/health` | **200** `{ "status": "ok", "db": "up" }` when `SELECT 1` succeeds<br>**503** `{ "error": "db_down", "message": "…", "status": "error", "db": "down" }` when the database doesn't answer within 3 s |

### 3.2 Books (main resource: full CRUD)
A book in responses: `{ id, title, author, createdAt, readerCount }`.

| Endpoint | Input | Success | Errors |
|---|---|---|---|
| `GET /api/books` | — | **200** array of books, sorted by title (Albanian collation) | — |
| `GET /api/books/:id` | `id` in the path | **200** book | 404 `not_found` |
| `POST /api/books` | `{ id?, title, author? }` | **201** the new book (`readerCount: 0`) | 400 `validation` (title missing, empty after tidying or > 200; author > 120; id > 64)<br>409 `title_exists`<br>409 `id_exists` |
| `PATCH /api/books/:id` | `{ title?, author? }`, at least one | **200** the updated book | 400 `validation` (empty body or bad fields)<br>404 `not_found`<br>409 `title_exists` (another book has the title; renaming a book to its own title in different case is allowed) |
| `DELETE /api/books/:id` | — | **200** `{ "deletedReads": n }` | 404 `not_found` |

### 3.3 Pupils
A pupil in responses: `{ id, name, gender?, colorIndex, createdAt }`.

| Endpoint | Input | Success | Errors |
|---|---|---|---|
| `GET /api/pupils` | — | **200** array sorted by name | — |
| `POST /api/pupils` | `{ pupils: [{ id?, name }], className? }`. 1–100 pupils | **201** `{ pupils: [...] }` the created pupils | 400 `validation`<br>409 `id_exists` |
| `PATCH /api/pupils/genders` | `{ genders: { "<pupilId>": "f" \| "m" } }` | **200** `{ updated: n }` (unknown ids are ignored) | 400 `validation` |
| `PATCH /api/pupils/:id` | `{ name }` | **200** the pupil | 400 `validation`<br>404 `not_found` |
| `DELETE /api/pupils/:id` | — | **204** | 404 `not_found` |

### 3.4 Reading records
| Endpoint | Input | Success | Errors |
|---|---|---|---|
| `POST /api/reads` | `{ bookId, pupilIds: [1–200 ids], setLast?: boolean = true }` | **201** `{ bookId, added: n }`. `n` counts only the new records | 400 `validation`<br>404 `not_found` (the book or **any** pupil doesn't exist; nothing is saved) |
| `DELETE /api/reads/:pupilId/:bookId` | — | **204** | 404 `not_found` (no such record) |

### 3.5 Class-library loans
| Endpoint | Input | Success | Errors |
|---|---|---|---|
| `POST /api/loans` | `{ bookId, pupilId }` | **201** `{ bookId, pupilId, date }` new loan<br>**200** the same body if this pupil already has this book | 400 `validation`<br>404 `not_found` |
| `DELETE /api/loans/:bookId/:pupilId?read=true\|false` | `read` defaults to `false` | **200** `{ marked: boolean }` (`true` if a new reading record was added) | 400 `validation` (bad `read`)<br>404 `not_found` (no such loan) |

### 3.6 Settings
| Endpoint | Input | Success | Errors |
|---|---|---|---|
| `GET /api/settings` | — | **200** `{ className, goal, isDemo, lastBookId }` | — |
| `PATCH /api/settings` | any of `{ className, goal, isDemo, lastBookId }` | **200** settings | 400 `validation`<br>404 `not_found` (`lastBookId` is not a book) |

### 3.7 Whole state (load, import, undo, demo)
State body: `{ version: 1, pupils, books, reads, loans, settings }`. Books here have no `readerCount`.

| Endpoint | Input | Success | Errors |
|---|---|---|---|
| `GET /api/state` | — | **200** state | — |
| `PUT /api/state` | a state (a backup file or an undo snapshot) | **200** the stored state | 400 `validation`<br>409 `title_exists` (two books in the body have the same title key) |
| `POST /api/state/demo` | — | **200** the sample class (28 pupils, 15 books) with `isDemo: true` | — |
| `DELETE /api/state` | — | **200** the empty state (settings back to defaults) | — |

---

## 4. Business rules

1. **One title, one book.**
   1. Tidy the title and work out its key: lower case, accents removed, single spaces.
   2. If another book already has that key, refuse with 409 `title_exists`.
   3. The database's unique index on `title_key` is the final guard, so two requests arriving together can't both succeed.
2. **A pupil reads a book only once.**
   1. `POST /api/reads` checks that the book and every pupil exist. If one doesn't, it saves nothing and returns 404.
   2. It inserts one record per pupil who hasn't read the book yet, dated today.
   3. Pupils who already read it are skipped, not errors. The answer says how many were really added.
   4. If `setLast` is true, the book becomes `lastBookId`.
3. **Deleting cleans up.** Deleting a book deletes its reading records and loans and returns how many reading records went. If it was `lastBookId`, that becomes null. Deleting a pupil deletes their records and loans.
4. **Records point to real things.** A reading record, a loan or `lastBookId` must point to an existing pupil and book (404 otherwise).
5. **Returning a loan.** Delete the loan. If `read=true` and the pupil hasn't read the book yet, add a reading record dated today in the same transaction.
6. **Replacing the state is all or nothing.** `PUT /api/state` validates the whole body, then deletes everything and inserts the new data in one transaction. Records in the body that point to a missing pupil or book are dropped, as the old import did, and repeated ids keep their first copy.
7. **The server decides "today"** for new records, in the `Europe/Tirane` time zone.
8. **Only the teacher gets in.**
   1. There is one password, `TEACHER_PASSWORD` in `.env` (at least 8 characters, or the server won't start). It is compared in constant time (`crypto.timingSafeEqual` on SHA-256 hashes) and never stored or logged.
   2. A right password creates a session that lasts until the browser closes, and at most **12 hours** after login. Then the teacher logs in again.
   3. Logging out deletes the session at once, so the same cookie no longer works.
   4. After **5 wrong passwords from one address within 15 minutes**, that address gets 429 until the 15 minutes are over, even with the right password. A successful login resets the count. The count is kept in memory, so restarting the API resets it.
   5. Expired sessions are deleted at the next login.

---

## 5. Edge cases

| Case | Example | What the API returns |
|---|---|---|
| Empty title | `{ "title": "   " }` | 400 `validation` (empty after tidying) |
| Missing title | `{ "author": "Dahl" }` | 400 `validation` |
| Title too long | 201 characters | 400 `validation` |
| Title with extra spaces | `"  Pipi   Çorapegjata "` | 201, stored as `"Pipi Çorapegjata"` |
| Same title, other case or accents | `"carli dhe fabrika e cokollates"` when `"Çarli dhe fabrika e çokollatës"` exists | 409 `title_exists` |
| Rename a book to its own title in other case | `"pinoku"` for `"Pinoku"` | 200 (same book, so no conflict) |
| Wrong type | `{ "title": 42 }`, `{ "goal": "150" }` | 400 `validation` |
| Odd numbers | `goal: 0`, `-5`, `1.5`, `1e9` | 400 `validation` (integer 1–100000) |
| Body is not JSON | `title=Pinoku` | 400 `invalid_json` |
| Empty PATCH | `{}` | 400 `validation` |
| Unknown fields | `{ "title": "X", "foo": 1 }` | Ignored (stripped by Zod) |
| Unknown id in the path | `GET /api/books/nope` | 404 `not_found` |
| Same pupil twice in one request | `pupilIds: ["p1", "p1"]` | 201, counted once |
| Pupil already read the book | `POST /reads` again | 201 `{ added: 0 }` |
| Empty pupil list | `pupilIds: []` | 400 `validation` |
| One unknown pupil among many | `["p1", "ghost"]` | 404, nothing saved |
| Delete a record that doesn't exist | `DELETE /api/reads/p1/b99` | 404 `not_found` |
| Client id already used | `POST /api/books { id: "b1", … }` when `b1` exists | 409 `id_exists` |
| Lend a book the pupil already has | `POST /api/loans` again | 200, same loan |
| Empty state | `PUT /api/state` with empty arrays | 200, everything cleared |
| Backup with dangling records | a read for a pupil not in the file | 200, that read dropped |
| Database down | any request | `/api/health` 503; other routes 500 `internal` |
| No cookie | `GET /api/state` | 401 `unauthorized` |
| No cookie and a bad body | `POST /api/books { "title": 42 }` | 401 `unauthorized` (login is checked first) |
| Made-up or logged-out cookie | `lexojme_session=abc` | 401 `unauthorized` |
| Session older than 12 hours | browser kept open overnight | 401 `unauthorized`; the frontend shows the login screen |
| Wrong password | `{ "password": "gabim123" }` | 401 `wrong_password`, no cookie |
| Password not a string | `{ "password": 12345678 }` | 400 `validation` |
| 6th try within 15 minutes after 5 wrong ones | right or wrong password | 429 `too_many_attempts` |
| Log out twice | `POST /api/auth/logout` again with the old cookie | 401 `unauthorized` (logout needs a valid session) |

---

## 6. Out of scope (this time)

- User accounts, several teachers, roles and permissions: there is one teacher password (§4 rule 8). Changing it means editing `.env` and restarting the API.
- "Forgot password" and changing the password from the app.
- More than one class, or more than one teacher.
- Live sync between open tabs or devices: other tabs see changes after a refresh.
- Offline use and the PWA (the frontend needs the API to be reachable).
- Undo history on the server: the browser keeps it for the current session only.
- Pagination, search on the server (the whole class fits in one response), rate limiting on anything except login.
- Deploying to the internet, HTTPS, backups of the database. Login alone doesn't make the app safe online: without HTTPS the password and the cookie travel in clear text. HTTPS comes first, with `COOKIE_SECURE=true`.
- The parents' report stays a frontend feature.

---

## 7. Acceptance criteria

Each sentence is true or false, and each one has exactly one test (`api/tests/`, the test name starts with the AC number).

| # | Criterion | Test file |
|---|---|---|
| AC1 | `GET /api/health` returns 200 with `db: "up"` when the database answers. | `health.test.ts` |
| AC2 | `GET /api/health` returns 503 with `db: "down"` when the database query fails. | `health.test.ts` |
| AC3 | `POST /api/books` with a title and no author returns 201 with the tidied title, `author: ""` and `readerCount: 0`, and the book is then in `GET /api/books`. | `books.test.ts` |
| AC4 | `POST /api/books` with a missing, blank or 201-character title returns 400 `validation` and creates nothing. | `books.test.ts` |
| AC5 | `POST /api/books` with a title that differs from an existing one only in case or accents returns 409 `title_exists`. | `books.test.ts` |
| AC6 | `GET /api/books/:id` returns the book with its `readerCount`, and returns 404 for an unknown id. | `books.test.ts` |
| AC7 | `PATCH /api/books/:id` changes the title, and returns 409 when the new title belongs to another book. | `books.test.ts` |
| AC8 | `DELETE /api/books/:id` removes the book and its reading records and returns `deletedReads` equal to how many there were. | `books.test.ts` |
| AC9 | Posting the same pupil and book to `POST /api/reads` twice leaves one record, and the second answer is `added: 0`. | `reads.test.ts` |
| AC10 | `POST /api/reads` with an unknown book or pupil returns 404 and saves no record. | `reads.test.ts` |
| AC11 | `DELETE /api/pupils/:id` removes the pupil's reading records too. | `reads.test.ts` |
| AC12 | After `PUT /api/state` with a snapshot, `GET /api/state` returns the same pupils, books, reads, loans and settings. | `state.test.ts` |
| AC13 | When the database closes the API's open connections (e.g. it restarts), the API keeps running and `GET /api/health` returns 200 again once the database answers. | `health.test.ts` |
| AC14 | Without a session cookie, `GET /api/state` returns 401 `unauthorized`, and `GET /api/health` still returns 200. | `auth.test.ts` |
| AC15 | `POST /api/auth/login` with the right password returns 204 and a `lexojme_session` cookie that is `HttpOnly` and `SameSite=Strict` and has no `Max-Age` or `Expires`; with that cookie `GET /api/state` returns 200. | `auth.test.ts` |
| AC16 | `POST /api/auth/login` with a wrong password returns 401 `wrong_password` and sets no cookie. | `auth.test.ts` |
| AC17 | With a valid session, `POST /api/auth/logout` returns 204, and afterwards the same cookie gets 401 `unauthorized` on `GET /api/state`; `POST /api/auth/logout` without a valid session returns 401 `unauthorized`. | `auth.test.ts` |
| AC18 | A session whose `expires_at` has passed gets 401 `unauthorized`. | `auth.test.ts` |
| AC19 | After 5 wrong passwords from one address, a 6th login from it returns 429 `too_many_attempts` even with the right password. | `auth.test.ts` |

Checklist (ticked when its test passes):
- [x] AC1 health 200 when the database answers
- [x] AC2 health 503 when the database query fails
- [x] AC3 create a book (tidied title, empty author, `readerCount: 0`)
- [x] AC4 missing, blank or too long title → 400, nothing created
- [x] AC5 same title in other case or accents → 409
- [x] AC6 get one book with `readerCount`; unknown id → 404
- [x] AC7 rename a book; another book's title → 409
- [x] AC8 delete a book and its reading records, `deletedReads` correct
- [x] AC9 marking the same pupil and book twice → one record, `added: 0`
- [x] AC10 unknown book or pupil → 404, nothing saved
- [x] AC11 deleting a pupil deletes their reading records
- [x] AC12 `PUT /api/state` then `GET /api/state` gives the same data
- [x] AC13 the API survives a database restart and health is 200 again afterwards
- [ ] AC14 no session → 401; health still 200
- [ ] AC15 right password → 204 + HttpOnly, SameSite=Strict session cookie that opens `/api/state`
- [ ] AC16 wrong password → 401 `wrong_password`, no cookie
- [ ] AC17 logout with a session → 204, then the old cookie → 401; logout without a session → 401
- [ ] AC18 expired session → 401
- [ ] AC19 5 wrong passwords → the 6th try is 429, even when right

---

## 8. Decisions and open questions

### Decisions
| Decision | Why |
|---|---|
| **Books** are the main resource with full CRUD | They have the clearest rule (unique titles) and every flow touches them. |
| Ids are text and **the client may send them** | The UI updates at once (the teacher has 10–20 seconds) and saves in the background. The server still validates them and refuses duplicates. |
| `title_key` column computed in TypeScript, with a unique index | It is the same `normalize()` the frontend uses, so both sides agree. Postgres `unaccent` would need an extension and could differ on some letters. |
| **Undo = `PUT /api/state` with the earlier snapshot** | The frontend already keeps snapshots; one transactional "replace everything" endpoint covers undo and import, with no inverse operation per action. Fine at class size (< 50 KB). |
| Re-marking a read is **not an error** (`added: 0`) | "Mark the whole class" must work even when some children already have the book. |
| Small SQL migration runner instead of a library | Plain `.sql` files that anyone can read; about 40 lines of code. |
| Express also serves `web/` | One address (`localhost:3000`): the frontend's own calls are same-origin, and there is nothing extra to start. |
| The sample class is loaded automatically **only into a brand-new database** (when `001_init.sql` was just applied); `npm run seed` reloads it on demand | Seeding "whenever the database is empty" would bring the demo back after the teacher clears everything on purpose and the container restarts. |
| A separate `lexojme_test` database | Tests empty the tables; they must never touch the class's data. |
| Run TypeScript with `tsx`, without a build step | Fewer moving parts for a school project; the types are still checked with `npm run typecheck`. |
| `TZ=Europe/Tirane` in the container | Otherwise a book marked at 00:30 would be dated yesterday (the container runs in UTC). |
| Three layers: **routes** (HTTP only), **services** (business rules, transactions), **repositories** (SQL only) | Course rule; each rule lives in one place and is easy to test. |
| CORS allowed only for `CORS_ORIGIN` (default `http://localhost:3000`), with a small middleware instead of the `cors` package | Course rule; the frontend is served from the same address, so nothing else needs access. No extra package. |
| `/api/health` answers **503** when the database is down | The requirement is "200 only when the database answers". 503 Service Unavailable is the standard code for that, and it is the only status outside the usual list (200, 201, 204, 400, 404, 409, 500). Its body still uses the one error format. |
| **One teacher password** in `.env`, sessions in a `sessions` table (user's decision, 2026-12-10) | Ms Dervishi is the only user. A users table would add sign-up and password storage for nobody. Sessions in the database survive an API restart; only a hash of the token is stored, so a copy of the database can't be used to log in. |
| A login lasts **until the browser closes** (user's decision, 2026-12-10), at most 12 hours | Safest when a tablet is shared. The server limit is needed because some browsers restore "session" cookies when they reopen. |
| 401 and 429 join the status list | 401 is the standard "log in first". 429 is the standard "too many tries". Both bodies use the one error format. |
| No CSRF token | The cookie is `SameSite=Strict`, so other sites can't send it. Writes need a JSON body, and CORS allows only `CORS_ORIGIN`. A token would add work in every request for no gain here. |
| Login code with Node's `crypto` only, and cookies parsed by hand | No new package (no `express-session`, `cookie-parser`, `bcrypt`). One fixed password doesn't need a slow password hash: it isn't stored, and the rate limit slows guessing. |
| `createApp(db, { auth? })`: login is checked only when `auth` is given | `server.ts` always passes it, because `config.ts` refuses to start without `TEACHER_PASSWORD`. The tests for AC1–AC13 stay as they are and test the rules, while `auth.test.ts` tests the login. |

**Limits I chose myself (not from Ms Dervishi; shown to the user on 2026-12-09 with no changes asked):** title ≤ 200 and author ≤ 120 characters, name ≤ 100, class name ≤ 20, goal 1–100000, at most 100 pupils per `POST /api/pupils` and 200 per `POST /api/reads`, a `PUT /api/state` body of at most 500 pupils, 5000 books, 100000 reading records and 10000 loans (2 MB), ids ≤ 64 characters, the `Europe/Tirane` time zone. **Added 2026-12-10, waiting for your review:** sessions end 12 hours after login at the latest, the password must be at least 8 characters (at most 200 in the login body), and the login rate limit is 5 wrong tries per address per 15 minutes. The rules in §4 come from the existing frontend (`web/js/store.js`), so they describe what the app already does.

### Answered questions (2026-12-09)
| Question | Answer | What it means for the API |
|---|---|---|
| Several classes? | Not specified by the client. | Build for **one class**, as now. A `classes` table would come with a new migration if it is ever asked for. |
| Will the app run outside the school network? | **Yes.** | The app must not be put on the internet without a **login** and HTTPS. This assignment runs only locally (`docker compose up`), so login stays out of scope for now and is the first open question below. |
| Offline use? | No: needing the server is fine. | The frontend loads everything from `GET /api/state`; no `localStorage` cache. |
| Server confirmation when deleting a book with records? | Whichever is simplest. | **No server confirmation.** `DELETE /api/books/:id` deletes at once; the frontend keeps its confirmation dialog and its "Zhbëj" (undo). |
| Login before going online: when, and how? (2026-12-10) | **Now, with one teacher password** in `.env`. A login lasts **until the browser closes**. | §3.0 login endpoints, §4 rule 8, `sessions` table, AC14–AC19. HTTPS stays out of scope (§6). |

### Open questions
None right now.
