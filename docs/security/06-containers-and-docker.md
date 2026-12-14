# 06: Containers and Docker

Safe container images for the `api` and `db` services. Reference: CIS Docker Benchmark.

## 1. Dockerfile rules (MUST)

| Rule | `api/Dockerfile` today |
|---|---|
| Base image official and pinned **by digest** | ◐ `node:22-alpine`, a tag, not a digest |
| Multi-stage: build stage, then a small runtime stage | ✘ one stage |
| Runs as a **non-root** user | ✘ runs as root (no `USER`) |
| `.dockerignore` excludes `node_modules`, `.env`, `coverage` | ✅ `api/.dockerignore` |
| No secrets in layers (`COPY .env`, `ARG`/`ENV` with secrets) | ✅ |
| Only production dependencies in the runtime image | ✘ dev dependencies installed (tests run in the container) |
| `npm ci` from the committed lockfile | ✅ |

## 2. Example: the Dockerfile in the repo

Copied from `api/Dockerfile` (it builds with `docker compose up --build`). It is a **development**
image; the gaps are in §1.

```dockerfile
FROM node:22-alpine

# Time-zone data, so TZ=Europe/Tirane gives the right "today".
RUN apk add --no-cache tzdata

WORKDIR /app

# Dev dependencies are installed too: the tests run inside this container.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .

EXPOSE 3000
CMD ["npm", "start"]
```

A production image (separate stage `prod`: `npm ci --omit=dev`, `USER node`, no `tests/`) is
Q10 in doc 15. Put its Dockerfile here only once it really builds and passes the tests;
don't copy an untested example.

## 3. Base images

| Image | Used for | Digest | Kept updated by |
|---|---|---|---|
| `node:22-alpine` | `api` build and runtime | not pinned | Rebuild by hand (`docker compose build --pull`) |
| `postgres:16-alpine` | `db` | not pinned | Pulled on `docker compose up` |

Target: pin both by digest; Dependabot (or Renovate) proposes digest updates (doc 11).

## 4. Build pipeline

| Step | Tool | Today |
|---|---|---|
| Lint the Dockerfile | hadolint | ✘ |
| Build | `docker compose build` | ✅ by hand |
| Scan the image | Trivy or Docker Scout: block on fixable critical/high | ✘ |
| SBOM | `docker sbom` / Trivy | ✘ |
| Sign | cosign | ✘ (only needed with a registry) |
| Deploy by digest | the same image from test to production | ✘ no production yet |

## 5. Runtime settings

| Setting | Today | Target (production override) |
|---|---|---|
| User | root | `user: node` |
| Filesystem | writable, source mounted (`./api:/app`) | `read_only: true` + `tmpfs: [/tmp]`, no source mounts |
| Capabilities | default | `cap_drop: [ALL]`, `security_opt: ["no-new-privileges:true"]` |
| Privileged / Docker socket | no / no | never |
| Memory / CPU limits | none | e.g. `mem_limit: 512m` for `api` |
| Restart | none | `restart: unless-stopped` |
| Health checks | `db` only | `db` and `api` (`/api/health`) |
| Secrets | `env_file: .env` | `.env` mode `600`, or Docker secrets |

## 6. Local development (`docker-compose.yml`)

- ✅ Synthetic data only: the sample class (`npm run seed`); `lexojme_test` for tests.
- ✘ Ports: `5433` (database) and `3000` (app) are published on **all interfaces**. MUST be `127.0.0.1:5433:5432` and `127.0.0.1:3000:3000` (Q9 in doc 15), unless testing from the tablet on purpose.
- ✅ No real secrets: `.env.example` values are for one's own machine only; never reuse them anywhere shared.
- ✅ `web/` mounted read-only.

## 7. Patch deadlines

After a fixed vulnerability is published in a base image or OS package, rebuild and redeploy
running images within (proposed, Q19 in doc 15): **critical 7 days · high 30 days · medium 90 days**.
Without production today, this applies to developers' images at the next rebuild.
