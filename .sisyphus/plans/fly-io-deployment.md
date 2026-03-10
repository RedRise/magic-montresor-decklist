# Deploy Montresor Decklist to Fly.io

## TL;DR

> **Quick Summary**: Deploy the Bun + Hono MTG deck management app to Fly.io with persistent storage, GitHub Actions CI/CD, and zero changes to application logic.
>
> **Deliverables**:
> - Dockerfile (multi-stage: deps → web build → runtime)
> - .dockerignore
> - fly.toml (app config, volume, health check, region cdg)
> - start.sh (entrypoint: volume symlinks + server start)
> - .github/workflows/deploy.yml (auto-deploy on push to master)
> - README deploy section
>
> **Estimated Effort**: Short (~2-3h)
> **Parallel Execution**: YES — 3 waves
> **Critical Path**: Task 1 → Task 4 → Task 8 → F1-F4
> **Cost**: ~$2-3/month (Fly.io shared-cpu-1x 512MB + 1GB volume)

---

## Context

### Original Request
Deploy the Montresor Decklist app (Bun + Hono + React) to Fly.io for sharing with friends as a demo. Auto-deploy via GitHub Actions on push to `master`.

### Interview Summary
**Key Discussions**:
- **App name**: `montresor-decklist` → montresor-decklist.fly.dev
- **Access mode**: Read + write (scraping, editing, deleting decks via API)
- **Deployment**: Auto via GitHub Actions on push to `master`
- **Protection**: None (public URL)
- **Initial data**: Volume starts empty; scrape decks via API after first deploy
- **Region**: cdg (Paris)
- **Volume strategy**: Single volume at `/persist` + symlinks in start.sh entrypoint
- **Auto-stop**: Disabled (always on, no cold starts)
- **VM size**: 512MB (safe for Scryfall bulk data download + Map construction)
- **Branch**: `master` (kept as-is, no rename)
- **TS error**: Verify typecheck, fix if needed (conditional)
- **Extras**: .dockerignore + README deploy section
- **Cost accepted**: ~$2-3/month (Fly.io free tier no longer exists since Oct 2024)

**Research Findings**:
- All filesystem paths are relative to CWD (`./decks/`, `./data/`, `./web/dist/`) — symlinks work transparently
- `data/.gitkeep` is git-tracked — must be handled in start.sh (rm before symlinking)
- Two separate dep trees: root `bun.lock` + `web/bun.lock` — multi-stage Docker needed
- Backend needs no compilation (Bun runs .ts directly), only frontend needs Vite build
- pdf-lib is pure JS — no system fonts/binaries needed
- Health check available: `GET /api/health → {"status":"ok"}`
- External APIs: Scryfall (bulk data + images), MTGGoldfish, MTGTop8 — HTTPS outbound only
- Only env var: `PORT` (default 3000)

### Metis Review
**Identified Gaps** (addressed):
- Branch is `master` not `main` → confirmed by user: trigger on `master`
- `data/.gitkeep` symlink conflict → handle in start.sh with `rm -rf` before `ln -sfn`
- Memory pressure during Scryfall download → use 512MB VM
- TS error may already be fixed → verify with typecheck, conditional fix
- Fly.io no longer free → user accepted ~$2-3/month cost

---

## Work Objectives

### Core Objective
Create all infrastructure files needed to deploy the existing Montresor app to Fly.io with persistent JSON storage and auto-deploy from GitHub.

### Concrete Deliverables
- `Dockerfile` — Multi-stage build (install deps → build frontend → runtime)
- `.dockerignore` — Exclude node_modules, .git, data/, decks/, dist/
- `fly.toml` — Fly.io app configuration
- `start.sh` — Entrypoint script for volume symlinks
- `.github/workflows/deploy.yml` — GitHub Actions auto-deploy workflow
- README section — Deployment documentation

### Definition of Done
- [ ] `docker build -t montresor-test .` succeeds
- [ ] Container starts and `GET /api/health` returns `{"status":"ok"}`
- [ ] Static frontend served at `/`
- [ ] Symlinks correctly point `decks/` and `data/` to `/persist/`
- [ ] GitHub Actions YAML is valid
- [ ] `bun run typecheck` passes
- [ ] Existing tests still pass: `bun run test --run`

### Must Have
- Multi-stage Dockerfile with Bun runtime (NOT Node.js)
- Persistent volume for `decks/` and `data/` via symlinks
- Auto-deploy from `master` branch via GitHub Actions
- Health check on `/api/health`
- Region: cdg (Paris)
- Always-on (no auto-stop)
- 512MB RAM

### Must NOT Have (Guardrails)
- ❌ NO changes to application logic (server.ts, routes, storage, etc.) — only infra files
- ❌ NO CORS middleware — frontend served from same origin
- ❌ NO auth/protection — user explicitly chose public access
- ❌ NO logging framework — console.log is sufficient for demo
- ❌ NO graceful shutdown handler — Bun + Fly.io handle SIGTERM
- ❌ NO Docker Compose — not needed, `bun run server` works locally
- ❌ NO staging environment — single production deployment
- ❌ NO Fly.io secrets management — only PORT env var needed
- ❌ NO HTTPS redirect in app — Fly.io proxy handles `force_https`
- ❌ NO branch rename — keep `master`
- ❌ NO new test files — QA scenarios only
- ❌ NO `tsc` backend compilation in Docker — Bun runs .ts directly

