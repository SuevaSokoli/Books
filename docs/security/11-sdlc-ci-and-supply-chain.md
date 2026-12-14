# 11: Secure development, CI and supply chain

From laptop to production, safely. Follows NIST SSDF (SP 800-218) in a size that fits one
small project. **Today:** no CI; the quality gate runs by hand in the container (CLAUDE.md §4).

## 1. Platform limits

- Repository on GitHub (`origin`). Which features are free depends on whether it is **public or private** (Q20 in doc 15):
  - public: secret scanning with push protection, Dependabot alerts and updates, CodeQL, branch protection: all free;
  - private on a free plan: Dependabot alerts and updates are free; branch protection rules and secret scanning are limited.
- Free tools that fill the gaps (no project packages, they run outside `api/`): gitleaks, OSV-Scanner, Trivy, Semgrep, zizmor, hadolint.

## 2. Repository rules

| Rule | Today |
|---|---|
| `main` protected: no force-push, no deletion | ◐ by rule (CLAUDE.md §7), not enforced by GitHub |
| Changes through pull requests, 1+ reviewer | — one developer; MUST once there are two |
| `CODEOWNERS` with content (`docs/security/`, `api/src/auth.ts`, `api/src/services/auth.ts`, `api/migrations/` → repository owner) | ✘ |
| 2FA on every GitHub account with write access | to confirm (Q20) |
| Conventional Commits; never `--no-verify` | ✅ |

## 3. Local checks (pre-commit)

Target: a pre-commit hook with gitleaks on staged files, `tsc --noEmit` and the tests for changed
files. lefthook or husky is a new package and needs approval (rule 23). Until then, a plain
`.git/hooks/pre-commit` script, or run the gate by hand. Hooks can be skipped: CI repeats every check.

## 4. CI pipeline (target, Q12)

| Stage | Tool | Blocks the PR when |
|---|---|---|
| Type check | `npm run typecheck` | any error |
| Tests | `npm test` against PostgreSQL 16 as a CI service | any failure |
| Secrets | gitleaks | any finding not allow-listed |
| Code | Semgrep (`p/javascript`, `p/typescript`, `p/express`) | any ERROR rule |
| Dependencies | `npm audit --omit=dev` / OSV-Scanner | high or critical with a fix |
| Images | Trivy | high or critical with a fix |
| Dockerfile | hadolint | any error |
| Workflows | zizmor | any high finding |

## 5. GitHub Actions hardening

- MUST: `uses: owner/action@<40-character SHA>` with the version in a comment (rule 25).
- MUST: `permissions: contents: read` at the top; widen per job only when needed.
- MUST NOT: `pull_request_target` running code from the pull request.
- MUST: no secrets available to workflows on pull requests from forks.
- SHOULD: Dependabot updates for Actions SHAs.

## 6. Dependencies

| Rule | Today |
|---|---|
| Lockfile committed; `npm ci` in the image | ✅ |
| New package only with approval and a written reason (rule 23) | ✅ (4 runtime packages: `express`, `pg`, `tsx`, `zod`) |
| Install scripts blocked (`npm ci --ignore-scripts` where the packages allow it) | ✘ |
| Minimum release age: don't adopt a version published less than 7 days ago | ✘ |
| Before proposing a package: maintainers, downloads, last release, install scripts, licence | target |
| `npm audit --omit=dev` before every release | ✘ |

## 7. Fix deadlines

For a vulnerability with a fix, in our code, dependencies or images (proposed, Q19):
**critical 7 days · high 30 days · medium 90 days · low: next planned update.**

## 8. Practices

- Every change follows the project's lifecycle: spec + acceptance criterion → user review → tests first → code → quality gate → commit (CLAUDE.md §5).
- Reviews focus on: the session guard, Zod schemas, bound SQL, escaping in `web/js`, secrets and real names in the diff ([PR checklist](checklists/pr-security-checklist.md)).
- A suppressed finding (gitleaks allow-list, `// nosemgrep`, `npm audit` exception) needs a reason, a doc 15 entry and an expiry.
- Never weaken a check or change a test to make it pass (CLAUDE.md §5).
- `.gitignore`: `node_modules/`, `.env`, `coverage/`, `dist/`, logs ✅. Images and exports in the repo root are checked before committing: they may contain personal data or metadata.
