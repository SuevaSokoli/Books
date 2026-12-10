# CLAUDE.md — Lexojmë!

Read this file first in every session, then [SPEC-API.md](SPEC-API.md) before touching the backend and [SPEC.md](SPEC.md) before touching the UI. If something here conflicts with a request, point it out and ask before going on.

## 1. Overview
"Lexojmë!" is a reading chart for class 3B: Ms Dervishi marks which books each pupil has read, mostly from a tablet, in 10–20 seconds between lessons. The UI is entirely in Albanian; code, comments and docs are in English.
- **Frontend** (`web/`): plain HTML/CSS/JS, no build step. Product and UI spec: `SPEC.md`.
- **Backend** (`api/`): JSON API over PostgreSQL that stores pupils, books, reading records, loans and settings, behind one teacher password (`TEACHER_PASSWORD`, session cookie). API spec: `SPEC-API.md` (source of truth for endpoints, rules and acceptance criteria).
- Open questions live in `SPEC-API.md` §8 (none open since login was decided on 2026-12-10). Don't decide them in code; ask.

## 2. Tech stack
| Concern | Choice | Why |
|---|---|---|
| Runtime | Node.js 22 + TypeScript (strict) | Course stack; types catch shape mismatches with the frontend |
| Run TS | `tsx` (no build step) | Fewer moving parts; `npm run typecheck` still runs `tsc --noEmit` |
| HTTP | Express 4 | Course stack; also serves `web/` so there is one address |
| Database | PostgreSQL 16 via `pg` | Course stack; plain parameterized SQL, no ORM |
| Validation | Zod | Course stack; one schema per input, in `src/schemas.ts` |
| Tests | Vitest + Supertest | Course stack; tests call `createApp()` against a separate test database |
| Containers | Docker Compose (`db` + `api`) | One command for anyone who clones the repo |
| Migrations | Numbered `.sql` files + a small runner | Readable by anyone; no extra package |
| Frontend | Vanilla JS, classic `<script>` tags sharing `window.Lex` | Existing app; no framework, no CDN |

No package outside this table without asking first.

## 3. Structure
```
web/                      frontend: index.html, css/, js/{i18n,store,ui,app}.js, fonts/, images/
api/
  migrations/NNN_*.sql    schema changes, applied in order, never edited after commit
  db-init/                runs once when the Postgres volume is created (creates lexojme_test)
  src/
    server.ts             starts the HTTP server (reads config)
    app.ts                createApp(db, opts): middleware, routes, static files, error handler
    config.ts             env vars validated with Zod (exits on bad config)
    db.ts                 pool + tx() helper
    errors.ts             HttpError, one error handler, one error format
    schemas.ts            every Zod schema
    normalize.ts          tidy(), titleKey(), dates — same rules as web/js/store.js
    cors.ts               allows only CORS_ORIGIN
    auth.ts               session cookie helpers + requireSession middleware (login rules: services/auth.ts)
    routes/               HTTP only: parse input with Zod, call a service, send the status
    services/             business rules and transactions
    repositories/         SQL only, always with parameters
    db/                   migrate.ts, seed.ts, demo-data.ts
  tests/                  one test per acceptance criterion, named "ACn …"
docker-compose.yml  .env.example  README.md  SPEC.md  SPEC-API.md  CLAUDE.md
```
Dependencies point one way: `routes → services → repositories`. Routes never write SQL; repositories never decide rules.

## 4. Commands
Run from the repo root (PowerShell or bash).

| Task | Command |
|---|---|
| First setup | `cp .env.example .env` (PowerShell: `Copy-Item .env.example .env`) |
| Start everything | `docker compose up --build` → http://localhost:3000 |
| Stop / wipe data | `docker compose down` / `docker compose down -v` |
| Tests | `docker compose exec api npm test` |
| Type check | `docker compose exec api npm run typecheck` |
| Migrate / reseed | `docker compose exec api npm run migrate` / `docker compose exec api npm run seed` (replaces everything with the sample class) |
| Startup (run by Compose) | `npm run db:setup`: migrations, plus the sample class on a brand-new database only |
| Logs | `docker compose logs -f api` |
| Load code changes into the running API | `docker compose restart api` (or `docker compose up --build` after changing `package.json`) |
| Load `.env` changes (e.g. `TEACHER_PASSWORD`) | `docker compose up -d` (`restart` keeps the old environment) |
| Browser check (login, frontend ↔ API, refresh, logout) | `node scripts/e2e-browser.mjs "<path to msedge.exe or chrome.exe>"` with the containers running (reads `TEACHER_PASSWORD` from `.env`; replaces the data with the sample class) |
| Quality gate | `docker compose exec api npm run typecheck` and `docker compose exec api npm test`, both clean |

