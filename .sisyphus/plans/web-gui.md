# Web GUI — Montresor Decklist

## TL;DR

> **Quick Summary**: Add a full web interface (React + Hono) to the existing MTG deck management CLI. Allows listing, viewing (with 40/60 card overlay), editing 40-card versions, scraping formats, running reduce, generating selections, and exporting PDF reports — all from the browser.
> 
> **Deliverables**:
> - Hono REST API server (Bun-native) exposing all deck operations
> - React SPA with Vite + Tailwind (deck list, detail, editing, scrape, PDF export)
> - Server-side PDF generation (1 deck/page with metadata summary)
> - Dark mode, Scryfall card images on hover, mana curve chart, color pips, category badges
> 
> **Estimated Effort**: Large
> **Parallel Execution**: YES — 5 waves
> **Critical Path**: Task 1 → Task 6 → Task 14 → Task 15 → Task 20

---

## Context

### Original Request
User wants to upgrade the existing CLI-only MTG deck management tool with a web GUI. Core needs: list decks, view with 40/60 card overlay, edit 40-card version manually, scrape formats, reduce decks, generate selections, and export PDF reports. Multiple nice-to-have enhancements (card images, mana curve, dark mode, etc.) all confirmed.

### Interview Summary
**Key Discussions**:
- **Framework**: React + Hono (Bun-native). Vite for bundling.
- **Style**: Tailwind CSS with dark mode support
- **40-card editing**: Manual edits replace algorithmic result. Re-run reduce to reset to auto.
- **Deployment**: Hosted on server, no auth needed (trusted tool)
- **CLI**: Stays alongside web, not replaced
- **Overlay UX**: Unified list — excluded cards greyed/struck, reduced quantities as "2/4"
- **Scrape grey-out**: Simple presence check (≥1 deck of format exists)
- **Generate**: Transient highlight in list (not persisted)
- **PDF**: Server-side, downloadable file

**Research Findings**:
- `inferColorsFromArchetype` exists but is PRIVATE in `scrape.service.ts` — must be extracted
- `DeckSummary` is missing `metaShare` field — must be extended
- `reduceDeck` mutates its input — API must handle carefully
- `reduce.command.ts` uses test fixtures for card data — API must use real `ensureCardLookup`
- `scrapeFormat` takes 30-60s — must be async (202 + polling)
- Puppeteer has confirmed Bun incompatibilities — use `pdf-lib` for structured PDF
- `decks/` is gitignored — app must handle empty state

### Metis Review
**Identified Gaps** (addressed):
- `inferColorsFromArchetype` private → Wave 1 extracts to shared utils
- `DeckSummary` missing metaShare/colors → Wave 1 extends the type
- Scrape is long-running → Async 202 + status polling pattern
- Puppeteer Bun bugs → Using pdf-lib (pure JS, no browser needed)
- Scryfall card lookup needs pre-warming → Server startup pre-loads cache
- `reduceDeck` mutation → API deep-clones deck before passing
- Re-scrape orphaned decks → Upsert behavior (current), documented
- Pedagogical decks not mentioned → Visible in list with badge, filterable
- 40-card editing scope → Toggle from 60-card list only, no card search/autocomplete

---

## Work Objectives

### Core Objective
Add a complete web GUI to the Montresor MTG deck management tool, enabling all existing CLI operations plus enhanced visualization through a browser interface.

### Concrete Deliverables
- `src/server.ts` — Hono server entry point
- `src/api/routes/*.ts` — REST API endpoints (decks, scrape, generate, pdf)
- `web/` — React SPA (Vite + Tailwind)
- Server-side PDF generation via pdf-lib
- Full test coverage for API + key React components

### Definition of Done
- [ ] `bun run src/server.ts` starts the server and serves the SPA
- [ ] All API endpoints return correct data per contract
- [ ] Deck list shows all columns (name, format, metashare, category badge, color pips, hasReduced)
- [ ] Deck detail shows unified 40/60 overlay with visual indicators
- [ ] 40-card version can be manually edited and saved
- [ ] Scraping can be triggered per format from the GUI
- [ ] Reduce can be triggered per deck from the GUI
- [ ] Generate N tier T highlights selected decks in the list
- [ ] PDF export generates a downloadable multi-page PDF
- [ ] Dark mode toggle works across all pages
- [ ] `bun test --run` passes all tests (API + React)
- [ ] Existing CLI (`bun run src/index.ts`) still works unchanged

### Must Have
- All 8 core features listed in interview
- All 7 nice-to-have features confirmed
- API tests for every endpoint
- React component tests for key interactions (overlay, editing, PDF selection)

### Must NOT Have (Guardrails)
- No authentication or session management
- No database — keep JsonStorage as persistence layer
- No WebSocket — use HTTP polling for scrape status
- No card search/autocomplete for 40-card editing — toggle from 60-card list only
- No deck creation from scratch — only scraped decks + reduce/edit
- No sideboard support
- No charting library (recharts, chart.js) — pure CSS bar chart for mana curve
- No Puppeteer — use pdf-lib for PDF generation
- Do NOT modify `src/index.ts` (CLI entry) or existing `src/commands/` structure
- Do NOT replace existing services — API routes CALL existing services

---

## Verification Strategy

> **ZERO HUMAN INTERVENTION** — ALL verification is agent-executed. No exceptions.

### Test Decision
- **Infrastructure exists**: YES (vitest, 14 test files)
- **Automated tests**: YES (tests-after — each API route + key React components)
- **Framework**: vitest with dual environments (node for API, jsdom for React)

### QA Policy
Every task MUST include agent-executed QA scenarios.
Evidence saved to `.sisyphus/evidence/task-{N}-{scenario-slug}.{ext}`.

- **API endpoints**: Use Bash (curl) — send requests, assert status + response fields
- **React components**: Use Playwright (playwright skill) — navigate, interact, assert DOM, screenshot
- **Build/Types**: Use Bash — `bun run typecheck`, `bun test --run`

---

## Execution Strategy

### Parallel Execution Waves

```
Wave 1 (Foundation — all parallel, start immediately):
├── Task 1: Extract color utils + extend DeckSummary [quick]
├── Task 2: Hono server entry + health check + static serving [quick]
├── Task 3: React + Vite SPA scaffold + Tailwind + routing + layout [visual-engineering]
├── Task 4: API Zod schemas + error handler middleware [quick]
└── Task 5: Vitest dual-env projects config [quick]

Wave 2 (Backend API — all parallel, depends on Wave 1):
├── Task 6: GET /api/decks + GET /api/formats/status [quick]
├── Task 7: GET /api/decks/:id (detail + mana curve data) [unspecified-high]
├── Task 8: DELETE /api/decks/:id [quick]
├── Task 9: PUT /api/decks/:id/reduced-cards [quick]
├── Task 10: POST /api/decks/:id/reduce [unspecified-high]
├── Task 11: POST /api/generate [quick]
├── Task 12: POST /api/scrape/:format + status polling [deep]
└── Task 13: POST /api/pdf [unspecified-high]

Wave 3 (Frontend core — mostly parallel, depends on Wave 2):
├── Task 14: API client module (typed fetch wrappers) [quick]
├── Task 15: Deck list page (table, all columns, search, sort, actions) [visual-engineering]
├── Task 16: Deck detail page (overlay, images, mana curve, clipboard) [visual-engineering]
├── Task 17: 40-card editing UI [visual-engineering]
└── Task 18: Scrape controls page [visual-engineering]

Wave 4 (Frontend advanced — parallel, depends on Wave 3):
├── Task 19: Generate N tier T controls + highlight [visual-engineering]
├── Task 20: PDF export UI (multi-select, version choice, download) [visual-engineering]
└── Task 21: Dark mode polish [visual-engineering]

Wave FINAL (Verification — parallel, depends on all):
├── Task F1: Plan compliance audit [oracle]
├── Task F2: Code quality review [unspecified-high]
├── Task F3: Real manual QA [unspecified-high]
└── Task F4: Scope fidelity check [deep]

Critical Path: Task 1 → Task 6 → Task 14 → Task 15 → Task 20
Parallel Speedup: ~65% faster than sequential
Max Concurrent: 8 (Wave 2)
```

### Dependency Matrix

| Task | Depends On | Blocks | Wave |
|------|-----------|--------|------|
| 1 | — | 6, 7, 15 | 1 |
| 2 | — | 6-13 | 1 |
| 3 | — | 14-21 | 1 |
| 4 | — | 6-13 | 1 |
| 5 | — | 6-13, 15-18 | 1 |
| 6 | 1, 2, 4 | 14, 15 | 2 |
| 7 | 2, 4 | 14, 16 | 2 |
| 8 | 2, 4 | 14, 15 | 2 |
| 9 | 2, 4 | 14, 17 | 2 |
| 10 | 2, 4 | 14, 15 | 2 |
| 11 | 2, 4 | 14, 19 | 2 |
| 12 | 2, 4 | 14, 18 | 2 |
| 13 | 2, 4 | 14, 20 | 2 |
| 14 | 6-13 | 15-21 | 3 |
| 15 | 3, 14 | 19, 20 | 3 |
| 16 | 3, 14 | 17 | 3 |
| 17 | 16 | — | 3 |
| 18 | 3, 14 | — | 3 |
| 19 | 15 | — | 4 |
| 20 | 15 | — | 4 |
| 21 | 3, 15, 16 | — | 4 |
| F1-F4 | 1-21 | — | FINAL |

### Agent Dispatch Summary

- **Wave 1**: **5** — T1 → `quick`, T2 → `quick`, T3 → `visual-engineering`, T4 → `quick`, T5 → `quick`
- **Wave 2**: **8** — T6 → `quick`, T7 → `unspecified-high`, T8 → `quick`, T9 → `quick`, T10 → `unspecified-high`, T11 → `quick`, T12 → `deep`, T13 → `unspecified-high`
- **Wave 3**: **5** — T14 → `quick`, T15 → `visual-engineering`, T16 → `visual-engineering`, T17 → `visual-engineering`, T18 → `visual-engineering`
- **Wave 4**: **3** — T19 → `visual-engineering`, T20 → `visual-engineering`, T21 → `visual-engineering`
- **FINAL**: **4** — F1 → `oracle`, F2 → `unspecified-high`, F3 → `unspecified-high` + `playwright`, F4 → `deep`

---

## TODOs