---

## Verification Strategy

> **ZERO HUMAN INTERVENTION** — ALL verification is agent-executed. No exceptions.

### Test Decision
- **Infrastructure exists**: YES (vitest)
- **Automated tests**: NO (deployment plan, no new code)
- **Framework**: vitest (existing, for regression check only)

### QA Policy
Every task includes agent-executed QA scenarios via Docker build + curl + docker exec.
Evidence saved to `.sisyphus/evidence/task-{N}-{scenario-slug}.{ext}`.

- **Docker builds**: `docker build` + `docker run` + health check via curl
- **File verification**: `docker exec` to check symlinks, permissions, directories
- **YAML validation**: Python yaml.safe_load for GH Actions workflow
- **Typecheck**: `bun run typecheck` for TS verification

---

## Execution Strategy

### Parallel Execution Waves

```
Wave 1 (Foundation — start immediately, MAX PARALLEL):
├── Task 1: Verify & fix TS typecheck [quick]
├── Task 2: Create .dockerignore [quick]
└── Task 3: Create start.sh entrypoint script [quick]

Wave 2 (Core deployment files — after Wave 1, MAX PARALLEL):
├── Task 4: Create Dockerfile (multi-stage) [unspecified-high]
├── Task 5: Create fly.toml [quick]
└── Task 6: Create GitHub Actions deploy workflow [quick]

Wave 3 (Documentation + verification — after Wave 2):
├── Task 7: Add README deployment section [writing]
└── Task 8: Local Docker build & QA verification [unspecified-high]

Wave FINAL (After ALL tasks — independent review, 4 parallel):
├── Task F1: Plan compliance audit [oracle]
├── Task F2: Code quality review [unspecified-high]
├── Task F3: Real manual QA [unspecified-high]
└── Task F4: Scope fidelity check [deep]

Critical Path: Task 1 → Task 4 → Task 8 → F1-F4
Parallel Speedup: ~50% faster than sequential
Max Concurrent: 3 (Waves 1 & 2)
```

### Dependency Matrix

| Task | Depends On | Blocks |
|---|---|---|
| 1 (TS check) | — | 4 (Dockerfile needs clean typecheck) |
| 2 (.dockerignore) | — | 4 (Dockerfile build context) |
| 3 (start.sh) | — | 4 (Dockerfile COPY + ENTRYPOINT) |
| 4 (Dockerfile) | 1, 2, 3 | 8 (Docker QA) |
| 5 (fly.toml) | — | 6 (GH Actions refs fly.toml), 8 |
| 6 (GH Actions) | 5 | 8 |
| 7 (README) | 4, 5 | — |
| 8 (Docker QA) | 4, 5, 6 | F1-F4 |

### Agent Dispatch Summary

- **Wave 1**: 3 tasks — T1 → `quick`, T2 → `quick`, T3 → `quick`
- **Wave 2**: 3 tasks — T4 → `unspecified-high`, T5 → `quick`, T6 → `quick`
- **Wave 3**: 2 tasks — T7 → `writing`, T8 → `unspecified-high`
- **FINAL**: 4 tasks — F1 → `oracle`, F2 → `unspecified-high`, F3 → `unspecified-high`, F4 → `deep`

---

## TODOs

