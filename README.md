# Lexojmë! — class reading chart

A small web app for a primary-school teacher to keep track of which books each pupil in her class has read. She can mark a book for the whole class in a few taps, see each child's shelf, lend books from the class library and project a class view, all in Albanian.

The data (pupils, books, reading records, loans and settings) lives in PostgreSQL behind a JSON API, so it survives a page refresh and can be opened from any device on the network.

- Product and UI spec: [SPEC.md](SPEC.md)
- API spec (data model, endpoints, rules, acceptance criteria): [SPEC-API.md](SPEC-API.md)
- Working rules for Claude: [CLAUDE.md](CLAUDE.md)

## Stack
Node.js 22 + TypeScript + Express · PostgreSQL 16 · Zod · Vitest + Supertest · Docker Compose · vanilla HTML/CSS/JS frontend.

## Getting started
You need [Docker Desktop](https://www.docker.com/products/docker-desktop/) (on Windows with WSL 2) and Git. Node does not need to be installed on your machine.

```bash
git clone <this repo>
cd Books
cp .env.example .env        # PowerShell: Copy-Item .env.example .env
docker compose up --build
```

Open **http://localhost:3000** and log in with the `TEACHER_PASSWORD` from your `.env`. Choose your own password there first: the one in `.env.example` is only for trying the app. The login lasts until the browser closes, and at most 12 hours. **Dil** in Settings logs out. On every start the API applies any new migrations. On the very first start (a brand-new database) it also loads the sample class: 28 fictional pupils and 15 books. Clearing the data in the app is permanent: restarting doesn't bring the sample back (use `npm run seed` for that).

Check that it works:
```bash
curl http://localhost:3000/api/health     # {"status":"ok","db":"up"}
```

Stop with `Ctrl+C` or `docker compose down`. The data stays in the `pgdata` volume; `docker compose down -v` deletes it.

## Environment variables
Copy `.env.example` to `.env`. The defaults work as they are for local use, but set your own `TEACHER_PASSWORD`. After changing `.env`, run `docker compose up -d` (a plain `restart` doesn't read `.env` again).

| Variable | Example | Used by | Meaning |
|---|---|---|---|
| `POSTGRES_USER` | `lexojme` | db | Database user |
| `POSTGRES_PASSWORD` | `lexojme` | db | Database password (change it outside your own machine) |
| `POSTGRES_DB` | `lexojme` | db | Main database name |
| `DATABASE_URL` | `postgres://lexojme:lexojme@db:5432/lexojme` | api | Connection string for the app (`db` is the Compose service name) |
| `TEST_DATABASE_URL` | `postgres://lexojme:lexojme@db:5432/lexojme_test` | api tests | Separate database the tests empty and refill |
| `PORT` | `3000` | api | HTTP port of the API and the frontend |
| `CORS_ORIGIN` | `http://localhost:3000` | api | The only origin allowed to call the API from a browser |
| `DB_HOST_PORT` | `5433` | db | Port on your machine for tools like pgAdmin (5433 avoids clashing with a local Postgres) |
| `TEACHER_PASSWORD` | `ndrysho-kete-fjalekalim` | api | The teacher's login password, at least 8 characters. The API won't start without it |
| `COOKIE_SECURE` | `false` | api | `true` only when the app is served over HTTPS (adds `Secure` to the session cookie) |

`.env` is git-ignored: never commit it.

**Security note:** the login protects the data on a network you share, but it isn't enough to put the app on the internet. Without HTTPS the password and the session cookie travel in clear text. See [SPEC-API.md §6](SPEC-API.md#6-out-of-scope-this-time).

## Tests
With the containers running:
```bash
docker compose exec api npm test          # Vitest + Supertest, one test per acceptance criterion
docker compose exec api npm run typecheck # tsc --noEmit
```
The tests use the separate `lexojme_test` database, so they never touch the class data.

A browser check proves that the frontend reads and writes through the API and that the data survives a page refresh. It drives headless Edge or Chrome, needs Node 22 on your machine, reads `TEACHER_PASSWORD` from `.env` (it tests the login screen and logout too) and **replaces the class data with the sample class**:
```bash
node scripts/e2e-browser.mjs "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
```

## Other commands
| Task | Command |
|---|---|
| Re-run migrations | `docker compose exec api npm run migrate` |
| Reload the sample data (replaces everything) | `docker compose exec api npm run seed` |
| Follow the API logs | `docker compose logs -f api` |
| Load code changes into the running API | `docker compose restart api` |
| Rebuild after changing `api/package.json` | `docker compose up --build` |

## Endpoints
All under `/api`, JSON in and out. Inputs, responses and every error are in [SPEC-API.md §3](SPEC-API.md#3-endpoints). Every route except `/api/health` and `/api/auth/login` needs the session cookie from logging in, and answers 401 without it.

| Method | Path | What it does |
|---|---|---|
| GET | `/api/health` | 200 when the database answers, 503 when it doesn't (no login needed) |
| POST | `/api/auth/login` | Log in with `{ password }`; sets the session cookie (no login needed) |
| POST | `/api/auth/logout` | Log out: ends the session |
| GET | `/api/auth/me` | 200 when logged in, 401 when not |
| GET | `/api/books` | List books with their reader count |
| GET | `/api/books/:id` | One book |
| POST | `/api/books` | Create a book (title must be unique, ignoring case and accents) |
| PATCH | `/api/books/:id` | Change title and/or author |
| DELETE | `/api/books/:id` | Delete a book and its reading records |
| GET | `/api/pupils` | List pupils |
| POST | `/api/pupils` | Add one or more pupils |
| PATCH | `/api/pupils/genders` | Set several pupils' gender at once |
| PATCH | `/api/pupils/:id` | Rename a pupil |
| DELETE | `/api/pupils/:id` | Remove a pupil and their records |
| POST | `/api/reads` | Mark a book as read for several pupils |
| DELETE | `/api/reads/:pupilId/:bookId` | Remove one reading record |
| POST | `/api/loans` | Lend a class-library book to a pupil |
| DELETE | `/api/loans/:bookId/:pupilId?read=true` | Book returned (optionally also mark it read) |
| GET / PATCH | `/api/settings` | Class name, goal, last book used |
| GET | `/api/state` | Everything at once (used when the page loads) |
| PUT | `/api/state` | Replace everything (import a backup, undo) |
| POST | `/api/state/demo` | Load the sample class |
| DELETE | `/api/state` | Clear everything |

## Project structure
```
web/            frontend (no build step)
api/
  migrations/   SQL migrations, applied in order
  src/          routes/ (HTTP) → services/ (rules) → repositories/ (SQL)
  tests/        one test per acceptance criterion
docker-compose.yml
.env.example
```