- [ ] 1. Extract color utils + extend DeckSummary

  **What to do**:
  - Extract `inferColorsFromArchetype` and `ARCHETYPE_COLOR_TOKENS` from `src/commands/scrape/scrape.service.ts:15-148` into a new `src/utils/colors.ts` module
  - Re-export `inferColorsFromArchetype` from `scrape.service.ts` to avoid breaking existing imports (import from utils, re-export)
  - Extend `DeckSummary` in `src/commands/list/list.service.ts` to include `metaShare?: number` and `colors: string[]`
  - Update `listDecks()` to populate `metaShare` from `deck.metaShare` and `colors` from `inferColorsFromArchetype(deck.name)`
  - Update existing tests in `list.service.test.ts` to assert the new fields
  - Create `src/utils/colors.test.ts` with tests for color inference

  **Must NOT do**:
  - Do NOT modify `DeckFile` type — colors are inferred at runtime, not stored
  - Do NOT change the behavior of existing CLI commands

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: Simple extraction refactor + type extension, 3-4 files
  - **Skills**: []
    - No special skills needed — pure TypeScript refactoring

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 1 (with Tasks 2, 3, 4, 5)
  - **Blocks**: Tasks 6, 7, 15
  - **Blocked By**: None

  **References**:

  **Pattern References**:
  - `src/commands/scrape/scrape.service.ts:15-43` — `ARCHETYPE_COLOR_TOKENS` array to extract
  - `src/commands/scrape/scrape.service.ts:140-148` — `inferColorsFromArchetype` function to extract
  - `src/commands/list/list.service.ts:6-15` — `DeckSummary` interface to extend
  - `src/commands/list/list.service.ts:31-51` — `listDecks` mapping logic to update

  **API/Type References**:
  - `src/types/deck.ts:6-21` — `DeckFile` type (read-only, DO NOT modify)

  **Test References**:
  - `src/commands/list/list.service.test.ts` — Existing tests to update with new fields
  - `src/commands/scrape/scrape.service.test.ts` — Verify scrape still works after extraction

  **Acceptance Criteria**:
  - [ ] `src/utils/colors.ts` exists and exports `inferColorsFromArchetype` and `ARCHETYPE_COLOR_TOKENS`
  - [ ] `src/commands/scrape/scrape.service.ts` imports from `../utils/colors.ts` — no duplicate code
  - [ ] `DeckSummary` has `metaShare?: number` and `colors: string[]` fields
  - [ ] `listDecks()` returns `metaShare` and `colors` in each summary
  - [ ] `bun test --run` passes all tests (existing + new)
  - [ ] `bun run typecheck` passes

  **QA Scenarios**:

  ```
  Scenario: Color inference returns correct WUBRG for known archetypes
    Tool: Bash (bun test)
    Preconditions: src/utils/colors.test.ts created
    Steps:
      1. Run `bun test src/utils/colors.test.ts --run`
      2. Assert tests cover: "Boros"→["R","W"], "Grixis"→["U","B","R"], "Mono-Red"→["R"], unknown→[]
    Expected Result: All tests pass
    Evidence: .sisyphus/evidence/task-1-color-inference.txt

  Scenario: listDecks returns metaShare and colors
    Tool: Bash (bun test)
    Preconditions: list.service.test.ts updated
    Steps:
      1. Run `bun test src/commands/list/list.service.test.ts --run`
      2. Assert DeckSummary objects contain metaShare and colors fields
    Expected Result: All tests pass
    Evidence: .sisyphus/evidence/task-1-list-extended.txt

  Scenario: Existing scrape tests still pass after extraction
    Tool: Bash (bun test)
    Steps:
      1. Run `bun test src/commands/scrape/scrape.service.test.ts --run`
    Expected Result: All tests pass (no regression)
    Evidence: .sisyphus/evidence/task-1-scrape-regression.txt
  ```

  **Commit**: YES
  - Message: `refactor(types): extract color utils and extend DeckSummary with metaShare/colors`
  - Files: `src/utils/colors.ts`, `src/utils/colors.test.ts`, `src/commands/scrape/scrape.service.ts`, `src/commands/list/list.service.ts`, `src/commands/list/list.service.test.ts`
  - Pre-commit: `bun test --run`

- [ ] 2. Hono server entry point + health check + static serving

  **What to do**:
  - Install Hono: `bun add hono`
  - Create `src/server.ts` — Hono app with:
    - `GET /api/health` → `{ status: "ok" }`
    - Static file serving for the React SPA build (from `web/dist/`)
    - SPA fallback: all non-API routes serve `index.html`
    - Instantiate `JsonStorage` pointing to `decks/` directory
    - Pre-warm Scryfall card lookup at startup via `ensureCardLookup('data')` — store as module-level cached Map
    - Export the `app` instance for testing
  - Add `"server"` script to `package.json`: `"bun run src/server.ts"`
  - Create `src/server.test.ts` — test health endpoint using `app.request()`

  **Must NOT do**:
  - Do NOT modify `src/index.ts` (CLI entry)
  - Do NOT add WebSocket
  - Do NOT add authentication middleware
  - Do NOT use `hono/node-server` — use `hono/bun`

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: Single new file + package.json update
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 1 (with Tasks 1, 3, 4, 5)
  - **Blocks**: Tasks 6-13
  - **Blocked By**: None

  **References**:

  **Pattern References**:
  - `src/index.ts` — Existing CLI entry point (DO NOT modify, but understand the pattern)
  - `src/storage/json-storage.ts:10-12` — How to instantiate JsonStorage with a directory path

  **API/Type References**:
  - `src/storage/storage.interface.ts` — DeckStorage interface the server will use
  - `src/scryfall/scryfall.service.ts` — `ensureCardLookup` for pre-warming (find the export)

  **External References**:
  - Hono Bun adapter: `import { Hono } from 'hono'` + `import { serveStatic } from 'hono/bun'`
  - Hono testing: `app.request('/api/health')` returns a Response object

  **Acceptance Criteria**:
  - [ ] `src/server.ts` exists and exports a Hono app
  - [ ] `bun run src/server.ts` starts server without errors
  - [ ] `GET /api/health` returns `200 { status: "ok" }`
  - [ ] Non-API routes fall back to SPA (index.html) when `web/dist/` exists
  - [ ] `bun test --run` passes including server tests
  - [ ] `bun run typecheck` passes

  **QA Scenarios**:

  ```
  Scenario: Health endpoint responds correctly
    Tool: Bash (curl)
    Preconditions: Server started via `bun run src/server.ts &`
    Steps:
      1. curl -s http://localhost:3000/api/health
      2. Assert response is `{"status":"ok"}`
      3. Assert HTTP status is 200
    Expected Result: JSON response with status "ok"
    Failure Indicators: Non-200 status, missing response body, server crash
    Evidence: .sisyphus/evidence/task-2-health-endpoint.txt

  Scenario: Server test passes via app.request
    Tool: Bash (bun test)
    Steps:
      1. Run `bun test src/server.test.ts --run`
    Expected Result: All tests pass
    Evidence: .sisyphus/evidence/task-2-server-test.txt
  ```

  **Commit**: YES
  - Message: `feat(api): add Hono server entry with health check and static serving`
  - Files: `src/server.ts`, `src/server.test.ts`, `package.json`
  - Pre-commit: `bun test --run`