- [ ] 1. Verify & Fix TypeScript Typecheck

  **What to do**:
  - Run `bun run typecheck` to check for TS errors
  - If errors exist in `src/api/routes/pdf.ts` (SECTION_ORDER, SECTION_LABELS missing exports from `../../utils/card-categories.js`):
    - Open `src/utils/card-categories.ts` and verify the exports exist
    - If missing, add the exports to match what `pdf.ts` imports
    - If the import path is wrong, fix the import in `pdf.ts`
  - If `bun run typecheck` already passes: do nothing, skip to verification
  - Run `bun run test --run` to check test baseline
  - **KNOWN ISSUE**: `src/commands/cli.test.ts:4` hardcodes `/home/redrise/.bun/bin/bun` — this test fails in any other environment. Fix this by replacing the hardcoded path with a dynamic `which bun` or `process.execPath` lookup. This is a pre-existing issue, not caused by deployment work.
  - If other tests pass and only `cli.test.ts` fails due to hardcoded path, that counts as passing baseline

  **Must NOT do**:
  - Do NOT change any application logic or behavior beyond fixing the hardcoded bun path in cli.test.ts
  - Do NOT add new exports that aren't actually needed
  - Do NOT modify any file other than the broken import/export and cli.test.ts hardcoded path

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: Conditional single-file fix, may be a no-op
  - **Skills**: []
    - No special skills needed — standard TS fix

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 1 (with Tasks 2, 3)
  - **Blocks**: Task 4 (Dockerfile needs clean typecheck)
  - **Blocked By**: None

  **References**:

  **Pattern References**:
  - `src/api/routes/pdf.ts:6` — The import line with SECTION_ORDER and SECTION_LABELS
  - `src/utils/card-categories.ts` — The source file that should export these symbols

  **WHY Each Reference Matters**:
  - `pdf.ts:6` is where the LSP reported the error — check this import first
  - `card-categories.ts` is where the exports should be defined — verify they exist at lines 3-15

  **Acceptance Criteria**:
  - [ ] `bun run typecheck` exits with code 0
  - [ ] `bun run test --run` passes — or only `cli.test.ts` fails due to pre-existing hardcoded path (now fixed)
  - [ ] If cli.test.ts was fixed: `bun run test --run` exits 0

  **QA Scenarios**:

  ```
  Scenario: Typecheck passes clean
    Tool: Bash
    Preconditions: Repository at current HEAD
    Steps:
      1. Run `bun run typecheck`
      2. Capture exit code
      3. If exit code ≠ 0, grep output for "SECTION_ORDER" or "SECTION_LABELS"
    Expected Result: Exit code 0, no errors
    Failure Indicators: Exit code ≠ 0, error mentioning card-categories.js
    Evidence: .sisyphus/evidence/task-1-typecheck.txt

  Scenario: Existing tests pass (with cli.test.ts fix)
    Tool: Bash
    Preconditions: Typecheck passes, cli.test.ts hardcoded path fixed
    Steps:
      1. Run `bun run test --run`
      2. Capture exit code and test summary
      3. If failures, verify they are NOT in cli.test.ts (that should be fixed now)
    Expected Result: All tests pass, exit code 0
    Failure Indicators: Any test failure after cli.test.ts fix
    Evidence: .sisyphus/evidence/task-1-tests.txt

  Scenario: cli.test.ts hardcoded path is fixed
    Tool: Bash
    Preconditions: cli.test.ts modified
    Steps:
      1. Run `grep -n '/home/redrise' src/commands/cli.test.ts`
      2. Verify no hardcoded home directory paths remain
    Expected Result: grep returns 0 matches (no hardcoded paths)
    Failure Indicators: grep finds hardcoded /home/redrise path
    Evidence: .sisyphus/evidence/task-1-cli-test-fix.txt
  ```

  **Commit**: YES (only if changes were needed)
  - Message: `fix(ts): resolve typecheck errors and hardcoded test path`
  - Files: `src/utils/card-categories.ts` and/or `src/api/routes/pdf.ts`, `src/commands/cli.test.ts`
  - Pre-commit: `bun run typecheck`

- [ ] 2. Create .dockerignore

  **What to do**:
  - Create `.dockerignore` at project root
  - Exclude: `node_modules/`, `web/node_modules/`, `.git/`, `dist/`, `web/dist/`, `data/`, `decks/`, `.sisyphus/`, root-level screenshots (`*.png` at root only: `dark-mode-verification.png`, `deck-detail-current.png`, `deck-list-current.png`)
  - Do NOT exclude `*.svg` globally — `web/src/assets/mm_logo.svg` and `web/public/favicon.svg` are needed for Vite build
  - Do NOT exclude root `mm_logo.svg` either (simpler to keep it than risk missing it)
  - Keep: `src/`, `web/` (all source + assets), `package.json`, `bun.lock`, `web/package.json`, `web/bun.lock`, `tsconfig.json`, `web/tsconfig.json`, `web/vite.config.ts`, `web/index.html`, `mm_logo.svg`
  - Goal: minimize Docker build context size

  **Must NOT do**:
  - Do NOT exclude `bun.lock` or `web/bun.lock` — needed for reproducible installs
  - Do NOT exclude `web/src/` — needed for Vite build

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: Single new file, straightforward content
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 1 (with Tasks 1, 3)
  - **Blocks**: Task 4 (Dockerfile build context depends on this)
  - **Blocked By**: None

  **References**:

  **Pattern References**:
  - `.gitignore` — Reference for what's already excluded from git (data/card-lookup.json, decks/, dist/)

  **External References**:
  - Docker docs: https://docs.docker.com/build/building/context/#dockerignore-files

  **WHY Each Reference Matters**:
  - `.gitignore` shows what files are generated/excluded — overlap with .dockerignore but not identical (we WANT source in Docker but NOT data/decks)

  **Acceptance Criteria**:
  - [ ] `.dockerignore` file exists at project root
  - [ ] Contains exclusions for node_modules, .git, data/, decks/, dist/
  - [ ] Does NOT exclude bun.lock, web/bun.lock, src/, web/src/, *.svg

  **QA Scenarios**:

  ```
  Scenario: .dockerignore correctly filters build context
    Tool: Bash
    Preconditions: .dockerignore file created
    Steps:
      1. Run `cat .dockerignore`
      2. Verify node_modules/, .git/, data/, decks/ are listed
      3. Verify bun.lock is NOT listed (or is negated with !)
    Expected Result: All expected exclusions present, no over-exclusions
    Evidence: .sisyphus/evidence/task-2-dockerignore.txt
  ```

  **Commit**: YES (groups with Task 4)
  - Message: `feat(deploy): add Dockerfile and .dockerignore`
  - Files: `.dockerignore`