## 5. How we work (standard rules)
- Use plan mode before any change to more than one file. Work one step at a time, tests first, with a commit after each step.
- Each layer does its own job: routes handle HTTP, services hold the business rules, repositories hold the SQL.
- Validate every input on the server, even if the UI already checks it.
- Return the right status code (200, 201, 204, 400, 404, 409, 500) and one error format, with no stack trace.
- Use SQL parameters only. Never build SQL by joining strings with input.
- Change the database only with new migrations, and put constraints in the database itself.
- Keep secrets in .env, which is never committed. Allow CORS only for your frontend's address.
- Write one test per acceptance criterion, against a separate test database.
- No new package without asking, no test changed to make it pass, no invented rules.
- When Claude makes the same mistake twice, add a line under Mistakes to avoid.

Also:
1. Spec first: a new endpoint, field or rule goes into `SPEC-API.md` (with its acceptance criterion) before any code, and the user reviews it.
2. Ask instead of assuming; open questions stay open until the user answers.
3. Stay in scope (`SPEC-API.md` §6); suggest improvements, don't build them.
4. Run the quality gate before reporting; say exactly what passed, failed or was skipped.
5. Update this file and the specs in the same change when a decision is made.

## 6. Coding and testing
- TypeScript strict, ES modules, `async/await`. Named constants for limits. No `any` without a comment saying why.
- Errors: services throw `HttpError` (`errors.ts`); one handler turns them, Zod errors and Postgres constraint errors into `{ error, message, details? }`. Messages shown to the teacher are in Albanian.
- API field names are camelCase and match the frontend's state (`colorIndex`, `createdAt`, `pupilId`).
- Dates are `"yyyy-mm-dd"` strings end to end (`pg` returns DATE columns as strings, see `db.ts`).
- Tests: `tests/*.test.ts`, each test name starts with its AC number; tables are emptied before each test; data is fictional only.
- Frontend: keep classic scripts and the `Lex` namespace; all UI text in `web/js/i18n.js`; render user data with `textContent` or the existing `esc()` helpers.

## 7. Git
- Conventional Commits: `type(scope): summary` (≤ 72 chars). Types `feat fix refactor test docs chore build`; scopes `api db web docs test docker`.
- One step = one commit, with its tests. Show what is staged before committing.
- Push only when the user asks. Never force-push, rewrite history, amend pushed commits or use `--no-verify`.
- Never commit `.env`, `node_modules/`, database dumps or real pupils' names.

## 8. Security and privacy
- Pupils are children: only fictional names in code, seeds, tests and commits.
- Secrets only in `.env`; `.env.example` holds safe local defaults.
- Parameterized SQL only; constraints in the database (unique `title_key`, foreign keys, checks).
- Clients get the error code and a short message; details stay in the server log.
- One teacher password (`TEACHER_PASSWORD` in `.env`, ≥ 8 characters); every `/api` route except health and login needs the session cookie (`HttpOnly`, `SameSite=Strict`, until the browser closes, ≤ 12 h). Only the token's SHA-256 is stored. Never log the password or tokens.
- Login is not enough to go online: without HTTPS the password travels in clear text (SPEC-API §6). Use `COOKIE_SECURE=true` behind HTTPS.
- Tests for AC1–AC13 call `createApp(db)` without `auth`; only `auth.test.ts` passes a password. `server.ts` must always pass `auth`.

## 9. Mistakes to avoid
- Starting to write code before `SPEC-API.md` existed and was reviewed. Spec first, then stop for review.
- Changing several files without plan mode.
- Windows PowerShell 5.1 shows UTF-8 files as `Ã«` instead of `ë`. The files are fine: don't "fix" them. Save files as UTF-8 without BOM.
- The frontend uses classic scripts, not ES modules (the old `file://` support); don't add `import`/`export` to `web/js`.
- `app.ts` must not import `config.ts`: it calls `process.exit` on missing env vars and would kill the tests.
- Register `/api/pupils/genders` before `/api/pupils/:id`, or "genders" is read as an id.
- Don't turn dates into `Date` objects: time zones shift them by a day.
- A `pg` pool without `pool.on('error', …)` crashes the whole API when the database restarts. Keep the listener in `createPool()` (AC13).
- The running API doesn't reload changed code: after editing `api/src`, run `docker compose restart api` before checking by hand. Tests always load fresh code, so "tests pass" doesn't prove the running server is current.
- A test that expects 404 can pass before the route exists (the catch-all 404 answers). Run new tests before writing the code and check that each one fails for the right reason; a 404 test also needs a valid request that succeeds (see AC10).
- curl from the Windows shell mangles non-ASCII characters (`Ç` arrives as `�`), even inside `Ç` escapes, which made a correct 409 look like a bug. Test Albanian text with Node `fetch` inside the container (`docker compose exec api node …`) or in the tests, never with curl from Windows.
- In a browser, navigating to the same URL with only a different `#hash` does not reload the page. To test a reload, really reload (`Page.reload`, F5).
- In this shell, Docker may be missing from PATH right after install: reload PATH from the machine and user settings rather than assuming Docker isn't there.