- [ ] 3. React + Vite SPA scaffold + Tailwind + routing + layout

  **What to do**:
  - Create `web/` directory as a separate Vite React project:
    - `web/index.html` — SPA entry with `<div id="root">`
    - `web/vite.config.ts` — Vite config with React plugin, proxy `/api` to Hono server in dev
    - `web/tsconfig.json` — extends root tsconfig, adds path alias `@/` for `web/src/`
    - `web/tailwind.config.js` — Tailwind config with dark mode `class` strategy
    - `web/postcss.config.js` — PostCSS with Tailwind + autoprefixer
  - Create shell components:
    - `web/src/main.tsx` — React root with React Router
    - `web/src/App.tsx` — Layout with dark mode toggle (persisted to localStorage), header with nav links
    - `web/src/pages/DeckListPage.tsx` — Placeholder page
    - `web/src/pages/DeckDetailPage.tsx` — Placeholder page with route param `:id`
    - `web/src/pages/ScrapePage.tsx` — Placeholder page
    - `web/src/styles/globals.css` — Tailwind directives (`@tailwind base/components/utilities`)
  - Add scripts to root `package.json`:
    - `"web:dev"`: `"bun --cwd web vite"`
    - `"web:build"`: `"bun --cwd web vite build"`
  - Install React deps: `bun add --cwd web react react-dom react-router-dom`
  - Install dev deps: `bun add --cwd web -d @vitejs/plugin-react vite tailwindcss postcss autoprefixer @types/react @types/react-dom typescript`

  **Must NOT do**:
  - Do NOT install a UI component library (no shadcn, no MUI)
  - Do NOT install a state management library (no Redux, no Zustand)
  - Do NOT install a charting library
  - Do NOT install a CSS-in-JS library

  **Recommended Agent Profile**:
  - **Category**: `visual-engineering`
    - Reason: Frontend scaffolding with Vite + React + Tailwind setup, layout design
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 1 (with Tasks 1, 2, 4, 5)
  - **Blocks**: Tasks 14-21
  - **Blocked By**: None

  **References**:

  **Pattern References**:
  - `tsconfig.json` — Root TypeScript config to extend from
  - `package.json` — Root package.json to add scripts to

  **External References**:
  - Vite React setup: `@vitejs/plugin-react`
  - Tailwind dark mode: `darkMode: 'class'` in config
  - React Router: `createBrowserRouter` with `<RouterProvider>`
  - Vite proxy: `server.proxy` in vite.config.ts for API calls

  **Acceptance Criteria**:
  - [ ] `web/` directory exists with full Vite + React + Tailwind project
  - [ ] `bun --cwd web vite build` produces `web/dist/` without errors
  - [ ] `bun --cwd web vite` starts dev server
  - [ ] Dark mode toggle switches `<html class="dark">` and persists to localStorage
  - [ ] Three routes exist: `/` (list), `/deck/:id` (detail), `/scrape` (scrape page)
  - [ ] Navigation between pages works

  **QA Scenarios**:

  ```
  Scenario: Vite build completes without errors
    Tool: Bash
    Steps:
      1. Run `bun --cwd web vite build`
      2. Assert exit code 0
      3. Assert `web/dist/index.html` exists
    Expected Result: Build succeeds, dist directory created
    Evidence: .sisyphus/evidence/task-3-vite-build.txt

  Scenario: React app renders with routing
    Tool: Playwright (playwright skill)
    Preconditions: Dev server started via `bun --cwd web vite &`
    Steps:
      1. Navigate to `http://localhost:5173/`
      2. Assert page title or header contains app name
      3. Click navigation link to "/scrape"
      4. Assert URL changed to "/scrape"
      5. Navigate to "/deck/test-id"
      6. Assert route renders detail placeholder
    Expected Result: All routes render without errors
    Evidence: .sisyphus/evidence/task-3-routing.png

  Scenario: Dark mode toggle works
    Tool: Playwright (playwright skill)
    Steps:
      1. Navigate to `http://localhost:5173/`
      2. Click dark mode toggle button
      3. Assert `<html>` element has class "dark"
      4. Reload page
      5. Assert dark mode persisted (class "dark" still present)
    Expected Result: Dark mode toggles and persists across reloads
    Evidence: .sisyphus/evidence/task-3-dark-mode.png
  ```

  **Commit**: YES
  - Message: `feat(web): scaffold React SPA with Vite, Tailwind, React Router, and dark mode`
  - Files: `web/*`, `package.json`
  - Pre-commit: `bun --cwd web vite build`

- [ ] 4. API Zod schemas + error handler middleware

  **What to do**:
  - Create `src/api/schemas.ts` — Zod schemas for API request/response validation:
    - `ReducedCardsBodySchema` — `z.object({ reducedCards: z.array(CardEntrySchema) })`
    - `GenerateBodySchema` — `z.object({ format: z.enum([...SUPPORTED_FORMATS]), tier: z.enum(['1','2','3']).transform(Number), count: z.number().int().positive() })`
    - `PdfBodySchema` — `z.object({ deckIds: z.array(z.string().min(1)), version: z.enum(['40', '60']) })`
    - `ScrapeParamsSchema` — `z.object({ format: z.enum([...SUPPORTED_FORMATS]) })`
  - Create `src/api/middleware/error-handler.ts` — Hono middleware that catches errors:
    - `ZodError` → 400 with parsed error details
    - `ENOENT` / "not found" → 404
    - Generic errors → 500 with message
  - Create `src/api/types.ts` — TypeScript types for API responses:
    - `ApiDeckSummary` (what GET /api/decks returns per item)
    - `ApiDeckDetail` (what GET /api/decks/:id returns)
    - `ApiFormatStatus` (what GET /api/formats/status returns)
    - `ApiScrapeJob` (what POST /api/scrape returns)
    - `ApiGenerateResult` (what POST /api/generate returns)
  - Create tests: `src/api/schemas.test.ts`

  **Must NOT do**:
  - Do NOT duplicate existing schemas — import `CardEntrySchema`, `DeckFileSchema` from `src/types/schemas.ts`
  - Do NOT add auth middleware

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: Type definitions + validation schemas, no complex logic
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 1 (with Tasks 1, 2, 3, 5)
  - **Blocks**: Tasks 6-13
  - **Blocked By**: None

  **References**:

  **Pattern References**:
  - `src/types/schemas.ts:1-23` — Existing Zod schemas to reuse (CardEntrySchema, DeckFileSchema)
  - `src/types/formats.ts:1-2` — `SUPPORTED_FORMATS` array for enum validation

  **API/Type References**:
  - `src/types/deck.ts:1-21` — DeckFile, CardEntry types
  - `src/commands/list/list.service.ts:6-15` — DeckSummary (extended in Task 1)

  **Test References**:
  - `src/types/schemas.test.ts` — Existing schema test patterns to follow

  **Acceptance Criteria**:
  - [ ] `src/api/schemas.ts` exports all request validation schemas
  - [ ] `src/api/types.ts` exports all API response types
  - [ ] `src/api/middleware/error-handler.ts` handles ZodError → 400, not found → 404, generic → 500
  - [ ] `bun test src/api/schemas.test.ts --run` passes
  - [ ] `bun run typecheck` passes

  **QA Scenarios**:

  ```
  Scenario: Zod schemas reject invalid input
    Tool: Bash (bun test)
    Steps:
      1. Run `bun test src/api/schemas.test.ts --run`
      2. Assert tests cover: invalid format string rejected, empty deckIds rejected, invalid version rejected
    Expected Result: All validation tests pass
    Evidence: .sisyphus/evidence/task-4-schemas.txt

  Scenario: Error handler formats errors correctly
    Tool: Bash (bun test)
    Steps:
      1. Run `bun test src/api/middleware/ --run` (if separate test exists)
      2. Verify ZodError produces 400 status with error details
    Expected Result: Tests pass
    Evidence: .sisyphus/evidence/task-4-error-handler.txt
  ```

  **Commit**: YES
  - Message: `feat(api): add API Zod schemas, response types, and error handler middleware`
  - Files: `src/api/schemas.ts`, `src/api/types.ts`, `src/api/middleware/error-handler.ts`, `src/api/schemas.test.ts`
  - Pre-commit: `bun test --run`

- [ ] 5. Vitest dual-environment projects config

  **What to do**:
  - Update `vitest.config.ts` to use Vitest `projects` configuration:
    - Project "api": `environment: 'node'`, include `src/**/*.test.ts`
    - Project "ui": `environment: 'jsdom'`, include `web/src/**/*.test.{ts,tsx}`
  - Install jsdom: `bun add -d jsdom @testing-library/react @testing-library/jest-dom`
  - Verify all existing tests still pass under the new config
  - Add a minimal React component test in `web/src/App.test.tsx` to verify jsdom environment works

  **Must NOT do**:
  - Do NOT break existing test configuration
  - Do NOT install msw yet (will be added when React tests need API mocking)

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: Config change + one verification test
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 1 (with Tasks 1, 2, 3, 4)
  - **Blocks**: Tasks 6-13, 15-18
  - **Blocked By**: None

  **References**:

  **Pattern References**:
  - `vitest.config.ts` — Current config to extend

  **External References**:
  - Vitest projects: `defineConfig({ test: { projects: [...] } })` or `defineWorkspace` — check Vitest docs for current stable API

  **Test References**:
  - `src/types/schemas.test.ts` — Verify this still runs under "api" project
  - `src/commands/list/list.service.test.ts` — Verify existing tests unbroken

  **Acceptance Criteria**:
  - [ ] `bun test --run` runs all existing tests successfully
  - [ ] `web/src/App.test.tsx` exists and passes under jsdom environment
  - [ ] API tests run in node environment, UI tests in jsdom

  **QA Scenarios**:

  ```
  Scenario: All existing tests pass under new config
    Tool: Bash (bun test)
    Steps:
      1. Run `bun test --run`
      2. Assert all 14+ existing test files pass
      3. Assert web/src/App.test.tsx also passes
    Expected Result: Zero test failures
    Evidence: .sisyphus/evidence/task-5-vitest-config.txt
  ```

  **Commit**: YES
  - Message: `chore(test): configure vitest dual environments for API (node) and UI (jsdom)`
  - Files: `vitest.config.ts`, `web/src/App.test.tsx`, `package.json`
  - Pre-commit: `bun test --run`

- [ ] 6. GET /api/decks + GET /api/formats/status

  **What to do**:
  - Create `src/api/routes/decks.ts` — Hono router with:
    - `GET /api/decks` — calls `listDecks(storage)` (from list.service.ts), returns `ApiDeckSummary[]` as JSON. Support optional query params: `?format=modern&category=aggro&pedagogical=true`
    - `GET /api/formats/status` — for each format in `SUPPORTED_FORMATS`, check if any deck of that format exists in storage. Returns `{ standard: true, modern: true, pauper: false, legacy: false }`
  - Register routes in `src/server.ts`
  - Create `src/api/routes/decks.test.ts` — tests using `app.request()`:
    - List returns array of DeckSummary with metaShare, colors, hasReduced
    - Filtering by format works
    - Format status returns correct booleans
    - Empty storage returns empty array

  **Must NOT do**:
  - Do NOT return full DeckFile objects from the list endpoint — only DeckSummary
  - Do NOT add pagination (not needed for ~66 decks)

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: Thin route layer calling existing service
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 2 (with Tasks 7-13)
  - **Blocks**: Tasks 14, 15
  - **Blocked By**: Tasks 1, 2, 4

  **References**:

  **Pattern References**:
  - `src/commands/list/list.service.ts:24-60` — `listDecks()` function to call
  - `src/commands/list/list.command.ts` — How the CLI calls the same service (pattern to follow)
  - `src/storage/storage.interface.ts:10-16` — DeckStorage interface methods available

  **API/Type References**:
  - `src/commands/list/list.service.ts:6-15` — DeckSummary type (extended in Task 1 with metaShare/colors)
  - `src/types/formats.ts:1-2` — SUPPORTED_FORMATS array
  - `src/api/types.ts` — ApiDeckSummary, ApiFormatStatus (from Task 4)

  **Test References**:
  - `src/commands/list/list.service.test.ts` — Mock storage pattern to follow for API tests

  **Acceptance Criteria**:
  - [ ] `GET /api/decks` returns 200 with JSON array of DeckSummary objects
  - [ ] Each summary includes: id, name, format, tier, category, cardCount, hasReduced, pedagogical, metaShare, colors
  - [ ] `GET /api/decks?format=modern` filters correctly
  - [ ] `GET /api/formats/status` returns correct booleans per format
  - [ ] `bun test src/api/routes/decks.test.ts --run` passes

  **QA Scenarios**:

  ```
  Scenario: List decks returns all summaries
    Tool: Bash (curl)
    Preconditions: Server running with decks/ populated
    Steps:
      1. curl -s http://localhost:3000/api/decks | jq '. | length'
      2. Assert count matches number of JSON files in decks/
      3. curl -s http://localhost:3000/api/decks | jq '.[0] | keys'
      4. Assert keys include "metaShare", "colors", "hasReduced"
    Expected Result: All decks returned with extended fields
    Evidence: .sisyphus/evidence/task-6-list-decks.txt

  Scenario: Format status reflects actual deck presence
    Tool: Bash (curl)
    Steps:
      1. curl -s http://localhost:3000/api/formats/status
      2. Assert "modern" is true (decks exist)
      3. Assert format with no decks is false
    Expected Result: Correct boolean per format
    Evidence: .sisyphus/evidence/task-6-format-status.txt
  ```

  **Commit**: YES
  - Message: `feat(api): add GET /api/decks list and GET /api/formats/status endpoints`
  - Files: `src/api/routes/decks.ts`, `src/api/routes/decks.test.ts`, `src/server.ts`
  - Pre-commit: `bun test --run`

- [ ] 7. GET /api/decks/:id (detail with mana curve data)

  **What to do**:
  - Add to `src/api/routes/decks.ts`:
    - `GET /api/decks/:id` — calls `storage.load(id)`, returns full `DeckFile` as JSON
    - Add `manaCurve` field to the response: an object `{ 0: n, 1: n, 2: n, 3: n, 4: n, "5+": n }` computed from the deck's cards using the pre-warmed Scryfall `CardLookup` (from server startup)
    - If deck not found, return 404 with error message
  - Create a utility function `computeManaCurve(cards: CardEntry[], cardLookup: CardLookup)` in `src/utils/mana-curve.ts`
  - Add tests for the endpoint and the mana curve utility

  **Must NOT do**:
  - Do NOT call Scryfall API per-request — use the pre-warmed CardLookup from server.ts
  - Do NOT install a charting library

  **Recommended Agent Profile**:
  - **Category**: `unspecified-high`
    - Reason: Involves Scryfall card lookup integration and data transformation
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 2 (with Tasks 6, 8-13)
  - **Blocks**: Tasks 14, 16
  - **Blocked By**: Tasks 2, 4

  **References**:

  **Pattern References**:
  - `src/storage/json-storage.ts:25-30` — `load(id)` method
  - `src/commands/reduce/reduce.service.ts:19-26` — How `cardLookup.get(card.name)?.manaValue` is used
  - `src/scryfall/scryfall.service.ts` — `CardLookup` type and `ensureCardLookup`

  **API/Type References**:
  - `src/types/deck.ts:1-21` — DeckFile returned in response
  - `src/api/types.ts` — ApiDeckDetail (from Task 4)

  **Acceptance Criteria**:
  - [ ] `GET /api/decks/modern-boros-energy` returns 200 with full DeckFile + manaCurve
  - [ ] `GET /api/decks/nonexistent` returns 404
  - [ ] `manaCurve` has keys 0-5+ with integer counts
  - [ ] `bun test --run` passes

  **QA Scenarios**:

  ```
  Scenario: Deck detail returns full data with mana curve
    Tool: Bash (curl)
    Steps:
      1. curl -s http://localhost:3000/api/decks/modern-boros-energy | jq '.name'
      2. Assert returns "Boros Energy"
      3. curl -s http://localhost:3000/api/decks/modern-boros-energy | jq '.manaCurve'
      4. Assert manaCurve object exists with numeric values
    Expected Result: Full deck with mana curve data
    Evidence: .sisyphus/evidence/task-7-deck-detail.txt

  Scenario: Non-existent deck returns 404
    Tool: Bash (curl)
    Steps:
      1. curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/api/decks/does-not-exist
      2. Assert status code is 404
    Expected Result: 404 response
    Evidence: .sisyphus/evidence/task-7-deck-404.txt
  ```

  **Commit**: YES
  - Message: `feat(api): add GET /api/decks/:id detail endpoint with mana curve`
  - Files: `src/api/routes/decks.ts`, `src/utils/mana-curve.ts`, `src/utils/mana-curve.test.ts`
  - Pre-commit: `bun test --run`

- [ ] 8. DELETE /api/decks/:id

  **What to do**:
  - Add to `src/api/routes/decks.ts`:
    - `DELETE /api/decks/:id` — calls `storage.delete(id)`, returns 204 No Content
    - If deck doesn't exist, return 404
  - Add tests: delete existing deck → 204, delete nonexistent → 404, verify deck is gone after delete

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: Single endpoint, trivial logic
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 2 (with Tasks 6, 7, 9-13)
  - **Blocks**: Tasks 14, 15
  - **Blocked By**: Tasks 2, 4

  **References**:

  **Pattern References**:
  - `src/storage/json-storage.ts:65-67` — `delete(id)` method
  - `src/storage/json-storage.ts:56-62` — `exists(id)` method for pre-check

  **Acceptance Criteria**:
  - [ ] `DELETE /api/decks/:id` returns 204 on success
  - [ ] `DELETE /api/decks/nonexistent` returns 404
  - [ ] Deck file is actually removed from disk after delete
  - [ ] `bun test --run` passes

  **QA Scenarios**:

  ```
  Scenario: Delete removes deck and returns 204
    Tool: Bash (bun test)
    Steps:
      1. Run `bun test src/api/routes/decks.test.ts --run`
      2. Assert test creates a temp deck, deletes it, verifies it's gone
    Expected Result: All delete tests pass
    Evidence: .sisyphus/evidence/task-8-delete.txt
  ```

  **Commit**: YES (groups with Task 6)
  - Message: `feat(api): add DELETE /api/decks/:id endpoint`
  - Files: `src/api/routes/decks.ts`, `src/api/routes/decks.test.ts`
  - Pre-commit: `bun test --run`

- [ ] 9. PUT /api/decks/:id/reduced-cards (manual 40-card edit)

  **What to do**:
  - Add to `src/api/routes/decks.ts`:
    - `PUT /api/decks/:id/reduced-cards` — accepts body `{ reducedCards: CardEntry[] }`, validates with `ReducedCardsBodySchema`
    - Loads deck, replaces `deck.reducedCards` with provided array, saves back
    - Validate: total quantity of reducedCards must equal exactly 40
    - Validate: every card in reducedCards must exist in the deck's `cards` array
    - Validate: no card quantity in reducedCards exceeds its quantity in `cards`
    - Returns updated DeckFile
    - 404 if deck not found, 400 if validation fails
  - Add comprehensive tests

  **Must NOT do**:
  - Do NOT allow adding cards that aren't in the 60-card original
  - Do NOT auto-reduce — this is purely manual save

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: Validation-heavy but straightforward CRUD
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 2 (with Tasks 6-8, 10-13)
  - **Blocks**: Tasks 14, 17
  - **Blocked By**: Tasks 2, 4

  **References**:

  **Pattern References**:
  - `src/storage/json-storage.ts:18-23` — `save(deck)` method with Zod validation
  - `src/storage/json-storage.ts:25-30` — `load(id)` method

  **API/Type References**:
  - `src/api/schemas.ts` — `ReducedCardsBodySchema` (from Task 4)
  - `src/types/deck.ts:1-4` — `CardEntry` type
  - `src/types/deck.ts:18` — `reducedCards?: CardEntry[]` field

  **Acceptance Criteria**:
  - [ ] `PUT /api/decks/:id/reduced-cards` with valid 40-card body returns 200 + updated deck
  - [ ] Rejects if total quantity ≠ 40 (400)
  - [ ] Rejects if card not in original deck (400)
  - [ ] Rejects if card quantity exceeds original (400)
  - [ ] 404 if deck not found
  - [ ] `bun test --run` passes

  **QA Scenarios**:

  ```
  Scenario: Valid 40-card edit saves successfully
    Tool: Bash (bun test)
    Steps:
      1. Run PUT with valid reducedCards array summing to 40
      2. Assert 200 response with updated deck
      3. Assert deck.reducedCards matches what was sent
    Expected Result: Save succeeds, data persisted
    Evidence: .sisyphus/evidence/task-9-manual-edit-ok.txt

  Scenario: Invalid edit rejected (card not in original)
    Tool: Bash (bun test)
    Steps:
      1. Run PUT with a card name not in the 60-card list
      2. Assert 400 response with error message
    Expected Result: 400 Bad Request with descriptive error
    Evidence: .sisyphus/evidence/task-9-manual-edit-invalid.txt
  ```

  **Commit**: YES
  - Message: `feat(api): add PUT /api/decks/:id/reduced-cards for manual 40-card editing`
  - Files: `src/api/routes/decks.ts`, `src/api/routes/decks.test.ts`
  - Pre-commit: `bun test --run`

- [ ] 10. POST /api/decks/:id/reduce (auto-reduce)

  **What to do**:
  - Add to `src/api/routes/decks.ts`:
    - `POST /api/decks/:id/reduce` — loads deck, runs `reduceDeck(deckClone, cardLookup)` using the pre-warmed `CardLookup` from server startup, saves result, returns updated DeckFile
    - **CRITICAL**: Deep-clone the deck before passing to `reduceDeck` because it mutates the input object (`deck.reducedCards = ...` on line 191 of reduce.service.ts)
    - If deck already has `reducedCards`, require query param `?overwrite=true` — without it, return 409 Conflict with `{ error: "Deck already has a 40-card version. Use ?overwrite=true to replace." }`
    - 404 if deck not found
  - Add tests: reduce new deck → 200, reduce without overwrite when exists → 409, reduce with overwrite=true → 200

  **Must NOT do**:
  - Do NOT use test fixtures for CardLookup — use the real pre-warmed data from server
  - Do NOT modify reduce.service.ts

  **Recommended Agent Profile**:
  - **Category**: `unspecified-high`
    - Reason: Integration with CardLookup pre-warming and reduce algorithm, edge case handling
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 2 (with Tasks 6-9, 11-13)
  - **Blocks**: Tasks 14, 15
  - **Blocked By**: Tasks 2, 4

  **References**:

  **Pattern References**:
  - `src/commands/reduce/reduce.service.ts:103-192` — `reduceDeck(deck, cardLookup)` function (MUTATES deck)
  - `src/commands/reduce/reduce.command.ts:40-47` — Current (hacky) CardLookup usage — do NOT copy this pattern
  - `src/scryfall/scryfall.service.ts` — `ensureCardLookup` for real card data

  **Acceptance Criteria**:
  - [ ] `POST /api/decks/:id/reduce` returns 200 with deck containing `reducedCards`
  - [ ] `reducedCards` sum to 40 (or close — algorithm may not reach exactly 40 in edge cases)
  - [ ] Without `?overwrite=true`, returns 409 if `reducedCards` already exists
  - [ ] With `?overwrite=true`, replaces existing `reducedCards`
  - [ ] 404 if deck not found
  - [ ] `bun test --run` passes

  **QA Scenarios**:

  ```
  Scenario: Reduce a deck without existing 40-card version
    Tool: Bash (bun test)
    Steps:
      1. Load a deck without reducedCards
      2. POST /api/decks/:id/reduce
      3. Assert 200, response has reducedCards array
      4. Assert sum of reducedCards quantities is ~40
    Expected Result: Deck reduced successfully
    Evidence: .sisyphus/evidence/task-10-reduce-ok.txt

  Scenario: Reduce blocked when 40-card already exists
    Tool: Bash (bun test)
    Steps:
      1. Load a deck WITH existing reducedCards
      2. POST /api/decks/:id/reduce (no overwrite param)
      3. Assert 409 Conflict
    Expected Result: 409 with descriptive error
    Evidence: .sisyphus/evidence/task-10-reduce-conflict.txt
  ```

  **Commit**: YES
  - Message: `feat(api): add POST /api/decks/:id/reduce endpoint with overwrite protection`
  - Files: `src/api/routes/decks.ts`, `src/api/routes/decks.test.ts`
  - Pre-commit: `bun test --run`

- [ ] 11. POST /api/generate

  **What to do**:
  - Create `src/api/routes/generate.ts` — Hono router with:
    - `POST /api/generate` — accepts body `{ format, tier, count }`, validates with `GenerateBodySchema`
    - Calls `selectDecks({ format, tier, count, storage })` from generate.service.ts
    - Returns `{ deckIds: string[] }` — just the IDs of selected decks (frontend uses these to highlight in the list)
  - Register in `src/server.ts`
  - Create `src/api/routes/generate.test.ts`

  **Must NOT do**:
  - Do NOT return full deck objects — just IDs (list already has all display data)
  - Do NOT persist the selection — this is a transient query

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: Thin wrapper around existing selectDecks service
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 2 (with Tasks 6-10, 12-13)
  - **Blocks**: Tasks 14, 19
  - **Blocked By**: Tasks 2, 4

  **References**:

  **Pattern References**:
  - `src/commands/generate/generate.service.ts:31-87` — `selectDecks(options)` function to call
  - `src/commands/generate/generate.command.ts` — How CLI calls the same service

  **API/Type References**:
  - `src/api/schemas.ts` — `GenerateBodySchema` (from Task 4)
  - `src/commands/generate/generate.service.ts:5-10` — `SelectOptions` interface

  **Acceptance Criteria**:
  - [ ] `POST /api/generate` with `{ format: "modern", tier: 1, count: 3 }` returns `{ deckIds: [...] }`
  - [ ] Returned deckIds are valid deck IDs from storage
  - [ ] Invalid format/tier returns 400
  - [ ] `bun test --run` passes

  **QA Scenarios**:

  ```
  Scenario: Generate returns correct number of deck IDs
    Tool: Bash (bun test)
    Steps:
      1. POST /api/generate with { format: "modern", tier: 1, count: 3 }
      2. Assert response has deckIds array with length <= 3
      3. Assert each deckId exists in storage
    Expected Result: Valid deck IDs returned
    Evidence: .sisyphus/evidence/task-11-generate.txt
  ```

  **Commit**: YES
  - Message: `feat(api): add POST /api/generate endpoint for deck selection`
  - Files: `src/api/routes/generate.ts`, `src/api/routes/generate.test.ts`, `src/server.ts`
  - Pre-commit: `bun test --run`

- [ ] 12. POST /api/scrape/:format + status polling (async)

  **What to do**:
  - Create `src/api/routes/scrape.ts` — Hono router with:
    - `POST /api/scrape/:format` — validates format param, starts `scrapeFormat()` as a background job, returns immediately with `202 { jobId: string }`
    - `GET /api/scrape/status/:jobId` — returns `{ status: 'running' | 'complete' | 'failed', result?: ScrapeResult, error?: string }`
    - Job tracking: use an in-memory `Map<string, ScrapeJob>` — no persistence needed (jobs are ephemeral)
    - Generate jobId with `crypto.randomUUID()`
    - The background job calls `scrapeFormat(format, httpFetcher, storage)` and updates the job status on completion/failure
  - Register in `src/server.ts`
  - Create `src/api/routes/scrape.test.ts` — test the lifecycle:
    - POST returns 202 + jobId
    - GET status returns "running" initially
    - Eventually returns "complete" or "failed"

  **Must NOT do**:
  - Do NOT use WebSocket for real-time updates — HTTP polling only
  - Do NOT persist job state to disk
  - Do NOT allow concurrent scrapes of the same format (return 409 if already scraping that format)

  **Recommended Agent Profile**:
  - **Category**: `deep`
    - Reason: Async job management, background execution, status tracking — non-trivial concurrency logic
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 2 (with Tasks 6-11, 13)
  - **Blocks**: Tasks 14, 18
  - **Blocked By**: Tasks 2, 4

  **References**:

  **Pattern References**:
  - `src/commands/scrape/scrape.service.ts:52-101` — `scrapeFormat(format, fetcher, storage)` function
  - `src/commands/scrape/scrape.command.ts` — How CLI calls scrapeFormat
  - `src/scraper/fetcher/http-fetcher.ts` — `HttpFetcher` to instantiate for real HTTP calls

  **API/Type References**:
  - `src/api/schemas.ts` — `ScrapeParamsSchema` (from Task 4)
  - `src/commands/scrape/scrape.service.ts:45-50` — `ScrapeResult` type

  **Acceptance Criteria**:
  - [ ] `POST /api/scrape/modern` returns 202 with `{ jobId: "..." }`
  - [ ] `GET /api/scrape/status/:jobId` returns correct status
  - [ ] Invalid format returns 400
  - [ ] Concurrent scrape of same format returns 409
  - [ ] `bun test --run` passes

  **QA Scenarios**:

  ```
  Scenario: Scrape lifecycle (start → poll → complete)
    Tool: Bash (bun test)
    Steps:
      1. POST /api/scrape/modern → assert 202 + jobId
      2. GET /api/scrape/status/:jobId → assert status is "running" or "complete"
      3. Poll until status is "complete" or "failed"
      4. If complete, assert result has archetypesFound and decksSaved
    Expected Result: Full lifecycle completes
    Evidence: .sisyphus/evidence/task-12-scrape-lifecycle.txt

  Scenario: Concurrent scrape blocked
    Tool: Bash (bun test)
    Steps:
      1. POST /api/scrape/modern → 202
      2. POST /api/scrape/modern again → assert 409
    Expected Result: Second request rejected
    Evidence: .sisyphus/evidence/task-12-scrape-conflict.txt
  ```

  **Commit**: YES
  - Message: `feat(api): add async POST /api/scrape/:format with status polling`
  - Files: `src/api/routes/scrape.ts`, `src/api/routes/scrape.test.ts`, `src/server.ts`
  - Pre-commit: `bun test --run`

- [ ] 13. POST /api/pdf (PDF generation)

  **What to do**:
  - Install: `bun add pdf-lib`
  - Create `src/api/routes/pdf.ts` — Hono router with:
    - `POST /api/pdf` — accepts body `{ deckIds: string[], version: '40' | '60' }`, validates with `PdfBodySchema`
    - Loads each deck from storage
    - Generates a PDF with 1 page per deck using pdf-lib:
      - Page header: deck name (large, bold)
      - Metadata line: `Format: {format} | Meta Share: {metaShare}% | Source: {sourceUrl}`
      - Card list: sorted by name, each line `{quantity}x {name}`
      - If version='40' and deck has `reducedCards`, use `reducedCards`; if no reducedCards, skip deck or use cards with a note
      - If version='60', use `cards`
    - Returns PDF as `application/pdf` response with `Content-Disposition: attachment; filename="decks-report.pdf"`
  - Create `src/api/routes/pdf.test.ts` — test response content-type and byte length > 0

  **Must NOT do**:
  - Do NOT use Puppeteer or Playwright for PDF — use pdf-lib (pure JS)
  - Do NOT embed card images in PDF
  - Do NOT add mana curve chart to PDF

  **Recommended Agent Profile**:
  - **Category**: `unspecified-high`
    - Reason: PDF generation with pdf-lib requires layout knowledge
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 2 (with Tasks 6-12)
  - **Blocks**: Tasks 14, 20
  - **Blocked By**: Tasks 2, 4

  **References**:

  **Pattern References**:
  - `src/storage/json-storage.ts:25-30` — `load(id)` to get deck data
  - `src/types/deck.ts:6-21` — DeckFile structure for data access

  **API/Type References**:
  - `src/api/schemas.ts` — `PdfBodySchema` (from Task 4)

  **External References**:
  - pdf-lib: `PDFDocument.create()`, `page.drawText()`, `doc.addPage()`, `doc.save()`
  - pdf-lib supports embedding standard fonts (Helvetica, Courier, etc.)

  **Acceptance Criteria**:
  - [ ] `POST /api/pdf` with valid body returns `Content-Type: application/pdf`
  - [ ] Response body is a valid PDF (byte length > 100)
  - [ ] One page per deck in the PDF
  - [ ] Each page shows deck name, format, metaShare, sourceUrl, card list
  - [ ] `version: '40'` uses `reducedCards` when available
  - [ ] `version: '60'` uses `cards`
  - [ ] 400 if deckIds is empty or invalid
  - [ ] `bun test --run` passes

  **QA Scenarios**:

  ```
  Scenario: PDF generation with 60-card version
    Tool: Bash (curl)
    Steps:
      1. curl -X POST http://localhost:3000/api/pdf -H "Content-Type: application/json" -d '{"deckIds":["modern-boros-energy"],"version":"60"}' -o /tmp/test-60.pdf
      2. Assert HTTP status 200
      3. Assert file size > 100 bytes
      4. Assert content type is application/pdf
    Expected Result: Valid PDF downloaded
    Evidence: .sisyphus/evidence/task-13-pdf-60.txt

  Scenario: PDF generation with 40-card version
    Tool: Bash (curl)
    Steps:
      1. Use a deck ID that has reducedCards (e.g., pedagogical-mono-red-burn)
      2. curl -X POST ... -d '{"deckIds":["pedagogical-mono-red-burn"],"version":"40"}' -o /tmp/test-40.pdf
      3. Assert valid PDF
    Expected Result: PDF uses reducedCards data
    Evidence: .sisyphus/evidence/task-13-pdf-40.txt

  Scenario: Empty deckIds rejected
    Tool: Bash (curl)
    Steps:
      1. curl -X POST ... -d '{"deckIds":[],"version":"60"}'
      2. Assert 400 response
    Expected Result: 400 Bad Request
    Evidence: .sisyphus/evidence/task-13-pdf-invalid.txt
  ```

  **Commit**: YES
  - Message: `feat(api): add POST /api/pdf endpoint for server-side PDF generation`
  - Files: `src/api/routes/pdf.ts`, `src/api/routes/pdf.test.ts`, `src/server.ts`, `package.json`
  - Pre-commit: `bun test --run`

- [ ] 14. API client module (typed fetch wrappers)

  **What to do**:
  - Create `web/src/api/client.ts` — typed fetch wrappers for all API endpoints:
    - `fetchDecks(filters?)` → `DeckSummary[]`
    - `fetchDeck(id)` → `DeckDetail` (DeckFile + manaCurve)
    - `deleteDeck(id)` → `void`
    - `saveReducedCards(id, reducedCards)` → `DeckFile`
    - `reduceDeck(id, overwrite?)` → `DeckFile`
    - `generateDecks(format, tier, count)` → `{ deckIds: string[] }`
    - `startScrape(format)` → `{ jobId: string }`
    - `getScrapeStatus(jobId)` → `ScrapeStatus`
    - `fetchFormatsStatus()` → `FormatStatus`
    - `downloadPdf(deckIds, version)` → `Blob` (triggers browser download)
  - Create `web/src/api/types.ts` — frontend-side TypeScript types mirroring API responses
  - Each function handles errors: throw typed errors for 400/404/409/500
  - Use `fetch()` — no axios or external HTTP client

  **Must NOT do**:
  - Do NOT install axios or other HTTP client libraries
  - Do NOT add request caching or state management — that's the component's job

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: Typed fetch wrappers, no complex logic
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES (first in Wave 3, blocks others)
  - **Parallel Group**: Wave 3
  - **Blocks**: Tasks 15, 16, 17, 18
  - **Blocked By**: Tasks 6-13

  **References**:

  **API/Type References**:
  - `src/api/types.ts` — Server-side API types to mirror (from Task 4)
  - `src/commands/list/list.service.ts:6-15` — DeckSummary shape
  - `src/types/deck.ts:6-21` — DeckFile shape

  **Acceptance Criteria**:
  - [ ] `web/src/api/client.ts` exports typed functions for all 10 API operations
  - [ ] `web/src/api/types.ts` exports all response types
  - [ ] Error handling: 400→ValidationError, 404→NotFoundError, 409→ConflictError
  - [ ] `bun run typecheck` passes (web/ types compile)

  **QA Scenarios**:

  ```
  Scenario: API client types compile correctly
    Tool: Bash
    Steps:
      1. Run `bun --cwd web tsc --noEmit`
      2. Assert zero type errors
    Expected Result: Clean compilation
    Evidence: .sisyphus/evidence/task-14-api-client-types.txt
  ```

  **Commit**: YES
  - Message: `feat(web): add typed API client module for all endpoints`
  - Files: `web/src/api/client.ts`, `web/src/api/types.ts`
  - Pre-commit: `bun run typecheck`

- [ ] 15. Deck list page (table, all columns, search, sort, actions)

  **What to do**:
  - Implement `web/src/pages/DeckListPage.tsx` — full deck list view:
    - Fetch deck list on mount via `fetchDecks()`
    - Table with columns: Name, Format, Meta Share (%), Category (colored badge), Colors (WUBRG pips), 40-card (✓/—), Actions
    - **Category badges**: aggro = red/orange bg, control = blue bg, combo = purple bg, midrange = green bg, undefined = gray bg
    - **Color pips**: render WUBRG as small colored circles (W=gold, U=blue, B=black, R=red, G=green) using Tailwind classes
    - **Search bar**: filter deck names (client-side, debounced)
    - **Sort controls**: click column header to sort by name/format/metaShare (toggle asc/desc)
    - **Delete button**: per row, with confirmation dialog ("Are you sure you want to delete {name}?")
    - **Reduce button**: per row, if deck doesn't have reducedCards. If it has reducedCards, show "Re-reduce" with warning dialog ("This will overwrite the existing 40-card version")
    - **Pedagogical indicator**: show a small "📚" or badge for pedagogical decks
    - Row click navigates to `/deck/:id` detail page
    - Handle empty state: "No decks found. Scrape a format to get started."
    - Support dark mode: all components have `dark:` Tailwind variants
  - Create key React components:
    - `web/src/components/CategoryBadge.tsx`
    - `web/src/components/ColorPips.tsx`
    - `web/src/components/ConfirmDialog.tsx`
  - Create tests for CategoryBadge and ColorPips

  **Must NOT do**:
  - Do NOT install a table library (no tanstack-table, no ag-grid)
  - Do NOT add pagination — all decks in one scrollable list
  - Do NOT install a modal/dialog library — use native `<dialog>` or simple component

  **Recommended Agent Profile**:
  - **Category**: `visual-engineering`
    - Reason: Heavy UI component work — table, badges, pips, search, interactions
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 3 (with Tasks 16, 18 — after 14)
  - **Blocks**: Tasks 19, 20
  - **Blocked By**: Tasks 3, 14

  **References**:

  **Pattern References**:
  - `web/src/api/client.ts` — `fetchDecks()`, `deleteDeck()`, `reduceDeck()` (from Task 14)
  - `web/src/App.tsx` — Layout and routing (from Task 3)

  **API/Type References**:
  - `web/src/api/types.ts` — DeckSummary type with name, format, metaShare, category, colors, hasReduced, pedagogical

  **External References**:
  - Tailwind colors for category badges: `bg-red-100 text-red-800`, `bg-blue-100 text-blue-800`, etc.
  - WUBRG colors: W=#F9FAF4, U=#0E68AB, B=#150B00, R=#D3202A, G=#00733E (MTG official-ish)

  **Acceptance Criteria**:
  - [ ] Deck list page renders with all columns
  - [ ] Category badges show correct colors per category
  - [ ] Color pips show correct WUBRG colors
  - [ ] Search filters deck names in real-time
  - [ ] Column headers sort the list
  - [ ] Delete button with confirmation removes deck from list
  - [ ] Reduce button triggers reduce and refreshes row
  - [ ] Row click navigates to detail page
  - [ ] Empty state shown when no decks
  - [ ] Dark mode renders correctly
  - [ ] `bun test --run` passes component tests

  **QA Scenarios**:

  ```
  Scenario: Deck list page renders with all decks
    Tool: Playwright (playwright skill)
    Preconditions: Server running with decks/ populated, web dev server running
    Steps:
      1. Navigate to http://localhost:5173/
      2. Assert table is visible with at least one row
      3. Assert column headers present: "Name", "Format", "Meta Share"
      4. Assert at least one category badge visible (e.g., element with class containing "bg-red")
      5. Assert at least one color pip visible
    Expected Result: Full table with all visual elements
    Evidence: .sisyphus/evidence/task-15-deck-list.png

  Scenario: Search filters deck names
    Tool: Playwright (playwright skill)
    Steps:
      1. Navigate to http://localhost:5173/
      2. Count total rows visible
      3. Type "boros" in the search input
      4. Assert fewer rows visible
      5. Assert all visible row names contain "boros" (case-insensitive)
    Expected Result: Filtered list shows only matching decks
    Evidence: .sisyphus/evidence/task-15-search.png

  Scenario: Delete deck with confirmation
    Tool: Playwright (playwright skill)
    Steps:
      1. Navigate to list page
      2. Click delete button on a pedagogical deck
      3. Assert confirmation dialog appears
      4. Click confirm
      5. Assert deck row removed from table
    Expected Result: Deck deleted, row disappears
    Evidence: .sisyphus/evidence/task-15-delete.png
  ```

  **Commit**: YES
  - Message: `feat(web): add deck list page with search, sort, badges, pips, and actions`
  - Files: `web/src/pages/DeckListPage.tsx`, `web/src/components/CategoryBadge.tsx`, `web/src/components/ColorPips.tsx`, `web/src/components/ConfirmDialog.tsx`, `web/src/components/*.test.tsx`
  - Pre-commit: `bun test --run`

- [ ] 16. Deck detail page (overlay, Scryfall images, mana curve, clipboard)

  **What to do**:
  - Implement `web/src/pages/DeckDetailPage.tsx` — full deck detail view:
    - Fetch deck via `fetchDeck(id)` on mount (includes manaCurve data)
    - **Unified card list with 40/60 overlay**:
      - Show all cards from the 60-card `cards` array as the base list
      - If `reducedCards` exists, compute diff and show visual indicators:
        - Card NOT in reducedCards → row greyed out with strikethrough text, muted opacity
        - Card in reducedCards with LOWER quantity → show `{reduced}/{original}` (e.g., "2/4") with the reduced part highlighted
        - Card in reducedCards with SAME quantity → normal display, green checkmark or subtle "included" indicator
      - Toggle switch at top: "Show 40-card overlay" — when OFF, show plain 60-card list
    - **Scryfall card images on hover**: when hovering a card name, show card image in a tooltip/popover
      - Image URL pattern: `https://api.scryfall.com/cards/named?exact=${encodeURIComponent(cardName)}&format=image&version=normal`
      - Use `<img loading="lazy">` with an onerror fallback (hide tooltip on error)
      - Position tooltip near cursor, avoid viewport overflow
    - **Mana curve bar chart**: render using pure CSS divs
      - Use manaCurve data from API response `{ 0: n, 1: n, 2: n, 3: n, 4: n, "5+": n }`
      - Each bar: `<div>` with height proportional to count, label at bottom (CMC), count on top
      - Tailwind styled, dark mode compatible
    - **Copy to clipboard button**: copies deck list as text format:
      ```
      4 Lightning Bolt
      4 Goblin Guide
      2 Mountain
      ```
      Show "Copied!" toast for 2 seconds
    - **Deck metadata header**: name, format, category badge, color pips, metaShare, source URL (clickable link)
    - Back link to deck list
    - Dark mode support

  **Must NOT do**:
  - Do NOT install a tooltip library — build simple CSS tooltip or absolute-positioned div
  - Do NOT install a charting library — pure CSS bars
  - Do NOT install a toast library — simple state-based notification

  **Recommended Agent Profile**:
  - **Category**: `visual-engineering`
    - Reason: Complex visual UI — overlay logic, hover tooltips, CSS chart, responsive layout
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 3 (with Tasks 15, 18 — after 14)
  - **Blocks**: Task 17
  - **Blocked By**: Tasks 3, 14

  **References**:

  **Pattern References**:
  - `web/src/api/client.ts` — `fetchDeck(id)` (from Task 14)
  - `web/src/components/CategoryBadge.tsx` — Reuse from Task 15
  - `web/src/components/ColorPips.tsx` — Reuse from Task 15

  **API/Type References**:
  - `web/src/api/types.ts` — DeckDetail type with cards, reducedCards, manaCurve
  - `src/types/deck.ts:1-4` — CardEntry { name, quantity }

  **External References**:
  - Scryfall image API: `https://api.scryfall.com/cards/named?exact={name}&format=image&version=normal`
  - Clipboard API: `navigator.clipboard.writeText(text)`

  **Acceptance Criteria**:
  - [ ] Deck detail page shows deck header with metadata
  - [ ] Card list shows all 60 cards with quantities
  - [ ] When overlay enabled and reducedCards exists: excluded cards greyed/struck, quantities show "2/4"
  - [ ] Hovering card name shows Scryfall image tooltip
  - [ ] Mana curve bar chart renders with correct proportions
  - [ ] Copy button copies deck list to clipboard
  - [ ] Dark mode renders correctly
  - [ ] Back link returns to deck list

  **QA Scenarios**:

  ```
  Scenario: Detail page shows overlay for deck with reducedCards
    Tool: Playwright (playwright skill)
    Preconditions: Server running, deck "pedagogical-mono-red-burn" has reducedCards
    Steps:
      1. Navigate to http://localhost:5173/deck/pedagogical-mono-red-burn
      2. Assert deck name "Mono-Red Burn" visible
      3. Assert overlay toggle is present and enabled
      4. Find a card row with strikethrough styling (excluded from 40-card)
      5. Find a card row showing "2/4" notation (reduced quantity)
      6. Assert mana curve chart is visible with bars
    Expected Result: Overlay indicators visible, mana curve rendered
    Evidence: .sisyphus/evidence/task-16-detail-overlay.png

  Scenario: Scryfall image appears on hover
    Tool: Playwright (playwright skill)
    Steps:
      1. Navigate to deck detail page
      2. Hover over a card name (e.g., "Lightning Bolt")
      3. Wait 500ms for image load
      4. Assert an img element with scryfall URL is visible
    Expected Result: Card image tooltip appears
    Evidence: .sisyphus/evidence/task-16-scryfall-hover.png

  Scenario: Copy to clipboard works
    Tool: Playwright (playwright skill)
    Steps:
      1. Navigate to deck detail page
      2. Click copy button
      3. Assert "Copied!" notification appears
      4. Read clipboard content (Playwright clipboard API)
      5. Assert clipboard contains "4 Lightning Bolt" (or similar)
    Expected Result: Deck list text copied
    Evidence: .sisyphus/evidence/task-16-clipboard.png
  ```

  **Commit**: YES
  - Message: `feat(web): add deck detail page with 40/60 overlay, Scryfall images, mana curve, and clipboard`
  - Files: `web/src/pages/DeckDetailPage.tsx`, `web/src/components/CardOverlayList.tsx`, `web/src/components/ManaCurveChart.tsx`, `web/src/components/ScryfallTooltip.tsx`
  - Pre-commit: `bun test --run`

- [ ] 17. 40-card editing UI

  **What to do**:
  - Add editing mode to the deck detail page (`web/src/pages/DeckDetailPage.tsx`):
    - "Edit 40-card" button that enters editing mode
    - In editing mode, show the unified card list with editable controls:
      - Each card row has a checkbox (included in 40-card or not)
      - Each included card has a quantity stepper (- / + buttons, min 1, max = original quantity)
      - Running total shown at top: "Current: {n}/40 cards" — highlight red if > 40, green if = 40
      - "Save" button: calls `saveReducedCards(id, reducedCards)` — only enabled when total = 40
      - "Cancel" button: exits editing mode without saving
      - "Reset to auto" button: calls `reduceDeck(id, true)` to re-run algorithm, then reloads
    - If deck has no reducedCards yet, "Edit 40-card" starts with all cards unchecked (or pre-fill from a reduce call)
    - After save, exit editing mode and refresh the overlay display
  - Create `web/src/components/CardEditor.tsx` — reusable card editing row component
  - Add tests for the card editor component

  **Must NOT do**:
  - Do NOT allow adding cards not in the 60-card list
  - Do NOT allow quantities > original
  - Do NOT allow save when total ≠ 40

  **Recommended Agent Profile**:
  - **Category**: `visual-engineering`
    - Reason: Interactive editing UI with validation, state management, stepper controls
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: NO (depends on Task 16 — builds on detail page)
  - **Parallel Group**: Wave 3 (sequential after 16)
  - **Blocks**: —
  - **Blocked By**: Task 16

  **References**:

  **Pattern References**:
  - `web/src/pages/DeckDetailPage.tsx` — Page to extend with editing mode (from Task 16)
  - `web/src/api/client.ts` — `saveReducedCards()`, `reduceDeck()` (from Task 14)

  **API/Type References**:
  - `web/src/api/types.ts` — DeckDetail, CardEntry types
  - API contract: `PUT /api/decks/:id/reduced-cards` expects `{ reducedCards: CardEntry[] }`

  **Acceptance Criteria**:
  - [ ] "Edit 40-card" button visible on detail page
  - [ ] Editing mode shows checkboxes + quantity steppers
  - [ ] Running total updates as cards are toggled/adjusted
  - [ ] Save only enabled when total = 40
  - [ ] Save persists changes and refreshes overlay
  - [ ] Cancel exits without saving
  - [ ] "Reset to auto" re-runs reduce algorithm
  - [ ] Quantities cannot exceed original

  **QA Scenarios**:

  ```
  Scenario: Edit 40-card version and save
    Tool: Playwright (playwright skill)
    Preconditions: Deck "pedagogical-mono-red-burn" loaded
    Steps:
      1. Navigate to /deck/pedagogical-mono-red-burn
      2. Click "Edit 40-card" button
      3. Assert editing mode active (checkboxes visible)
      4. Toggle a card off (uncheck)
      5. Assert running total decreases
      6. Adjust quantities to reach exactly 40
      7. Click "Save"
      8. Assert editing mode exits
      9. Assert overlay shows updated reducedCards
    Expected Result: Edit saved, overlay updated
    Evidence: .sisyphus/evidence/task-17-edit-save.png

  Scenario: Save blocked when total ≠ 40
    Tool: Playwright (playwright skill)
    Steps:
      1. Enter editing mode
      2. Uncheck multiple cards so total < 40
      3. Assert save button is disabled
      4. Assert total counter shows red warning
    Expected Result: Save prevented, visual feedback shown
    Evidence: .sisyphus/evidence/task-17-edit-blocked.png
  ```

  **Commit**: YES
  - Message: `feat(web): add 40-card editing UI with quantity steppers and validation`
  - Files: `web/src/pages/DeckDetailPage.tsx`, `web/src/components/CardEditor.tsx`, `web/src/components/CardEditor.test.tsx`
  - Pre-commit: `bun test --run`

- [ ] 18. Scrape controls page

  **What to do**:
  - Implement `web/src/pages/ScrapePage.tsx` — scrape management page:
    - Fetch format status on mount via `fetchFormatsStatus()`
    - Show one button per format (standard, modern, pauper, legacy)
    - **Grey-out logic**: if format has decks (status = true), button has muted/grey styling. Text shows "Modern (already scraped)" vs "Modern"
    - Greyed buttons are still clickable → show confirmation dialog: "Modern format already has decks. Re-scraping will update existing decks and add new ones. Continue?"
    - On click (or confirm): call `startScrape(format)`, get jobId
    - **Progress polling**: show spinner/progress indicator per format being scraped
      - Poll `getScrapeStatus(jobId)` every 2 seconds
      - Show "Scraping modern... (12 archetypes found, 8 decks saved)" if status is running with partial info
      - On complete: show success message with result summary, refresh format status
      - On failed: show error message
    - Allow navigating away — polling continues (store job state in component or context)
  - Support dark mode

  **Must NOT do**:
  - Do NOT use WebSocket
  - Do NOT allow scraping a format that's already being scraped (API returns 409)

  **Recommended Agent Profile**:
  - **Category**: `visual-engineering`
    - Reason: Async polling UI, progress indicators, state management for concurrent jobs
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 3 (with Tasks 15, 16 — after 14)
  - **Blocks**: —
  - **Blocked By**: Tasks 3, 14

  **References**:

  **Pattern References**:
  - `web/src/api/client.ts` — `startScrape()`, `getScrapeStatus()`, `fetchFormatsStatus()` (from Task 14)

  **API/Type References**:
  - `web/src/api/types.ts` — ScrapeJob, FormatStatus types
  - API contract: POST /api/scrape/:format → 202, GET /api/scrape/status/:jobId

  **Acceptance Criteria**:
  - [ ] Scrape page shows 4 format buttons
  - [ ] Formats with existing decks are visually greyed
  - [ ] Clicking greyed format shows confirmation dialog
  - [ ] Scraping shows progress indicator
  - [ ] Completed scrape shows success summary
  - [ ] Failed scrape shows error message
  - [ ] Dark mode support

  **QA Scenarios**:

  ```
  Scenario: Scrape page shows format buttons with correct status
    Tool: Playwright (playwright skill)
    Steps:
      1. Navigate to /scrape
      2. Assert 4 format buttons visible
      3. Assert "Modern" button has greyed/muted styling (decks exist)
    Expected Result: Correct visual status per format
    Evidence: .sisyphus/evidence/task-18-scrape-page.png

  Scenario: Scrape triggers and shows progress
    Tool: Playwright (playwright skill)
    Steps:
      1. Click a non-greyed format button (or confirm on greyed one)
      2. Assert spinner/progress indicator appears
      3. Wait for completion (may take 30-60s in real test, or mock in unit test)
      4. Assert success message shown
    Expected Result: Full scrape lifecycle in UI
    Evidence: .sisyphus/evidence/task-18-scrape-progress.png
  ```

  **Commit**: YES
  - Message: `feat(web): add scrape controls page with async progress polling`
  - Files: `web/src/pages/ScrapePage.tsx`, `web/src/components/ScrapeFormatButton.tsx`
  - Pre-commit: `bun test --run`

- [ ] 19. Generate N tier T controls + highlight in list

  **What to do**:
  - Add generate controls to the deck list page (`web/src/pages/DeckListPage.tsx`):
    - A toolbar/bar above the table with:
      - Format dropdown (standard/modern/pauper/legacy)
      - Tier dropdown (1/2/3)
      - Count number input (1-20, default 5)
      - "Generate" button
    - On click: call `generateDecks(format, tier, count)`, receive `{ deckIds: string[] }`
    - Highlight the returned deck IDs in the table:
      - Matching rows get a prominent left border (e.g., `border-l-4 border-blue-500`) and a subtle background highlight
      - Show a summary bar: "Showing 5 selected decks from Modern Tier 1"
    - "Clear selection" button to remove highlighting
    - Highlighting is transient — lost on page reload or new generate call
  - Support dark mode

  **Must NOT do**:
  - Do NOT persist the generate selection
  - Do NOT filter out non-selected decks — highlight them IN the full list

  **Recommended Agent Profile**:
  - **Category**: `visual-engineering`
    - Reason: Interactive controls + visual highlighting in existing list
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 4 (with Tasks 20, 21)
  - **Blocks**: —
  - **Blocked By**: Task 15

  **References**:

  **Pattern References**:
  - `web/src/pages/DeckListPage.tsx` — List page to extend (from Task 15)
  - `web/src/api/client.ts` — `generateDecks()` (from Task 14)

  **API/Type References**:
  - API contract: POST /api/generate → `{ deckIds: string[] }`

  **Acceptance Criteria**:
  - [ ] Generate toolbar visible on deck list page
  - [ ] Selecting format/tier/count and clicking Generate highlights matching decks
  - [ ] Highlighted rows have visible border + background color
  - [ ] Summary bar shows selection info
  - [ ] "Clear" removes highlighting
  - [ ] Dark mode support

  **QA Scenarios**:

  ```
  Scenario: Generate highlights decks in list
    Tool: Playwright (playwright skill)
    Steps:
      1. Navigate to deck list page
      2. Select "Modern" format, Tier 1, count 3
      3. Click "Generate"
      4. Assert some rows have highlight border/background
      5. Assert summary bar shows "3 selected decks from Modern Tier 1"
      6. Click "Clear"
      7. Assert no rows highlighted
    Expected Result: Transient highlighting works
    Evidence: .sisyphus/evidence/task-19-generate-highlight.png
  ```

  **Commit**: YES
  - Message: `feat(web): add generate N tier T controls with deck highlighting`
  - Files: `web/src/pages/DeckListPage.tsx`, `web/src/components/GenerateToolbar.tsx`
  - Pre-commit: `bun test --run`

- [ ] 20. PDF export UI (multi-select, version choice, download)

  **What to do**:
  - Add PDF export functionality to the deck list page:
    - **Selection mode**: toggle button "Select for PDF" that enables checkboxes on each row
    - When in selection mode: each row has a checkbox, selected count shown at bottom
    - **Export bar** (fixed at bottom when selections exist):
      - Shows: "{N} decks selected"
      - Version toggle: "40 cards" / "60 cards" radio buttons
      - "Export PDF" button
      - "Cancel" to clear selection
    - On "Export PDF": call `downloadPdf(selectedIds, version)`, trigger browser download of the PDF blob
    - If version='40' selected, warn if any selected deck doesn't have reducedCards: "Some selected decks don't have a 40-card version. They will be skipped."
    - The generate highlight (Task 19) can be used as a quick-select: "Select highlighted" button adds all generate-highlighted decks to PDF selection
  - Support dark mode

  **Must NOT do**:
  - Do NOT open PDF in a new tab — download directly
  - Do NOT show PDF preview

  **Recommended Agent Profile**:
  - **Category**: `visual-engineering`
    - Reason: Multi-select UI, fixed bottom bar, download trigger
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 4 (with Tasks 19, 21)
  - **Blocks**: —
  - **Blocked By**: Task 15

  **References**:

  **Pattern References**:
  - `web/src/pages/DeckListPage.tsx` — List page to extend (from Task 15)
  - `web/src/api/client.ts` — `downloadPdf()` (from Task 14)

  **API/Type References**:
  - API contract: POST /api/pdf → application/pdf blob

  **External References**:
  - Blob download: `URL.createObjectURL(blob)` + `<a download>` click

  **Acceptance Criteria**:
  - [ ] "Select for PDF" toggle enables row checkboxes
  - [ ] Export bar appears at bottom when selections exist
  - [ ] Version choice (40/60) available
  - [ ] "Export PDF" downloads a PDF file
  - [ ] Warning shown when 40-card version missing for selected deck
  - [ ] "Cancel" clears selection
  - [ ] Dark mode support

  **QA Scenarios**:

  ```
  Scenario: Select decks and export PDF
    Tool: Playwright (playwright skill)
    Steps:
      1. Navigate to deck list
      2. Click "Select for PDF"
      3. Check 2 deck rows
      4. Assert export bar shows "2 decks selected"
      5. Select "60 cards" version
      6. Click "Export PDF"
      7. Assert download triggered (check download directory or intercept)
    Expected Result: PDF file downloaded
    Evidence: .sisyphus/evidence/task-20-pdf-export.png

  Scenario: Warning when 40-card missing
    Tool: Playwright (playwright skill)
    Steps:
      1. Select a deck without reducedCards
      2. Choose "40 cards" version
      3. Click "Export PDF"
      4. Assert warning message about missing 40-card version
    Expected Result: Warning displayed before export
    Evidence: .sisyphus/evidence/task-20-pdf-warning.png
  ```

  **Commit**: YES
  - Message: `feat(web): add PDF export UI with multi-select and version choice`
  - Files: `web/src/pages/DeckListPage.tsx`, `web/src/components/PdfExportBar.tsx`
  - Pre-commit: `bun test --run`

- [ ] 21. Dark mode polish

  **What to do**:
  - Audit ALL pages and components for dark mode consistency:
    - `DeckListPage` — table backgrounds, borders, text colors, hover states
    - `DeckDetailPage` — overlay colors (greyed cards must be distinguishable in dark mode), mana curve bars, tooltip background
    - `ScrapePage` — button states, progress indicators
    - `GenerateToolbar` — highlight colors in dark mode
    - `PdfExportBar` — fixed bar styling in dark mode
    - `ConfirmDialog` — dialog backdrop and content in dark mode
    - `CategoryBadge` — badge colors must be readable in dark mode
    - `ColorPips` — pip contrast in dark mode
    - `CardEditor` — checkbox/stepper visibility in dark mode
  - Ensure dark mode toggle in layout persists via localStorage (verify from Task 3)
  - Test: light→dark→light transitions preserve all visual hierarchy
  - Fix any contrast issues (WCAG AA minimum — 4.5:1 for text)

  **Must NOT do**:
  - Do NOT change the toggle mechanism (already in Task 3)
  - Do NOT add system-preference detection (keep manual toggle only)

  **Recommended Agent Profile**:
  - **Category**: `visual-engineering`
    - Reason: Visual audit + CSS fixes across all components
  - **Skills**: [`playwright`]
    - `playwright`: Screenshot comparison between light/dark for visual verification

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 4 (with Tasks 19, 20)
  - **Blocks**: —
  - **Blocked By**: Tasks 3, 15, 16

  **References**:

  **Pattern References**:
  - All component files from Tasks 15, 16, 17, 18, 19, 20

  **External References**:
  - Tailwind dark mode: `dark:bg-gray-800`, `dark:text-gray-100`, etc.
  - WCAG contrast: minimum 4.5:1 for normal text, 3:1 for large text

  **Acceptance Criteria**:
  - [ ] Every page/component has explicit `dark:` Tailwind variants
  - [ ] No white-on-white or black-on-black text in either mode
  - [ ] Category badges readable in both modes
  - [ ] Mana curve bars visible in both modes
  - [ ] Overlay indicators (grey/strikethrough) distinguishable in dark mode
  - [ ] Toggle persists across page navigation and reload

  **QA Scenarios**:

  ```
  Scenario: Dark mode visual audit
    Tool: Playwright (playwright skill)
    Steps:
      1. Navigate to deck list page in light mode → screenshot
      2. Toggle dark mode → screenshot
      3. Navigate to deck detail page → screenshot (dark)
      4. Navigate to scrape page → screenshot (dark)
      5. Compare: all text readable, no broken layouts
    Expected Result: All pages render correctly in both modes
    Evidence: .sisyphus/evidence/task-21-dark-mode-list.png, task-21-dark-mode-detail.png, task-21-dark-mode-scrape.png

  Scenario: Dark mode persists across navigation
    Tool: Playwright (playwright skill)
    Steps:
      1. Enable dark mode on list page
      2. Navigate to detail page
      3. Assert dark mode still active
      4. Reload page
      5. Assert dark mode still active
    Expected Result: Persistence works
    Evidence: .sisyphus/evidence/task-21-dark-persistence.png
  ```

  **Commit**: YES
  - Message: `feat(web): polish dark mode across all pages and components`
  - Files: `web/src/pages/*.tsx`, `web/src/components/*.tsx`
  - Pre-commit: `bun test --run`

---

## Final Verification Wave (MANDATORY — after ALL implementation tasks)

> 4 review agents run in PARALLEL. ALL must APPROVE. Rejection → fix → re-run.

- [ ] F1. **Plan Compliance Audit** — `oracle`
  Read the plan end-to-end. For each "Must Have": verify implementation exists (read file, curl endpoint, run command). For each "Must NOT Have": search codebase for forbidden patterns — reject with file:line if found. Check evidence files exist in .sisyphus/evidence/. Compare deliverables against plan.
  Output: `Must Have [N/N] | Must NOT Have [N/N] | Tasks [N/N] | VERDICT: APPROVE/REJECT`

- [ ] F2. **Code Quality Review** — `unspecified-high`
  Run `bun run typecheck` + `bun test --run`. Review all changed files for: `as any`/`@ts-ignore`, empty catches, console.log in prod, commented-out code, unused imports. Check AI slop: excessive comments, over-abstraction, generic names (data/result/item/temp). Verify Zod validation at API boundaries. Check import paths are correct (.js extensions for ESM).
  Output: `Typecheck [PASS/FAIL] | Tests [N pass/N fail] | Files [N clean/N issues] | VERDICT`

- [ ] F3. **Real Manual QA** — `unspecified-high` (+ `playwright` skill)
  Start from clean state. Start the server (`bun run src/server.ts`). Open the web app in Playwright browser. Test EVERY user flow: list decks, view detail, overlay toggle, edit 40-card, scrape a format, reduce a deck, generate N tier T, export PDF. Test edge cases: empty state (no decks), dark mode toggle, search with no results. Save screenshots to `.sisyphus/evidence/final-qa/`.
  Output: `Scenarios [N/N pass] | Integration [N/N] | Edge Cases [N tested] | VERDICT`

- [ ] F4. **Scope Fidelity Check** — `deep`
  For each task: read "What to do", read actual diff (git log/diff). Verify 1:1 — everything in spec was built (no missing), nothing beyond spec was built (no creep). Check "Must NOT do" compliance. Detect cross-task contamination. Flag unaccounted changes.
  Output: `Tasks [N/N compliant] | Contamination [CLEAN/N issues] | Unaccounted [CLEAN/N files] | VERDICT`

---

## Commit Strategy

| Commit | Message | Files | Pre-commit |
|--------|---------|-------|------------|
| 1 | `refactor(types): extract color utils and extend DeckSummary` | src/utils/colors.ts, src/commands/scrape/scrape.service.ts, src/commands/list/list.service.ts | `bun test --run` |
| 2 | `feat(api): add Hono server entry with health check` | src/server.ts, package.json | `bun run typecheck` |
| 3 | `feat(web): scaffold React SPA with Vite + Tailwind` | web/*, package.json | `bun run typecheck` |
| 4 | `feat(api): add API schemas and error handler` | src/api/*, src/types/* | `bun test --run` |
| 5 | `chore(test): configure vitest dual environments` | vitest.config.ts | `bun test --run` |
| 6-13 | `feat(api): add {endpoint} endpoint` | src/api/routes/* | `bun test --run` |
| 14 | `feat(web): add typed API client module` | web/src/api/* | `bun run typecheck` |
| 15-18 | `feat(web): add {page} page` | web/src/pages/*, web/src/components/* | `bun test --run` |
| 19-21 | `feat(web): add {feature}` | web/src/* | `bun test --run` |

---

## Success Criteria

### Verification Commands
```bash
bun run typecheck           # Expected: no errors
bun test --run              # Expected: all tests pass
bun run src/server.ts &     # Expected: server starts on configured port
curl localhost:3000/api/decks  # Expected: JSON array of deck summaries
curl localhost:3000           # Expected: React SPA HTML
```

### Final Checklist
- [ ] All "Must Have" features implemented and tested
- [ ] All "Must NOT Have" guardrails respected
- [ ] All API endpoints return correct responses
- [ ] All React pages render correctly with dark mode
- [ ] PDF generation works end-to-end
- [ ] CLI still works: `bun run src/index.ts list`
- [ ] `bun test --run` passes all tests
- [ ] `bun run typecheck` passes with zero errors