- [ ] 3. Create start.sh Entrypoint Script

  **What to do**:
  - Create `start.sh` at project root
  - Make it executable (`chmod +x`)
  - Script must:
    1. Check `/persist` exists — if not, print clear error and exit 1
    2. `mkdir -p /persist/decks /persist/data` (first-run safety)
    3. `rm -rf /app/decks /app/data` (remove any dir/file from Docker image, handles .gitkeep conflict)
    4. `ln -sfn /persist/decks /app/decks` (create symlink)
    5. `ln -sfn /persist/data /app/data` (create symlink)
    6. `exec bun run src/server.ts` (start server, exec replaces shell for signal forwarding)
  - Use `#!/bin/sh` (POSIX sh, not bash — Alpine/Debian compatible)
  - Use `set -e` for fail-fast

  **Must NOT do**:
  - Do NOT use bash-specific syntax (stay POSIX sh compatible)
  - Do NOT add health check logic in the script — Fly.io handles this
  - Do NOT download data or run migrations — server handles Scryfall cache on startup

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: Small shell script, well-specified behavior
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 1 (with Tasks 1, 2)
  - **Blocks**: Task 4 (Dockerfile references start.sh as ENTRYPOINT)
  - **Blocked By**: None

  **References**:

  **Pattern References**:
  - `src/server.ts:28-31` — Server startup: `export default { port, fetch: app.fetch }` — this is Bun's default export pattern, started with `bun run src/server.ts`
  - `src/server.ts:12` — `warmCardLookup('data')` — server expects `data/` relative to CWD
  - `src/storage/json-storage.ts:15-22` — Storage reads/writes to `decks/` relative to CWD

  **WHY Each Reference Matters**:
  - `server.ts:28-31` confirms the exact start command: `bun run src/server.ts`
  - `server.ts:12` confirms `data/` path must exist at startup (symlink needed before server starts)
  - `json-storage.ts` confirms `decks/` path and that `mkdir` is called with `recursive: true`

  **Acceptance Criteria**:
  - [ ] `start.sh` exists at project root
  - [ ] `start.sh` is executable
  - [ ] Script creates /persist subdirs, removes stale dirs, creates symlinks, starts server

  **QA Scenarios**:

  ```
  Scenario: start.sh is syntactically valid and executable
    Tool: Bash
    Preconditions: start.sh created
    Steps:
      1. Run `sh -n start.sh` (syntax check)
      2. Run `ls -la start.sh` (check executable bit)
      3. Verify shebang is `#!/bin/sh`
    Expected Result: No syntax errors, executable permission set, POSIX sh shebang
    Failure Indicators: Syntax errors, missing execute permission
    Evidence: .sisyphus/evidence/task-3-start-sh.txt

  Scenario: start.sh fails fast if /persist not mounted
    Tool: Bash
    Preconditions: start.sh created, no /persist directory
    Steps:
      1. Run `docker run --rm --entrypoint sh montresor-test -c "rm -rf /persist && /app/start.sh"` (simulate missing volume)
      2. Capture exit code and stderr
    Expected Result: Exit code 1, error message mentioning /persist
    Failure Indicators: Exit code 0, or server starts without volume
    Evidence: .sisyphus/evidence/task-3-start-sh-no-volume.txt
  ```

  **Commit**: YES (groups with Task 5)
  - Message: `feat(deploy): add fly.toml and start.sh`
  - Files: `start.sh`

- [ ] 4. Create Dockerfile (Multi-Stage)

  **What to do**:
  - Create `Dockerfile` at project root
  - Use multi-stage build:
    - **Stage 1 (`deps`)**: `FROM oven/bun:1` → `WORKDIR /app` → Copy `package.json`, `bun.lock` → `bun install --frozen-lockfile` → Copy `web/package.json`, `web/bun.lock` → `bun install --frozen-lockfile --cwd web`
    - **Stage 2 (`web-build`)**: From `deps` → Copy `web/` source → `bun --cwd web vite build` → produces `web/dist/`
    - **Stage 3 (`runtime`)**: `FROM oven/bun:1` → `WORKDIR /app` → Copy `node_modules/` from deps (root only, NOT web/node_modules) → Copy `src/`, `package.json`, `tsconfig.json` → Copy `web/dist/` from web-build → Copy `start.sh` → `RUN chmod +x start.sh` → `EXPOSE 3000` → `CMD ["/app/start.sh"]`
  - Runtime stage must NOT include: web/node_modules, web/src, .git, data/, decks/, dist/
  - Set `ENV PORT=3000`

  **Must NOT do**:
  - Do NOT run `tsc` or compile backend — Bun runs .ts directly
  - Do NOT copy web/node_modules into runtime (only needed for vite build)
  - Do NOT use Alpine base — `oven/bun:1` is Debian and works with stream-json
  - Do NOT add `USER` directive or complex permission management — keep simple for demo
  - Do NOT install system dependencies — pdf-lib is pure JS

  **Recommended Agent Profile**:
  - **Category**: `unspecified-high`
    - Reason: Multi-stage Docker builds require careful layer optimization and path management
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 2 (with Tasks 5, 6)
  - **Blocks**: Task 7 (README), Task 8 (Docker QA)
  - **Blocked By**: Task 1 (typecheck clean), Task 2 (.dockerignore), Task 3 (start.sh)

  **References**:

  **Pattern References**:
  - `package.json` — Root dependencies (hono, axios, cheerio, pdf-lib, etc.)
  - `web/package.json` — Frontend dependencies (react, vite, tailwind)
  - `src/server.ts:29-31` — `export default { port, fetch: app.fetch }` — Bun server entry point
  - `src/server.ts:23-24` — `serveStatic({ root: './web/dist' })` — frontend must be at this path in runtime

  **External References**:
  - Bun Docker image: https://hub.docker.com/r/oven/bun — use `oven/bun:1` tag

  **WHY Each Reference Matters**:
  - `package.json` determines what `bun install` needs at root level
  - `web/package.json` shows the separate dep tree for frontend build
  - `server.ts:23-24` confirms the exact path where frontend assets must be: `./web/dist/`
  - `server.ts:29-31` confirms start command: `bun run src/server.ts`

  **Acceptance Criteria**:
  - [ ] `docker build -t montresor-test .` completes successfully
  - [ ] Image contains: `/app/src/`, `/app/web/dist/`, `/app/node_modules/`, `/app/start.sh`
  - [ ] Image does NOT contain: `/app/web/node_modules/`, `/app/web/src/`, `/app/.git/`
  - [ ] `docker run --rm montresor-test bun --version` outputs Bun version

  **QA Scenarios**:

  ```
  Scenario: Docker image builds successfully
    Tool: Bash
    Preconditions: Dockerfile, .dockerignore, start.sh all exist
    Steps:
      1. Run `docker build -t montresor-test . 2>&1`
      2. Verify last line contains "naming to" or "exporting to"
      3. Run `docker images montresor-test --format '{{.Size}}'` to check image size
    Expected Result: Build succeeds, image size < 500MB
    Failure Indicators: Build error, missing dependencies, vite build failure
    Evidence: .sisyphus/evidence/task-4-docker-build.txt

  Scenario: Runtime image has correct contents
    Tool: Bash
    Preconditions: Docker image built
    Steps:
      1. Run `docker run --rm montresor-test ls -la /app/src/server.ts` — file exists
      2. Run `docker run --rm montresor-test ls -la /app/web/dist/index.html` — frontend built
      3. Run `docker run --rm montresor-test ls /app/start.sh` — entrypoint exists
      4. Run `docker run --rm montresor-test sh -c "test -d /app/web/node_modules && echo FAIL || echo OK"` — web deps excluded
    Expected Result: server.ts exists, index.html exists, start.sh exists, web/node_modules absent
    Failure Indicators: Any file missing or web/node_modules present
    Evidence: .sisyphus/evidence/task-4-docker-contents.txt
  ```

  **Commit**: YES (groups with Task 2)
  - Message: `feat(deploy): add Dockerfile and .dockerignore`
  - Files: `Dockerfile`, `.dockerignore`
  - Pre-commit: `docker build -t montresor-test .`

- [ ] 5. Create fly.toml

  **What to do**:
  - Create `fly.toml` at project root
  - Configure:
    - `app = "montresor-decklist"`
    - `primary_region = "cdg"`
    - `[build]` section: use Dockerfile (default, no extra config needed)
    - `[env]` section: `PORT = "3000"`
    - `[http_service]`: `internal_port = 3000`, `force_https = true`, `auto_stop_machines = "off"`, `auto_start_machines = true`, `min_machines_running = 1`
    - `[[vm]]`: `memory = "512mb"`, `cpu_kind = "shared"`, `cpus = 1`
    - `[mounts]`: `source = "montresor_data"`, `destination = "/persist"`
    - `[[http_service.checks]]`: health check on `/api/health`, interval `30s`, timeout `5s`, method `GET`

  **Must NOT do**:
  - Do NOT add `[deploy]` release_command — no migrations needed
  - Do NOT add multiple regions — single cdg deployment
  - Do NOT add `[metrics]` or custom monitoring

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: Single config file with well-defined structure
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 2 (with Tasks 4, 6)
  - **Blocks**: Task 6 (GH Actions refs fly.toml), Task 8 (Docker QA)
  - **Blocked By**: None (can start in Wave 2 even though grouped there)

  **References**:

  **Pattern References**:
  - `src/server.ts:16` — `app.get('/api/health', (c) => c.json({ status: 'ok' }))` — health check endpoint
  - `src/server.ts:28` — `const port = parseInt(process.env.PORT ?? '3000', 10)` — PORT env var

  **External References**:
  - Fly.io fly.toml reference: https://fly.io/docs/reference/configuration/

  **WHY Each Reference Matters**:
  - `server.ts:16` confirms health check path and expected response for fly.toml checks config
  - `server.ts:28` confirms PORT handling — must match `internal_port` in fly.toml

  **Acceptance Criteria**:
  - [ ] `fly.toml` exists at project root
  - [ ] Contains correct app name, region cdg, 512mb memory, volume mount at /persist
  - [ ] Health check configured on /api/health
  - [ ] auto_stop_machines = "off" and min_machines_running = 1

  **QA Scenarios**:

  ```
  Scenario: fly.toml is valid TOML and has required fields
    Tool: Bash
    Preconditions: fly.toml created
    Steps:
      1. Run `bun -e "const fs = require('fs'); const text = fs.readFileSync('fly.toml','utf8'); console.log(text)"` to verify file is readable
      2. Run `grep 'app = "montresor-decklist"' fly.toml` — verify app name
      3. Run `grep 'primary_region = "cdg"' fly.toml` — verify region
      4. Run `grep '/persist' fly.toml` — verify volume mount destination
      5. Run `grep 'auto_stop_machines' fly.toml` — verify always-on config
      6. Run `grep 'internal_port = 3000' fly.toml` — verify port
    Expected Result: All greps return matches. File is readable.
    Failure Indicators: Any grep returns 0 matches, or file not found
    Evidence: .sisyphus/evidence/task-5-fly-toml.txt
  ```

  **Commit**: YES (groups with Task 3)
  - Message: `feat(deploy): add fly.toml and start.sh`
  - Files: `fly.toml`, `start.sh`

- [ ] 6. Create GitHub Actions Deploy Workflow

  **What to do**:
  - Create `.github/workflows/deploy.yml`
  - Workflow triggers on `push` to `master` branch
  - Uses `superfly/flyctl-actions/setup-flyctl@master` to install flyctl
  - Runs `flyctl deploy --remote-only` with `FLY_API_TOKEN` secret
  - Single job, runs on `ubuntu-latest`
  - Name: "Deploy to Fly.io"

  **Must NOT do**:
  - Do NOT add test/build/lint steps — Dockerfile handles the build
  - Do NOT add staging/preview environments
  - Do NOT add manual approval gates
  - Do NOT trigger on pull requests — only push to master

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: Boilerplate GH Actions workflow, well-documented pattern
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 2 (with Tasks 4, 5)
  - **Blocks**: Task 8 (QA validation)
  - **Blocked By**: Task 5 (fly.toml must exist for flyctl deploy to reference)

  **References**:

  **External References**:
  - Fly.io GH Actions: https://fly.io/docs/launch/continuous-deployment-with-github-actions/
  - superfly/flyctl-actions: https://github.com/superfly/flyctl-actions

  **WHY Each Reference Matters**:
  - Official Fly.io docs show the exact GH Actions workflow structure
  - superfly/flyctl-actions is the official action for installing flyctl

  **Acceptance Criteria**:
  - [ ] `.github/workflows/deploy.yml` exists
  - [ ] Triggers on push to `master`
  - [ ] Uses `FLY_API_TOKEN` secret
  - [ ] Runs `flyctl deploy --remote-only`

  **QA Scenarios**:

  ```
  Scenario: GitHub Actions YAML is valid and has required fields
    Tool: Bash
    Preconditions: deploy.yml created
    Steps:
      1. Run `bun -e "const yaml = require('yaml'); const fs = require('fs'); const d = yaml.parse(fs.readFileSync('.github/workflows/deploy.yml','utf8')); console.log(JSON.stringify(d, null, 2))"` OR if yaml module not available, use `grep`-based validation
      2. Run `grep 'master' .github/workflows/deploy.yml` — verify trigger branch
      3. Run `grep 'FLY_API_TOKEN' .github/workflows/deploy.yml` — verify secret ref
      4. Run `grep 'flyctl deploy' .github/workflows/deploy.yml` — verify deploy command
    Expected Result: File parses without error, all greps return matches
    Failure Indicators: Parse error, missing branch/secret/command references
    Evidence: .sisyphus/evidence/task-6-gh-actions.txt

  Scenario: Workflow references correct branch
    Tool: Bash
    Preconditions: deploy.yml created
    Steps:
      1. Run `grep -A2 "push:" .github/workflows/deploy.yml`
      2. Verify "master" appears in branches list (NOT "main")
    Expected Result: Trigger branch is "master"
    Failure Indicators: "main" instead of "master", or missing branch filter
    Evidence: .sisyphus/evidence/task-6-branch-check.txt
  ```

  **Commit**: YES
  - Message: `feat(ci): add GitHub Actions deploy workflow`
  - Files: `.github/workflows/deploy.yml`
  - Pre-commit: `grep -q 'flyctl deploy' .github/workflows/deploy.yml`

- [ ] 7. Add README Deployment Section

  **What to do**:
  - Edit `README.md` (or create if it doesn't exist)
  - Add a `## Deployment` section documenting:
    - Prerequisites: Fly.io account, `flyctl` CLI installed, `FLY_API_TOKEN` set as GitHub secret
    - First-time setup: `fly launch` (or `fly apps create montresor-decklist`), `fly volumes create montresor_data --region cdg --size 1`
    - Manual deploy: `fly deploy`
    - Auto-deploy: Push to `master` triggers GitHub Actions
    - Monitoring: `fly logs`, `fly status`
    - URL: `https://montresor-decklist.fly.dev`
    - Volume info: Data persists in `/persist` (decks + Scryfall cache)
    - First startup note: Scryfall card lookup downloads automatically (~2-5 min first time)
    - Cost: ~$2-3/month (shared-cpu-1x 512MB + 1GB volume)

  **Must NOT do**:
  - Do NOT rewrite existing README content — only ADD a deployment section
  - Do NOT add contributor guidelines, license, or other unrelated sections

  **Recommended Agent Profile**:
  - **Category**: `writing`
    - Reason: Documentation writing task
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 3 (with Task 8)
  - **Blocks**: None
  - **Blocked By**: Task 4 (Dockerfile), Task 5 (fly.toml) — need to reference actual file contents

  **References**:

  **Pattern References**:
  - `fly.toml` (Task 5) — App name, region, volume config to document
  - `.github/workflows/deploy.yml` (Task 6) — CI/CD flow to document
  - `Dockerfile` (Task 4) — Build process to document

  **Acceptance Criteria**:
  - [ ] README.md contains a `## Deployment` section
  - [ ] Documents prerequisites, first-time setup, deploy commands, URL, and cost

  **QA Scenarios**:

  ```
  Scenario: README has deployment section
    Tool: Bash
    Preconditions: README.md updated
    Steps:
      1. Run `grep -c "## Deployment" README.md`
      2. Run `grep -c "fly deploy" README.md`
      3. Run `grep -c "montresor-decklist.fly.dev" README.md`
    Expected Result: All greps return ≥ 1
    Failure Indicators: Missing deployment section or key commands
    Evidence: .sisyphus/evidence/task-7-readme.txt
  ```

  **Commit**: YES
  - Message: `docs: add deployment section to README`
  - Files: `README.md`

- [ ] 8. Local Docker Build & QA Verification

  **What to do**:
  - Build the Docker image locally: `docker build -t montresor-test .`
  - Run the container with a volume: `docker run -d --name montresor-qa -p 3000:3000 -v /tmp/montresor-persist:/persist montresor-test`
  - Wait for startup (including potential Scryfall download): `sleep 5`
  - Execute ALL verification scenarios below
  - Clean up: `docker stop montresor-qa && docker rm montresor-qa`
  - Save all evidence to `.sisyphus/evidence/`

  **Must NOT do**:
  - Do NOT actually deploy to Fly.io — local Docker verification only
  - Do NOT modify any files — this task is read-only verification
  - Do NOT skip any scenario — all must be executed and evidenced

  **Recommended Agent Profile**:
  - **Category**: `unspecified-high`
    - Reason: Comprehensive QA suite requiring Docker commands and careful validation
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 3 (with Task 7)
  - **Blocks**: F1-F4 (final verification depends on QA passing)
  - **Blocked By**: Tasks 4, 5, 6 (all deployment files must exist)

  **References**:

  **Pattern References**:
  - `src/server.ts:16` — `GET /api/health → {status: 'ok'}` — health check endpoint
  - `src/server.ts:23-24` — Static file serving from `./web/dist/`
  - `src/api/routes/decks.ts` — `GET /api/decks` returns deck list (empty array on fresh volume)

  **Acceptance Criteria**:
  - [ ] Docker image builds successfully
  - [ ] Container starts without errors
  - [ ] Health check responds: `GET /api/health → {"status":"ok"}`
  - [ ] Frontend served: `GET / → 200`
  - [ ] SPA fallback works: `GET /decks/anything → 200` (serves index.html)
  - [ ] API responds: `GET /api/decks → []` (empty array, fresh volume)
  - [ ] Symlinks correct: `decks/ → /persist/decks`, `data/ → /persist/data`
  - [ ] Volume persistence: write + read through symlink

  **QA Scenarios**:

  ```
  Scenario: Health check responds
    Tool: Bash
    Preconditions: Container running on port 3000
    Steps:
      1. Run `curl -s http://localhost:3000/api/health`
      2. Compare response to expected
    Expected Result: Response is exactly `{"status":"ok"}`
    Failure Indicators: Connection refused, 500 error, wrong response body
    Evidence: .sisyphus/evidence/task-8-health.txt

  Scenario: Frontend is served
    Tool: Bash
    Preconditions: Container running
    Steps:
      1. Run `curl -s -o /dev/null -w '%{http_code}' http://localhost:3000/`
      2. Run `curl -s http://localhost:3000/ | head -5` (check HTML content)
    Expected Result: HTTP 200, response contains `<!DOCTYPE html>` or `<html`
    Failure Indicators: 404, 500, or empty response
    Evidence: .sisyphus/evidence/task-8-frontend.txt

  Scenario: SPA fallback serves index.html
    Tool: Bash
    Preconditions: Container running
    Steps:
      1. Run `curl -s -o /dev/null -w '%{http_code}' http://localhost:3000/decks/nonexistent-route`
    Expected Result: HTTP 200 (SPA fallback to index.html)
    Failure Indicators: 404 (missing SPA fallback in server config)
    Evidence: .sisyphus/evidence/task-8-spa-fallback.txt

  Scenario: API returns empty deck list on fresh volume
    Tool: Bash
    Preconditions: Container running with empty volume
    Steps:
      1. Run `curl -s http://localhost:3000/api/decks`
      2. Parse as JSON
    Expected Result: Response is `[]` or a JSON array (empty or with any auto-generated data)
    Failure Indicators: 500 error, connection refused, non-JSON response
    Evidence: .sisyphus/evidence/task-8-api-decks.txt

  Scenario: Symlinks correctly point to volume
    Tool: Bash
    Preconditions: Container running
    Steps:
      1. Run `docker exec montresor-qa ls -la /app/decks`
      2. Run `docker exec montresor-qa ls -la /app/data`
      3. Verify both are symlinks pointing to /persist/
    Expected Result: `decks -> /persist/decks` and `data -> /persist/data`
    Failure Indicators: Regular directory (not symlink), or broken symlink
    Evidence: .sisyphus/evidence/task-8-symlinks.txt

  Scenario: Volume persistence works through symlinks
    Tool: Bash
    Preconditions: Container running
    Steps:
      1. Run `docker exec montresor-qa sh -c 'echo "test" > /app/decks/test-persist.txt'`
      2. Run `docker exec montresor-qa cat /persist/decks/test-persist.txt`
      3. Run `docker exec montresor-qa rm /app/decks/test-persist.txt`
    Expected Result: Content written via /app/decks/ is readable via /persist/decks/
    Failure Indicators: File not found at /persist path, or permission error
    Evidence: .sisyphus/evidence/task-8-persistence.txt
  ```

  **Commit**: NO (verification only, no file changes)

---

## Final Verification Wave (MANDATORY — after ALL implementation tasks)

> 4 review agents run in PARALLEL. ALL must APPROVE. Rejection → fix → re-run.

- [ ] F1. **Plan Compliance Audit** — `oracle`
  Read the plan end-to-end. For each "Must Have": verify implementation exists (read file, curl endpoint, run command). For each "Must NOT Have": search codebase for forbidden patterns — reject with file:line if found. Check evidence files exist in .sisyphus/evidence/. Compare deliverables against plan.
  Output: `Must Have [N/N] | Must NOT Have [N/N] | Tasks [N/N] | VERDICT: APPROVE/REJECT`

- [ ] F2. **Code Quality Review** — `unspecified-high`
  Run `bun run typecheck` + `bun run test --run`. Review all new files (Dockerfile, fly.toml, start.sh, deploy.yml, .dockerignore) for: syntax errors, security issues (exposed secrets, unsafe permissions), best practices (multi-stage Docker, minimal image size). Check no application code was modified.
  Output: `Typecheck [PASS/FAIL] | Tests [N pass/N fail] | New Files [N clean/N issues] | VERDICT`

- [ ] F3. **Real Manual QA** — `unspecified-high`
  Start from clean state. Execute EVERY QA scenario from EVERY task — follow exact steps, capture evidence. Build Docker image locally, run container, test health check, test static serving, test API routes, test symlinks. Save to `.sisyphus/evidence/final-qa/`.
  Output: `Scenarios [N/N pass] | Integration [N/N] | Edge Cases [N tested] | VERDICT`

- [ ] F4. **Scope Fidelity Check** — `deep`
  For each task: read "What to do", read actual diff (git log/diff). Verify 1:1 — everything in spec was built (no missing), nothing beyond spec was built (no creep). Check "Must NOT do" compliance: no application logic changes, no CORS, no auth, no logging framework. Flag unaccounted changes.
  Output: `Tasks [N/N compliant] | Contamination [CLEAN/N issues] | Unaccounted [CLEAN/N files] | VERDICT`

---

## Commit Strategy

| # | Commit | Files | Verification |
|---|---|---|---|
| 1 | `fix(ts): resolve typecheck errors if any` | `src/utils/card-categories.ts` (if needed) | `bun run typecheck` exits 0 |
| 2 | `feat(deploy): add Dockerfile and .dockerignore` | `Dockerfile`, `.dockerignore` | `docker build -t montresor-test .` succeeds |
| 3 | `feat(deploy): add fly.toml and start.sh` | `fly.toml`, `start.sh` | File review |
| 4 | `feat(ci): add GitHub Actions deploy workflow` | `.github/workflows/deploy.yml` | YAML validation |
| 5 | `docs: add deployment section to README` | `README.md` | Review |

---

## Success Criteria

### Verification Commands
```bash
bun run typecheck              # Expected: exits 0
bun run test --run             # Expected: all tests pass (after cli.test.ts hardcoded path fix)
docker build -t montresor-test .   # Expected: builds successfully
docker run -d --name montresor-qa -p 3000:3000 -v /tmp/montresor-persist:/persist montresor-test
curl -s http://localhost:3000/api/health   # Expected: {"status":"ok"}
curl -s -o /dev/null -w '%{http_code}' http://localhost:3000/   # Expected: 200
docker exec montresor-qa ls -la /app/decks   # Expected: symlink → /persist/decks
docker exec montresor-qa ls -la /app/data    # Expected: symlink → /persist/data
```

### Final Checklist
- [ ] All "Must Have" present
- [ ] All "Must NOT Have" absent
- [ ] Typecheck passes
- [ ] Existing tests pass
- [ ] Docker image builds and runs
- [ ] Health check responds
- [ ] Frontend served
- [ ] Symlinks work
- [ ] GitHub Actions YAML valid
- [ ] README documents deployment
