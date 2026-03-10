# MTG Deck Generator & Storage — Montresor

## TL;DR

> **Quick Summary**: CLI tool to scrape Magic: The Gathering metagame decks from MTGGoldfish + MTGTop8, select N decks by tier with archetype diversity, reduce them to 40 cards for teaching, and curate classic pedagogical decks — all stored as JSON.
> 
> **Deliverables**:
> - TypeScript CLI (`mtg`) with 5 subcommands: `scrape`, `generate`, `reduce`, `pedagogical`, `list`
> - MTGGoldfish scraper (metagame data + decklists via `<input id="deck_input_deck">`)
> - MTGTop8 scraper (archetype category classification: AGGRO/CONTROL/COMBO)
> - Scryfall bulk data handler (streaming, cached, pre-processed to ~5MB card-lookup index)
> - Intelligent 40-card reduction algorithm (CMC-aware, core-card-protecting)
> - 5-7 curated pedagogical decks (classic archetypes, format-independent)
> - JSON storage system (`decks/` folder, one file per deck)
> - Full TDD suite with Vitest + HTML fixture files
> 
> **Estimated Effort**: Large
> **Parallel Execution**: YES — 6 waves
> **Critical Path**: Task 1 → Task 2 → Task 7 → Task 10 → Task 12 → Task 13 → F1-F4

---

## Context

### Original Request
Build a repo to generate and store MTG decks. Generate N decks for a given format, with an option to reduce to 40 cards (for teaching beginners). Scrape websites listing decks by format. Map decks of "similar power" in the metagame. Map classic "pedagogical" decks with 40-card reduction option.

### Interview Summary
**Key Discussions**:
- **Stack**: TypeScript / Node.js — user preference. Good for scraping with Cheerio + potential web app later.
- **Interface**: CLI only — no web app in v1.
- **40-card reduction purpose**: Teaching/initiation — shorter games for beginners learning mechanics.
- **Formats**: Standard, Modern, Pauper, Legacy (all 60-card formats).
- **"Generate N decks"**: Select N decklists from the current metagame (not AI-generated).
- **"Similar power"**: Same metagame tier (Tier 1 >5%, Tier 2 2-5%, Tier 3 <2% meta share).
- **Archetype diversity**: Forced — maximize variety (aggro/control/combo) when selecting.
- **Sources**: MTGGoldfish (primary) + MTGTop8 (secondary for categories).
- **Pedagogical decks**: Hardcoded curated list (5-7 classic archetypes).
- **Storage**: JSON files in repo.
- **Tests**: TDD with Vitest.

**Research Findings**:
- **MTGGoldfish `/deck/download/{id}` is BLOCKED by robots.txt** — must use `<input id="deck_input_deck">` hidden field on archetype pages.
- **MTGTop8 has only 3 categories**: AGGRO, CONTROL, COMBO — no MIDRANGE. Diversity = 3-way balance.
- **Scryfall bulk `oracle-cards.json`** = ~170MB — MUST stream-parse with `stream-json`, never `JSON.parse()`.
- **Scryfall data should be pre-processed** to a small card-lookup index (~5MB) with only name, cmc, type_line, color_identity, oracle_text.
- **MTGTop8 uses latin-1 encoding** — requires `iconv-lite` decoding.
- **No existing OSS project does 60→40 reduction** — this is a genuine gap in the ecosystem.
- **citty** (UnJS) recommended over Commander.js — 15KB vs 208KB, commands as pure data objects, testable via `runCommand()`.

### Metis Review
**Identified Gaps** (all addressed):
- **robots.txt violation**: Plan originally referenced `/deck/download/{id}` — switched to `<input id="deck_input_deck">` extraction.
- **MIDRANGE category missing**: MTGTop8 doesn't have it. Diversity now means aggro/control/combo (3 categories). Midrange heuristics can be added in v2.
- **170MB Scryfall UX**: Pre-process to ~5MB card-lookup index; cache with 24h TTL; progress bar with `consola`.
- **JSON schema undefined**: Locked down DeckFile + CardEntry interfaces (see Types task).
- **Non-60-card decks**: Reducer accepts any size ≥40, warns if not 60, always outputs exactly 40.
- **Cross-source name mismatch**: MTGGoldfish = single source for metagame % AND decklists; MTGTop8 = ONLY for category classification (match by color pair + format).
- **Pedagogical decks format-independence**: Tagged as `format: "casual"`, `source: "curated"`. Format-independent for v1.
- **Representative vs tournament decklist**: Use representative deck (the archetype page's canonical list) for v1 — simpler, one fetch per archetype.
- **Format-specific tier thresholds**: Meta share thresholds validated against live data. May need per-format adjustment (Legacy has 30+ archetypes).
- **Split/DFC cards**: Use `card_faces[0].mana_value` for CMC scoring; match by exact name including " // ".

---

## Work Objectives

### Core Objective
Build a TypeScript CLI tool that scrapes MTG metagame data, selects balanced sets of decks by competitive tier, provides intelligent 40-card deck reduction for teaching, and curates classic pedagogical decks — all stored as JSON files.

### Concrete Deliverables
- `mtg scrape --format <format>` — Scrapes metagame data from MTGGoldfish + MTGTop8
- `mtg generate --format <format> --tier <1|2|3> --count <N>` — Selects N diverse decks from a tier
- `mtg reduce --deck <path>` — Reduces a deck to 40 cards using Scryfall card data
- `mtg pedagogical --list` — Lists/generates curated pedagogical decks
- `mtg list` — Browses stored decks with filters
- `decks/*.json` — Stored deck files with consistent schema
- `data/card-lookup.json` — Pre-processed Scryfall card data (~5MB)
- Full test suite passing with `bun test`

### Definition of Done
- [ ] All 5 CLI commands functional and tested
- [ ] `bun test` passes with 0 failures
- [ ] `bun run src/index.ts scrape --format standard` produces valid JSON files in `decks/`
- [ ] `bun run src/index.ts generate --format standard --tier 1 --count 3` selects 3 diverse Tier 1 decks
- [ ] `bun run src/index.ts reduce --deck decks/<deck>.json` produces a valid 40-card deck
- [ ] 5-7 pedagogical decks available via `mtg pedagogical`
- [ ] All JSON outputs conform to DeckFile schema

### Must Have
- MTGGoldfish scraping via `<input id="deck_input_deck">` (NOT `/deck/download/`)
- MTGTop8 category classification (AGGRO/CONTROL/COMBO)
- Scryfall bulk data streaming with `stream-json` (cached, pre-processed)
- Tier classification by meta share thresholds
- Forced archetype diversity in deck selection
- Intelligent 40-card reduction preserving strategy (CMC-aware, core-card-protecting)
- 1-2s delay between HTTP requests to same host
- Realistic browser User-Agent header
- All tests use fixture files (no real HTTP in tests)
- Zod validation of scraped data (fail loudly when selectors break)
- `consola` for CLI output and progress feedback

### Must NOT Have (Guardrails)
- ❌ `/deck/download/{id}` endpoint usage (robots.txt blocked)
- ❌ `JSON.parse()` on full 170MB Scryfall file (must stream)
- ❌ Real HTTP requests in unit tests (all mocked via fixtures)
- ❌ Commander/EDH/Brawl format support
- ❌ AI/ML-generated deck content
- ❌ Sideboard handling (strip from parsed data, mainboard only)
- ❌ Card price/budget tracking
- ❌ Spicerack/win-rate integration
- ❌ Scheduled/automatic scraping (cron, daemon)
- ❌ Web server, API endpoints, or frontend
- ❌ Card images or art data storage
- ❌ Pioneer, Historic, Vintage, or other unsupported formats
- ❌ Over-abstraction or excessive JSDoc comments (AI slop)
- ❌ Multiple variants of the same archetype stored simultaneously
- ❌ Deck comparison/diff functionality

---

## Verification Strategy

> **ZERO HUMAN INTERVENTION** — ALL verification is agent-executed. No exceptions.

### Test Decision
- **Infrastructure exists**: NO (greenfield)
- **Automated tests**: TDD (RED → GREEN → REFACTOR)
- **Framework**: Vitest with `environment: 'node'`, `globals: true`, `coverage.provider: 'v8'`
- **Runner**: `bun test` (Bun is available at v1.2.17)

### QA Policy
Every task MUST include agent-executed QA scenarios.
Evidence saved to `.sisyphus/evidence/task-{N}-{scenario-slug}.{ext}`.

- **CLI commands**: Use Bash — run command, assert exit code, verify JSON output files
- **Scrapers**: Use Bash — parse fixture HTML, assert structured output matches expected
- **Reduction**: Use Bash — reduce fixture deck, assert 40-card output with correct land count
- **Storage**: Use Bash — write/read JSON files, assert schema compliance

---

## Execution Strategy

### Parallel Execution Waves

```
Wave 1 (Start Immediately — scaffolding):
└── Task 1: Project scaffolding + config [quick]

Wave 2 (After Wave 1 — types + core layers, MAX PARALLEL):
├── Task 2: Core types + Zod schemas [quick]
├── Task 3: CLI skeleton with citty [quick]
├── Task 4: HTTP fetcher layer [quick]
├── Task 5: JSON file storage layer [quick]
└── Task 6: Test fixture files [quick]

Wave 3 (After Wave 2 — parsers, MAX PARALLEL):
├── Task 7: MTGGoldfish metagame parser [unspecified-high]
├── Task 8: MTGGoldfish decklist parser [unspecified-high]
└── Task 9: MTGTop8 category parser [unspecified-high]

Wave 4 (After Wave 3 — commands + data):
├── Task 10: Scrape command [deep]
├── Task 11: Scryfall bulk data handler [deep]
└── Task 12: Tier classification + generate command [deep]

Wave 5 (After Wave 4 — reduction + pedagogical):
├── Task 13: 40-card reduction algorithm + reduce command [deep]
├── Task 14: Pedagogical curated decks + command [unspecified-high]
├── Task 15: List command [quick]
└── Task 16: Error handling + retry logic [unspecified-high]

Wave FINAL (After ALL tasks — independent review, 4 parallel):
├── Task F1: Plan compliance audit [oracle]
├── Task F2: Code quality review [unspecified-high]
├── Task F3: Real manual QA [unspecified-high]
└── Task F4: Scope fidelity check [deep]

Critical Path: Task 1 → Task 2 → Task 7 → Task 10 → Task 12 → Task 13 → F1-F4
Parallel Speedup: ~60% faster than sequential
Max Concurrent: 5 (Waves 2 & 3)
```

### Dependency Matrix

| Task | Depends On | Blocks | Wave |
|------|-----------|--------|------|
| 1 | — | 2,3,4,5,6 | 1 |
| 2 | 1 | 4,5,7,8,9,10,11,12,13,14,15 | 2 |
| 3 | 1 | 10,12,13,14,15,16 | 2 |
| 4 | 1,2 | 7,8,9,10 | 2 |
| 5 | 1,2 | 10,12,14,15 | 2 |
| 6 | 1 | 7,8,9 | 2 |
| 7 | 2,4,6 | 10,12 | 3 |
| 8 | 2,4,6 | 10,12 | 3 |
| 9 | 2,4,6 | 10,12 | 3 |
| 10 | 3,5,7,8,9 | 12 | 4 |
| 11 | 1,2 | 13 | 4 |
| 12 | 3,5,7,8,9,10 | 13 | 4 |
| 13 | 3,5,11,12 | — | 5 |
| 14 | 2,3,5 | — | 5 |
| 15 | 3,5 | — | 5 |
| 16 | 4 | — | 5 |
| F1-F4 | ALL | — | FINAL |

### Agent Dispatch Summary

| Wave | Tasks | Categories |
|------|-------|-----------|
| 1 | 1 | T1 → `quick` |
| 2 | 5 | T2-T6 → `quick` |
| 3 | 3 | T7-T9 → `unspecified-high` |
| 4 | 3 | T10-T12 → `deep` |
| 5 | 4 | T13 → `deep`, T14 → `unspecified-high`, T15 → `quick`, T16 → `unspecified-high` |
| FINAL | 4 | F1 → `oracle`, F2-F3 → `unspecified-high`, F4 → `deep` |

---

## TODOs

- [x] 1. Project Scaffolding + Configuration

  **What to do**:
  - Initialize git repo (`git init`)
  - Create `package.json` with project name `magic-montresor-decklist`, `type: "module"`, `bin` entry pointing to `src/index.ts`
  - Install dependencies: `citty`, `consola`, `cheerio`, `axios`, `zod`, `stream-json`, `iconv-lite`
  - Install dev dependencies: `vitest`, `typescript`, `@types/node`
  - Create `tsconfig.json` targeting ES2022, module NodeNext, strict mode, outDir `dist/`
  - Create `vitest.config.ts` with `environment: 'node'`, `globals: true`
  - Create `.gitignore` (node_modules, dist, data/oracle-cards.json, .sisyphus/evidence/)
  - Create directory structure: `src/commands/`, `src/scraper/`, `src/storage/`, `src/scryfall/`, `src/types/`, `src/test/fixtures/`, `decks/`, `data/`
  - Add npm scripts: `"test": "vitest"`, `"dev": "bun run src/index.ts"`, `"build": "tsc"`, `"typecheck": "tsc --noEmit"`
  - Create minimal `src/index.ts` that prints "montresor" (smoke test)

  **Must NOT do**:
  - Don't add any business logic yet
  - Don't install Playwright, Puppeteer, or any browser automation
  - Don't add ESLint/Prettier config (not requested)

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: Standard project scaffolding, no complex logic
  - **Skills**: []
    - No specialized skills needed for config files

  **Parallelization**:
  - **Can Run In Parallel**: NO (foundation for everything)
  - **Parallel Group**: Wave 1 (solo)
  - **Blocks**: Tasks 2, 3, 4, 5, 6
  - **Blocked By**: None

  **References**:

  **External References**:
  - citty docs: `https://github.com/unjs/citty` — CLI framework setup, defineCommand pattern
  - consola docs: `https://github.com/unjs/consola` — Logger setup
  - Vitest config: `https://vitest.dev/config/` — vitest.config.ts options

  **WHY Each Reference Matters**:
  - citty + consola are UnJS ecosystem tools that pair well together. citty's defineCommand pattern is the foundation all CLI commands will use.
  - Vitest config must be set up correctly now since ALL subsequent tasks write tests first (TDD).

  **Acceptance Criteria**:

  - [ ] `bun install` completes without errors
  - [ ] `bunx tsc --noEmit` passes with 0 errors
  - [ ] `bun test` runs (0 tests, but no crash)
  - [ ] `bun run src/index.ts` prints "montresor" and exits 0
  - [ ] Directory structure exists: `src/commands/`, `src/scraper/`, `src/storage/`, `src/scryfall/`, `src/types/`, `src/test/fixtures/`, `decks/`, `data/`

  **QA Scenarios**:

  ```
  Scenario: Project builds and runs successfully
    Tool: Bash
    Preconditions: Fresh clone of repo
    Steps:
      1. Run `bun install` — expect exit code 0
      2. Run `bunx tsc --noEmit` — expect exit code 0, no output
      3. Run `bun run src/index.ts` — expect stdout contains "montresor"
      4. Run `bun test` — expect exit code 0
      5. Run `ls src/commands src/scraper src/storage src/scryfall src/types src/test/fixtures decks data` — expect all directories exist
    Expected Result: All commands succeed with exit code 0
    Failure Indicators: Any command returns non-zero exit code, missing directories
    Evidence: .sisyphus/evidence/task-1-scaffolding-smoke.txt

  Scenario: Dependencies are correctly installed
    Tool: Bash
    Preconditions: After bun install
    Steps:
      1. Run `bun run -e "require('citty')"` — expect no error
      2. Run `bun run -e "require('cheerio')"` — expect no error
      3. Run `bun run -e "require('zod')"` — expect no error
      4. Run `bun run -e "require('vitest')"` — expect no error
    Expected Result: All imports resolve without error
    Failure Indicators: "Cannot find module" error
    Evidence: .sisyphus/evidence/task-1-deps-check.txt
  ```

  **Commit**: YES
  - Message: `init: project scaffolding with TypeScript + Vitest + citty`
  - Files: `package.json, tsconfig.json, vitest.config.ts, .gitignore, src/index.ts`
  - Pre-commit: `bunx tsc --noEmit`

- [x] 2. Core Types + Zod Schemas

  **What to do**:
  - TDD: Write tests FIRST in `src/types/schemas.test.ts`
  - Create `src/types/deck.ts` with TypeScript interfaces:
    ```typescript
    interface CardEntry {
      name: string;
      quantity: number;
    }

    interface DeckFile {
      id: string;                    // e.g., "standard-izzet-lessons-2026-03"
      name: string;                  // "Izzet Lessons"
      format: string;                // "standard" | "modern" | "pauper" | "legacy" | "casual"
      source: string;                // "mtggoldfish" | "mtgtop8" | "curated"
      sourceUrl?: string;
      tier?: number;                 // 1, 2, or 3
      metaShare?: number;            // 0.12 for 12%
      category?: string;             // "aggro" | "control" | "combo"
      scrapedAt: string;             // ISO date
      cardCount: number;             // total card count (sum of quantities)
      cards: CardEntry[];            // mainboard cards only
      reducedCards?: CardEntry[];     // 40-card version (if reduced)
      pedagogical?: boolean;         // true for curated teaching decks
      teaches?: string[];            // ["mana_curve", "aggro"] for pedagogical decks
    }

    interface MetagameEntry {
      archetype: string;             // "Izzet Lessons"
      slug: string;                  // "standard-izzet-lessons-woe"
      metaShare: number;             // 0.12 for 12%
      deckCount: number;             // 554
      category?: string;             // "aggro" | "control" | "combo"
      colors: string[];              // ["U", "R"]
      format: string;                // "standard"
      sourceUrl: string;
    }
    ```
  - Create `src/types/schemas.ts` with Zod schemas matching each interface
  - Create `src/types/index.ts` barrel export
  - Create `src/types/formats.ts` with supported format constants:
    ```typescript
    const SUPPORTED_FORMATS = ["standard", "modern", "pauper", "legacy"] as const;
    type SupportedFormat = typeof SUPPORTED_FORMATS[number];
    const MTGGOLDFISH_FORMAT_SLUGS: Record<SupportedFormat, string> = { standard: "standard", modern: "modern", pauper: "pauper", legacy: "legacy" };
    const MTGTOP8_FORMAT_CODES: Record<SupportedFormat, string> = { standard: "ST", modern: "MO", pauper: "PAU", legacy: "LE" };
    const TIER_THRESHOLDS = { tier1: 0.05, tier2: 0.02 }; // >5% = T1, 2-5% = T2, <2% = T3
    ```
  - Tests validate: valid DeckFile parses, invalid DeckFile rejects (missing name, negative quantity, etc.), MetagameEntry validates, format constants are correct

  **Must NOT do**:
  - Don't add card-level metadata (CMC, type_line) to CardEntry — that's Scryfall data, handled separately
  - Don't add sideboard field to DeckFile
  - Don't add price fields

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: Type definitions and Zod schemas are straightforward
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 2 (with Tasks 3, 4, 5, 6)
  - **Blocks**: Tasks 4, 5, 7, 8, 9, 10, 11, 12, 13, 14, 15
  - **Blocked By**: Task 1

  **References**:

  **External References**:
  - Zod docs: `https://zod.dev/?id=basic-usage` — Schema definition syntax, z.object, z.array, z.enum
  - Zod `.parse()` vs `.safeParse()`: Use `.parse()` in production code (throws), `.safeParse()` in tests (returns result object)

  **WHY Each Reference Matters**:
  - Zod schemas are the runtime validation layer. When scrapers parse HTML and selectors break, Zod will catch malformed data and throw descriptive errors instead of silently producing garbage.

  **Acceptance Criteria**:

  - [ ] `bun test src/types/` passes with all tests green
  - [ ] Valid DeckFile object parses successfully with Zod
  - [ ] Invalid DeckFile (missing name) throws ZodError
  - [ ] Invalid CardEntry (quantity = -1) throws ZodError
  - [ ] MetagameEntry with metaShare = 0.12 parses correctly
  - [ ] SUPPORTED_FORMATS contains exactly ["standard", "modern", "pauper", "legacy"]
  - [ ] TIER_THRESHOLDS.tier1 === 0.05

  **QA Scenarios**:

  ```
  Scenario: Valid deck file schema validation
    Tool: Bash
    Preconditions: Types and schemas implemented
    Steps:
      1. Run `bun test src/types/ --reporter=verbose`
      2. Check output contains test names for valid/invalid deck parsing
    Expected Result: All tests pass, 0 failures
    Failure Indicators: ZodError on valid data, or no error on invalid data
    Evidence: .sisyphus/evidence/task-2-schema-tests.txt

  Scenario: Invalid data correctly rejected
    Tool: Bash
    Preconditions: Zod schemas implemented
    Steps:
      1. Run `bun test src/types/ --reporter=verbose`
      2. Verify test output includes cases: "missing name rejects", "negative quantity rejects", "invalid format rejects"
    Expected Result: All rejection tests pass
    Failure Indicators: Invalid data passes validation
    Evidence: .sisyphus/evidence/task-2-rejection-tests.txt
  ```

  **Commit**: YES
  - Message: `feat(types): add DeckFile, CardEntry, MetagameEntry schemas with Zod validation`
  - Files: `src/types/deck.ts, src/types/schemas.ts, src/types/formats.ts, src/types/index.ts, src/types/schemas.test.ts`
  - Pre-commit: `bun test src/types/`

- [x] 3. CLI Skeleton with citty

  **What to do**:
  - TDD: Write integration test in `src/commands/cli.test.ts`
  - Create `src/index.ts` using citty's `defineCommand` + `runMain` pattern:
    - Main command with `subCommands`: scrape, generate, reduce, pedagogical, list
    - Each subcommand in its own file: `src/commands/scrape/scrape.command.ts`, etc.
  - Each subcommand stub: `defineCommand({ meta: { name, description }, args: {...}, run: () => consola.info("Not implemented yet") })`
  - Subcommand args:
    - `scrape`: `--format` (required, string)
    - `generate`: `--format` (required), `--tier` (required, number), `--count` (required, number)
    - `reduce`: `--deck` (required, string path), `--output` (optional, string path)
    - `pedagogical`: `--list` (boolean flag), `--reduce` (boolean flag, reduces to 40)
    - `list`: `--format` (optional filter), `--tier` (optional filter), `--category` (optional filter)
  - Tests: run each subcommand stub, verify it prints expected message and exits cleanly

  **Must NOT do**:
  - Don't implement any business logic in commands (just stubs)
  - Don't use Commander.js or yargs (use citty)

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: CLI stubs with no business logic
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 2 (with Tasks 2, 4, 5, 6)
  - **Blocks**: Tasks 10, 12, 13, 14, 15, 16
  - **Blocked By**: Task 1

  **References**:

  **External References**:
  - citty defineCommand: `https://github.com/unjs/citty` — `defineCommand({ meta, args, subCommands, run })` pattern
  - citty runMain: Entry point that handles argv parsing and error display
  - consola: `https://github.com/unjs/consola` — `consola.info()`, `consola.error()`, `consola.success()`

  **WHY Each Reference Matters**:
  - citty's `defineCommand` returns a pure object — commands can be imported and tested with `runCommand(cmd, { rawArgs: [...] })` without touching process.argv. This is critical for TDD.

  **Acceptance Criteria**:

  - [ ] `bun test src/commands/cli.test.ts` passes
  - [ ] `bun run src/index.ts --help` shows all 5 subcommands
  - [ ] `bun run src/index.ts scrape --help` shows `--format` argument
  - [ ] `bun run src/index.ts generate --help` shows `--format`, `--tier`, `--count` arguments
  - [ ] `bun run src/index.ts reduce --help` shows `--deck` argument

  **QA Scenarios**:

  ```
  Scenario: CLI help shows all subcommands
    Tool: Bash
    Preconditions: CLI skeleton implemented
    Steps:
      1. Run `bun run src/index.ts --help`
      2. Assert stdout contains "scrape"
      3. Assert stdout contains "generate"
      4. Assert stdout contains "reduce"
      5. Assert stdout contains "pedagogical"
      6. Assert stdout contains "list"
    Expected Result: All 5 subcommand names visible in help output
    Failure Indicators: Missing subcommand name in help
    Evidence: .sisyphus/evidence/task-3-cli-help.txt

  Scenario: Subcommand stubs execute without crashing
    Tool: Bash
    Preconditions: CLI skeleton implemented
    Steps:
      1. Run `bun run src/index.ts scrape --format standard` — expect exit code 0
      2. Run `bun run src/index.ts pedagogical --list` — expect exit code 0
      3. Run `bun run src/index.ts list` — expect exit code 0
    Expected Result: All stubs print "Not implemented yet" and exit 0
    Failure Indicators: Non-zero exit code or crash
    Evidence: .sisyphus/evidence/task-3-cli-stubs.txt
  ```

  **Commit**: YES
  - Message: `feat(cli): add citty skeleton with 5 subcommand stubs`
  - Files: `src/index.ts, src/commands/scrape/scrape.command.ts, src/commands/generate/generate.command.ts, src/commands/reduce/reduce.command.ts, src/commands/pedagogical/pedagogical.command.ts, src/commands/list/list.command.ts, src/commands/cli.test.ts`
  - Pre-commit: `bun test`

- [x] 4. HTTP Fetcher Layer

  **What to do**:
  - TDD: Write tests in `src/scraper/fetcher/fetcher.test.ts`
  - Create `src/scraper/fetcher/fetcher.interface.ts`:
    ```typescript
    interface Fetcher {
      fetch(url: string, options?: FetchOptions): Promise<FetchResult>;
    }
    interface FetchOptions {
      encoding?: string;  // default 'utf-8', 'latin1' for MTGTop8
      delay?: number;     // ms delay before request (rate limiting)
    }
    interface FetchResult {
      html: string;
      statusCode: number;
      url: string;
    }
    ```
  - Create `src/scraper/fetcher/http-fetcher.ts`: Real implementation using `axios` with:
    - Realistic browser User-Agent header: `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36`
    - Configurable delay (default 1500ms) with random jitter (±500ms) between requests
    - Response encoding handling (utf-8 default, latin-1 for MTGTop8 via `iconv-lite`)
    - Basic error wrapping (network error → descriptive message)
  - Create `src/scraper/fetcher/mock-fetcher.ts`: Test implementation that returns fixtures by URL pattern
  - Create `src/scraper/fetcher/index.ts` barrel export
  - Tests: MockFetcher returns expected fixture, HttpFetcher sets correct User-Agent (mock axios), encoding is handled

  **Must NOT do**:
  - Don't add retry/backoff logic here (that's Task 16)
  - Don't use Puppeteer/Playwright
  - Don't make real HTTP requests in tests

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: Interface + two small implementations
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 2 (with Tasks 2, 3, 5, 6)
  - **Blocks**: Tasks 7, 8, 9, 10
  - **Blocked By**: Tasks 1, 2

  **References**:

  **External References**:
  - axios response encoding: `https://axios-http.com/docs/req_config` — `responseType: 'arraybuffer'` for binary then `iconv-lite.decode()`
  - iconv-lite: `https://github.com/ashtuchkin/iconv-lite` — `iconv.decode(buffer, 'latin1')` for MTGTop8

  **WHY Each Reference Matters**:
  - MTGTop8 serves latin-1 encoded HTML. Without proper decoding, card names with accents (Séance, Lim-Dûl) will be garbled. The fetcher must handle this transparently.
  - The MockFetcher is critical for ALL parser tests — it lets us test scraping logic against static HTML fixtures without network calls.

  **Acceptance Criteria**:

  - [ ] `bun test src/scraper/fetcher/` passes
  - [ ] MockFetcher returns fixture HTML for registered URL patterns
  - [ ] HttpFetcher sets User-Agent header containing "Mozilla/5.0"
  - [ ] Fetcher respects delay option (tested with mock timer)
  - [ ] latin-1 encoding correctly decoded (test with accented characters)

  **QA Scenarios**:

  ```
  Scenario: MockFetcher serves fixture files correctly
    Tool: Bash
    Preconditions: Fetcher layer implemented with tests
    Steps:
      1. Run `bun test src/scraper/fetcher/ --reporter=verbose`
      2. Verify tests include "MockFetcher returns fixture for registered URL"
      3. Verify tests include "encoding handling"
    Expected Result: All fetcher tests pass
    Failure Indicators: Fixture not found, encoding garbled
    Evidence: .sisyphus/evidence/task-4-fetcher-tests.txt
  ```

  **Commit**: YES
  - Message: `feat(fetcher): add HTTP fetcher layer with mock support and encoding handling`
  - Files: `src/scraper/fetcher/fetcher.interface.ts, src/scraper/fetcher/http-fetcher.ts, src/scraper/fetcher/mock-fetcher.ts, src/scraper/fetcher/index.ts, src/scraper/fetcher/fetcher.test.ts`
  - Pre-commit: `bun test`

- [x] 5. JSON File Storage Layer

  **What to do**:
  - TDD: Write tests in `src/storage/storage.test.ts`
  - Create `src/storage/storage.interface.ts`:
    ```typescript
    interface DeckStorage {
      save(deck: DeckFile): Promise<void>;
      load(id: string): Promise<DeckFile>;
      list(filters?: { format?: string; tier?: number; category?: string; pedagogical?: boolean }): Promise<DeckFile[]>;
      exists(id: string): Promise<boolean>;
      delete(id: string): Promise<void>;
    }
    ```
  - Create `src/storage/json-storage.ts`:
    - Saves decks to `decks/{id}.json` (pretty-printed JSON)
    - Validates with Zod DeckFileSchema before save (reject invalid data)
    - Lists decks by reading directory + parsing each JSON
    - Filter support: by format, tier, category, pedagogical flag
  - Create `src/storage/index.ts` barrel export
  - Tests use a temp directory (created/cleaned per test), validate save/load roundtrip, filtering, error on invalid data

  **Must NOT do**:
  - Don't use SQLite or any database
  - Don't add indexing/caching (just read files)

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: Simple file I/O with Zod validation
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 2 (with Tasks 2, 3, 4, 6)
  - **Blocks**: Tasks 10, 12, 14, 15
  - **Blocked By**: Tasks 1, 2

  **References**:

  **Pattern References**:
  - `src/types/schemas.ts` (Task 2) — Zod schemas for DeckFile validation on save

  **WHY Each Reference Matters**:
  - Storage layer validates data on save using Zod schemas from Task 2. This ensures no malformed JSON gets persisted to disk, even if upstream scraping produces partial data.

  **Acceptance Criteria**:

  - [ ] `bun test src/storage/` passes
  - [ ] save → load roundtrip preserves all DeckFile fields
  - [ ] list returns all decks in directory
  - [ ] list with `format: "standard"` filters correctly
  - [ ] save rejects invalid DeckFile (missing required field)
  - [ ] exists returns true for saved deck, false for missing

  **QA Scenarios**:

  ```
  Scenario: Storage roundtrip saves and loads deck correctly
    Tool: Bash
    Preconditions: Storage layer implemented
    Steps:
      1. Run `bun test src/storage/ --reporter=verbose`
      2. Verify test output includes "save and load roundtrip"
      3. Verify test output includes "list with filters"
      4. Verify test output includes "rejects invalid deck"
    Expected Result: All storage tests pass
    Failure Indicators: Data loss on roundtrip, filter returns wrong decks
    Evidence: .sisyphus/evidence/task-5-storage-tests.txt
  ```

  **Commit**: YES
  - Message: `feat(storage): add JSON file storage layer with Zod validation`
  - Files: `src/storage/storage.interface.ts, src/storage/json-storage.ts, src/storage/index.ts, src/storage/storage.test.ts`
  - Pre-commit: `bun test`

- [x] 6. Test Fixture Files

  **What to do**:
  - Create realistic HTML fixture files for scraper tests:
    - `src/test/fixtures/mtggoldfish-metagame-standard.html` — A realistic excerpt of the MTGGoldfish `/metagame/standard/full#paper` page containing 5-6 archetype tiles with: archetype name, slug, meta%, deck count, color identity icons. Include varied meta shares (one >5%, one 2-5%, one <2%) to test tier classification.
    - `src/test/fixtures/mtggoldfish-archetype-page.html` — A realistic excerpt of a MTGGoldfish archetype page (e.g., `/archetype/standard-mono-red-aggro-woe#paper`) containing the `<input id="deck_input_deck">` hidden field with a full 60-card decklist in MTGO format.
    - `src/test/fixtures/mtgtop8-format-standard.html` — A realistic excerpt of MTGTop8 `/format?f=ST` page showing AGGRO/CONTROL/COMBO category sections with archetype names and percentages.
    - `src/test/fixtures/sample-deck-60.json` — A valid 60-card DeckFile JSON for testing reduction (include 4-ofs, varied CMCs, 24 lands).
    - `src/test/fixtures/scryfall-cards-sample.json` — A small array of 20-30 Scryfall card objects (matching cards in sample-deck-60.json) with fields: name, mana_value (was cmc), type_line, color_identity, oracle_text, card_faces (for split/DFC cards).
  - Fixtures must be realistic enough that parsers can use real CSS selectors against them
  - Include at least one split card ("Fire // Ice") in the Scryfall sample to test edge case

  **Must NOT do**:
  - Don't fetch live pages and save them (create manually from observed structure)
  - Don't include full 170MB Scryfall dump

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: Creating static fixture files from known structures
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 2 (with Tasks 2, 3, 4, 5)
  - **Blocks**: Tasks 7, 8, 9
  - **Blocked By**: Task 1

  **References**:

  **External References**:
  - MTGGoldfish metagame page structure: archetype tiles in `div.archetype-tile`, meta% in `div.metagame-percentage`, archetype name in `span.deck-price-paper > a`
  - MTGGoldfish decklist extraction: `<input id="deck_input_deck" value="4 Lightning Bolt\n4 Goblin Guide\n...">`
  - MTGTop8 category structure: `div.meta_arch` sections labeled AGGRO, CONTROL, COMBO with sub-archetype rows
  - Scryfall card object: `https://scryfall.com/docs/api/cards` — fields name, mana_value, type_line, color_identity, oracle_text, card_faces[]

  **WHY Each Reference Matters**:
  - These fixtures ARE the test data for Tasks 7-9. Parsers will be tested exclusively against these files. The fixtures must match the actual HTML structure closely enough that the same CSS selectors work on both fixture and live page.

  **Acceptance Criteria**:

  - [ ] All 5 fixture files exist in `src/test/fixtures/`
  - [ ] MTGGoldfish metagame fixture contains 5+ archetype tiles with varied meta shares
  - [ ] MTGGoldfish archetype fixture contains `<input id="deck_input_deck">` with 60-card deck
  - [ ] MTGTop8 fixture contains AGGRO, CONTROL, COMBO sections
  - [ ] Sample deck JSON validates against DeckFile schema
  - [ ] Scryfall sample contains 20+ cards including at least 1 split card with `card_faces`

  **QA Scenarios**:

  ```
  Scenario: Fixture files exist and are well-formed
    Tool: Bash
    Preconditions: Fixtures created
    Steps:
      1. Verify file exists: `test -f src/test/fixtures/mtggoldfish-metagame-standard.html`
      2. Verify file exists: `test -f src/test/fixtures/mtggoldfish-archetype-page.html`
      3. Verify file exists: `test -f src/test/fixtures/mtgtop8-format-standard.html`
      4. Verify file exists: `test -f src/test/fixtures/sample-deck-60.json`
      5. Verify file exists: `test -f src/test/fixtures/scryfall-cards-sample.json`
      6. Verify MTGGoldfish archetype fixture contains "deck_input_deck": `grep -c "deck_input_deck" src/test/fixtures/mtggoldfish-archetype-page.html` — expect ≥1
      7. Verify Scryfall sample contains "card_faces": `grep -c "card_faces" src/test/fixtures/scryfall-cards-sample.json` — expect ≥1
    Expected Result: All 5 files exist, key content present
    Failure Indicators: Missing file, missing key HTML element or JSON field
    Evidence: .sisyphus/evidence/task-6-fixtures-check.txt
  ```

  **Commit**: YES
  - Message: `test(fixtures): add HTML and JSON fixture files for scraper tests`
  - Files: `src/test/fixtures/mtggoldfish-metagame-standard.html, src/test/fixtures/mtggoldfish-archetype-page.html, src/test/fixtures/mtgtop8-format-standard.html, src/test/fixtures/sample-deck-60.json, src/test/fixtures/scryfall-cards-sample.json`
  - Pre-commit: —

- [x] 7. MTGGoldfish Metagame Parser

  **What to do**:
  - TDD: Write tests in `src/scraper/goldfish/metagame-parser.test.ts`
  - Create `src/scraper/goldfish/metagame-parser.ts`:
    - Function `parseMetagame(html: string, format: SupportedFormat): MetagameEntry[]`
    - Parse HTML with Cheerio: select `div.archetype-tile` elements
    - Extract for each tile:
      - Archetype name from `span.deck-price-paper > a` text content
      - Slug from the `a[href]` attribute (extract path after `/archetype/`)
      - Meta% from `div.archetype-tile-statistic-value` (parse "12.0%" → 0.12)
      - Deck count from parenthetical "(554)" near the percentage
      - Colors from `span.manacost > i.ms-{color}` classes → extract color letters (W, U, B, R, G)
    - Validate each entry with Zod `MetagameEntrySchema`
    - Return sorted by metaShare descending
    - If Cheerio finds no archetype tiles, throw descriptive error: "No archetype tiles found — MTGGoldfish page structure may have changed. Check selector: div.archetype-tile"
  - Tests parse the `mtggoldfish-metagame-standard.html` fixture and assert: correct number of entries, correct meta% values, correct colors, sorted order

  **Must NOT do**:
  - Don't fetch live pages (use fixture)
  - Don't add tier classification here (that's Task 12)
  - Don't handle pagination (metagame page is single page with `/full` suffix)

  **Recommended Agent Profile**:
  - **Category**: `unspecified-high`
    - Reason: HTML parsing with Cheerio requires careful selector work and edge case handling
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 3 (with Tasks 8, 9)
  - **Blocks**: Tasks 10, 12
  - **Blocked By**: Tasks 2, 4, 6

  **References**:

  **Pattern References**:
  - `src/test/fixtures/mtggoldfish-metagame-standard.html` (Task 6) — Fixture HTML to parse
  - `src/types/schemas.ts` (Task 2) — MetagameEntrySchema for validation
  - `src/scraper/fetcher/fetcher.interface.ts` (Task 4) — Fetcher interface (parser receives HTML string, not URL)

  **External References**:
  - Cheerio API: `https://cheerio.js.org/docs/api/classes/Cheerio` — `$(selector)`, `.text()`, `.attr()`, `.find()`
  - MTGGoldfish HTML structure: archetype tiles use `div.archetype-tile`, meta % in `div.metagame-percentage > div.archetype-tile-statistic-value`

  **WHY Each Reference Matters**:
  - The fixture file (Task 6) is the SOLE test data source. The parser must work against this fixture's exact HTML structure.
  - Zod validation ensures that if MTGGoldfish changes their HTML and selectors extract garbage, the parser fails loudly instead of returning malformed data.

  **Acceptance Criteria**:

  - [ ] `bun test src/scraper/goldfish/metagame-parser.test.ts` passes
  - [ ] Parser extracts correct number of archetype entries from fixture
  - [ ] Meta shares are numeric (0.12 not "12%")
  - [ ] Colors are arrays of single letters (["U", "R"] not ["blue", "red"])
  - [ ] Results sorted by metaShare descending
  - [ ] Empty/broken HTML throws descriptive error (not silent failure)

  **QA Scenarios**:

  ```
  Scenario: Metagame parser extracts archetypes from fixture
    Tool: Bash
    Preconditions: Parser and fixture implemented
    Steps:
      1. Run `bun test src/scraper/goldfish/metagame-parser.test.ts --reporter=verbose`
      2. Verify tests include "extracts archetype names"
      3. Verify tests include "parses meta share as decimal"
      4. Verify tests include "throws on empty HTML"
    Expected Result: All parser tests pass
    Failure Indicators: Wrong number of archetypes, meta share as string, silent failure on bad HTML
    Evidence: .sisyphus/evidence/task-7-metagame-parser-tests.txt
  ```

  **Commit**: YES
  - Message: `feat(parser): add MTGGoldfish metagame parser with Zod validation`
  - Files: `src/scraper/goldfish/metagame-parser.ts, src/scraper/goldfish/metagame-parser.test.ts`
  - Pre-commit: `bun test`

- [x] 8. MTGGoldfish Decklist Parser

  **What to do**:
  - TDD: Write tests in `src/scraper/goldfish/decklist-parser.test.ts`
  - Create `src/scraper/goldfish/decklist-parser.ts`:
    - Function `parseDecklistPage(html: string): CardEntry[]`
    - Parse HTML with Cheerio: select `input#deck_input_deck`
    - Extract decklist from `value` attribute (MTGO plain text format)
    - Parse MTGO format: each line is `N CardName` (e.g., "4 Lightning Bolt")
    - Handle the mainboard/sideboard separator (blank line) — STOP at blank line, ignore sideboard
    - Return array of `CardEntry` objects `{ name: string, quantity: number }`
    - Validate: total card count should be ≥40 (warn via consola if not exactly 60)
    - Handle edge cases: blank lines within mainboard section (skip), lines with only whitespace (skip), trailing newlines
    - If `#deck_input_deck` is not found, throw descriptive error
  - Also create helper: `parseMtgoDecklist(text: string): { mainboard: CardEntry[], sideboard: CardEntry[] }` — parses raw MTGO text into main + side. The `parseDecklistPage` function uses this internally and returns only mainboard.
  - Tests: parse fixture archetype page, verify correct card count, verify card names, verify sideboard is stripped, verify error on missing input element

  **Must NOT do**:
  - Don't return sideboard cards (strip them)
  - Don't fetch live pages
  - Don't add card metadata (CMC, type) — that's Scryfall's job

  **Recommended Agent Profile**:
  - **Category**: `unspecified-high`
    - Reason: Text parsing with edge cases (MTGO format quirks)
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 3 (with Tasks 7, 9)
  - **Blocks**: Tasks 10, 12
  - **Blocked By**: Tasks 2, 4, 6

  **References**:

  **Pattern References**:
  - `src/test/fixtures/mtggoldfish-archetype-page.html` (Task 6) — Fixture with `<input id="deck_input_deck" value="...">`
  - `src/types/deck.ts` (Task 2) — CardEntry interface

  **External References**:
  - MTGO deck format: `4 Lightning Bolt\n4 Goblin Guide\n\n2 Smash to Smithereens` — blank line separates main from side

  **WHY Each Reference Matters**:
  - The `deck_input_deck` hidden input is the ONLY legal way to extract decklists from MTGGoldfish (the `/deck/download/` endpoint is blocked by robots.txt). The fixture must contain this exact element.
  - MTGO format is the de facto standard for deck text. The parser must handle it correctly as all decklist sources use this format.

  **Acceptance Criteria**:

  - [ ] `bun test src/scraper/goldfish/decklist-parser.test.ts` passes
  - [ ] Parser extracts mainboard cards only (no sideboard)
  - [ ] Card entries have correct names and quantities
  - [ ] Total card count logged/warned if ≠60
  - [ ] Missing `#deck_input_deck` throws descriptive error
  - [ ] `parseMtgoDecklist` helper correctly splits mainboard/sideboard

  **QA Scenarios**:

  ```
  Scenario: Decklist parser extracts cards from archetype page
    Tool: Bash
    Preconditions: Parser and fixture implemented
    Steps:
      1. Run `bun test src/scraper/goldfish/decklist-parser.test.ts --reporter=verbose`
      2. Verify tests include "extracts mainboard cards"
      3. Verify tests include "strips sideboard"
      4. Verify tests include "throws on missing input element"
    Expected Result: All parser tests pass, mainboard only in output
    Failure Indicators: Sideboard cards in output, wrong quantities, silent failure
    Evidence: .sisyphus/evidence/task-8-decklist-parser-tests.txt
  ```

  **Commit**: YES
  - Message: `feat(parser): add MTGGoldfish decklist parser via deck_input_deck extraction`
  - Files: `src/scraper/goldfish/decklist-parser.ts, src/scraper/goldfish/decklist-parser.test.ts, src/scraper/goldfish/index.ts`
  - Pre-commit: `bun test`

- [x] 9. MTGTop8 Category Parser

  **What to do**:
  - TDD: Write tests in `src/scraper/mtgtop8/category-parser.test.ts`
  - Create `src/scraper/mtgtop8/category-parser.ts`:
    - Function `parseCategories(html: string, format: SupportedFormat): ArchetypeCategory[]`
    - Parse HTML with Cheerio: look for `div.meta_arch` sections
    - Each section represents a category (AGGRO, CONTROL, COMBO) with sub-archetypes
    - Extract for each sub-archetype: name, percentage, category label
    - Return `ArchetypeCategory[]`:
      ```typescript
      interface ArchetypeCategory {
        archetype: string;      // "Burn"
        category: "aggro" | "control" | "combo";
        metaShare: number;      // within its category
        format: string;
      }
      ```
    - Handle latin-1 encoding assumption: the HTML passed in should already be decoded by the fetcher (Task 4 handles iconv-lite). Parser just processes UTF-8 strings.
    - Map MTGTop8 category labels to lowercase: "AGGRO" → "aggro", "CONTROL" → "control", "COMBO" → "combo"
  - Create `src/scraper/mtgtop8/index.ts` barrel export
  - Tests: parse fixture, verify 3 categories extracted, verify archetype names, verify category mapping

  **Must NOT do**:
  - Don't handle encoding here (fetcher's responsibility)
  - Don't extract full decklists from MTGTop8 (we use it ONLY for category classification)
  - Don't add MIDRANGE category (MTGTop8 doesn't have it)

  **Recommended Agent Profile**:
  - **Category**: `unspecified-high`
    - Reason: HTML parsing with Cheerio, less complex than MTGGoldfish but requires careful structure understanding
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 3 (with Tasks 7, 8)
  - **Blocks**: Tasks 10, 12
  - **Blocked By**: Tasks 2, 4, 6

  **References**:

  **Pattern References**:
  - `src/test/fixtures/mtgtop8-format-standard.html` (Task 6) — Fixture with AGGRO/CONTROL/COMBO sections
  - `src/scraper/goldfish/metagame-parser.ts` (Task 7) — Similar Cheerio parsing pattern to follow

  **External References**:
  - MTGTop8 URL pattern: `https://www.mtgtop8.com/format?f=ST` (Standard), `f=MO` (Modern), `f=PAU` (Pauper), `f=LE` (Legacy)
  - MTGTop8 HTML structure: `div.meta_arch` sections labeled with category name, sub-archetypes as rows with name + percentage

  **WHY Each Reference Matters**:
  - MTGTop8 is used ONLY for category classification. We match archetypes between MTGGoldfish (which has metagame data + decklists) and MTGTop8 (which has category labels). The matching is done by color pair + format in Task 12, not by exact name.

  **Acceptance Criteria**:

  - [ ] `bun test src/scraper/mtgtop8/category-parser.test.ts` passes
  - [ ] Parser extracts archetypes from all 3 category sections
  - [ ] Categories are lowercase: "aggro", "control", "combo"
  - [ ] Each archetype has a valid metaShare (number between 0 and 1)
  - [ ] Empty HTML throws descriptive error

  **QA Scenarios**:

  ```
  Scenario: MTGTop8 parser extracts categories from fixture
    Tool: Bash
    Preconditions: Parser and fixture implemented
    Steps:
      1. Run `bun test src/scraper/mtgtop8/category-parser.test.ts --reporter=verbose`
      2. Verify output includes "extracts aggro archetypes"
      3. Verify output includes "extracts control archetypes"
      4. Verify output includes "extracts combo archetypes"
    Expected Result: All 3 categories correctly parsed
    Failure Indicators: Missing category, uppercase labels, NaN metaShare
    Evidence: .sisyphus/evidence/task-9-mtgtop8-parser-tests.txt
  ```

  **Commit**: YES
  - Message: `feat(parser): add MTGTop8 category parser for AGGRO/CONTROL/COMBO classification`
  - Files: `src/scraper/mtgtop8/category-parser.ts, src/scraper/mtgtop8/category-parser.test.ts, src/scraper/mtgtop8/index.ts`
  - Pre-commit: `bun test`

- [x] 10. Scrape Command — Wire Fetcher + Parsers + Storage

  **What to do**:
  - TDD: Write tests in `src/commands/scrape/scrape.service.test.ts`
  - Create `src/commands/scrape/scrape.service.ts`:
    - Function `scrapeFormat(format: SupportedFormat, fetcher: Fetcher, storage: DeckStorage): Promise<ScrapeResult>`
    - Flow:
      1. Fetch MTGGoldfish metagame page: `https://www.mtggoldfish.com/metagame/{format}/full#paper`
      2. Parse metagame with `parseMetagame()` → get list of `MetagameEntry[]`
      3. Fetch MTGTop8 format page: `https://www.mtgtop8.com/format?f={code}` (with latin-1 encoding)
      4. Parse categories with `parseCategories()` → get `ArchetypeCategory[]`
      5. Match categories to metagame entries by color pair (e.g., UR in MTGGoldfish → find UR archetype in MTGTop8 → assign its category)
      6. For each metagame archetype: fetch its MTGGoldfish archetype page → parse decklist → create DeckFile
      7. Save each DeckFile to storage
      8. Return `ScrapeResult` with summary (archetypes found, decks saved, errors)
    - Use `consola` for progress logging: "Scraping Standard metagame...", "Found 12 archetypes", "Downloading deck: Izzet Lessons...", etc.
    - Respect rate limiting: 1.5s delay between requests (via fetcher)
  - Wire into CLI: Update `src/commands/scrape/scrape.command.ts` to call `scrapeFormat()` with real HttpFetcher and JsonStorage
  - Tests use MockFetcher with fixture URLs → verify correct DeckFiles are saved to storage

  **Must NOT do**:
  - Don't classify tiers here (scrape saves raw metaShare, tier is computed in Task 12)
  - Don't reduce decks here
  - Don't implement retry/backoff (Task 16)
  - Don't scrape decklists from MTGTop8 (only categories)

  **Recommended Agent Profile**:
  - **Category**: `deep`
    - Reason: Integration of multiple layers (fetcher, parsers, storage) with complex orchestration flow
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES (with Tasks 11)
  - **Parallel Group**: Wave 4 (with Tasks 11, 12)
  - **Blocks**: Task 12
  - **Blocked By**: Tasks 3, 5, 7, 8, 9

  **References**:

  **Pattern References**:
  - `src/scraper/goldfish/metagame-parser.ts` (Task 7) — Metagame parsing function
  - `src/scraper/goldfish/decklist-parser.ts` (Task 8) — Decklist extraction function
  - `src/scraper/mtgtop8/category-parser.ts` (Task 9) — Category classification function
  - `src/scraper/fetcher/fetcher.interface.ts` (Task 4) — Fetcher interface for dependency injection
  - `src/storage/storage.interface.ts` (Task 5) — Storage interface for dependency injection
  - `src/types/formats.ts` (Task 2) — MTGGOLDFISH_FORMAT_SLUGS, MTGTOP8_FORMAT_CODES mappings

  **WHY Each Reference Matters**:
  - This task WIRES everything together. Each referenced module is a dependency that must be injected (fetcher, storage) or called (parsers). The service function is the core orchestration layer.
  - The category matching by color pair is the key integration logic: MTGGoldfish gives us metagame % + decklists, MTGTop8 gives us AGGRO/CONTROL/COMBO classification. They're joined by color identity.

  **Acceptance Criteria**:

  - [ ] `bun test src/commands/scrape/` passes
  - [ ] Scrape service fetches metagame + categories + decklists in correct order
  - [ ] Each saved DeckFile has: name, format, source "mtggoldfish", metaShare, category (from MTGTop8 matching)
  - [ ] DeckFiles are valid JSON conforming to schema
  - [ ] Progress logged with consola (test captures log output)
  - [ ] Category matching by color pair works (UR archetype gets correct category)

  **QA Scenarios**:

  ```
  Scenario: Scrape command saves valid deck files
    Tool: Bash
    Preconditions: All parsers and storage implemented, MockFetcher configured with fixtures
    Steps:
      1. Run `bun test src/commands/scrape/ --reporter=verbose`
      2. Verify tests include "scrapes metagame and saves decks"
      3. Verify tests include "assigns categories from MTGTop8"
      4. Verify tests include "handles missing category gracefully"
    Expected Result: All scrape tests pass, DeckFiles saved with correct fields
    Failure Indicators: Missing category, wrong metaShare, invalid JSON saved
    Evidence: .sisyphus/evidence/task-10-scrape-tests.txt

  Scenario: Scrape command works end-to-end with fixtures
    Tool: Bash
    Preconditions: CLI wired to scrape service
    Steps:
      1. Run scrape service test that uses MockFetcher → verify DeckFiles written to temp dir
      2. Read a saved JSON file and verify it has all required DeckFile fields
      3. Verify cardCount matches sum of card quantities
    Expected Result: Complete pipeline produces valid DeckFile JSONs
    Failure Indicators: File not created, schema validation failure, cardCount mismatch
    Evidence: .sisyphus/evidence/task-10-scrape-e2e.txt
  ```

  **Commit**: YES
  - Message: `feat(scrape): wire scrape command with MTGGoldfish + MTGTop8 parsers and storage`
  - Files: `src/commands/scrape/scrape.service.ts, src/commands/scrape/scrape.service.test.ts, src/commands/scrape/scrape.command.ts`
  - Pre-commit: `bun test`

- [x] 11. Scryfall Bulk Data Handler

  **What to do**:
  - TDD: Write tests in `src/scryfall/scryfall.test.ts`
  - Create `src/scryfall/scryfall.service.ts`:
    - Function `ensureCardLookup(dataDir: string): Promise<CardLookup>`
    - Flow:
      1. Check if `data/card-lookup.json` exists and is less than 24h old (mtime check)
      2. If cache valid: load and return the pre-processed lookup
      3. If cache stale or missing:
        a. Fetch `https://api.scryfall.com/bulk-data` to get current download URL for `oracle-cards`
        b. Download the oracle-cards JSON file (~170MB) using streaming (axios with `responseType: 'stream'`)
        c. Stream-parse with `stream-json`: `StreamArray` parser to process one card at a time
        d. For each card, extract only: `name`, `mana_value`, `type_line`, `color_identity`, `oracle_text`, `card_faces` (if present)
        e. Build a `Map<string, CardData>` keyed by exact card name (lowercase for lookup)
        f. For split/DFC cards with `card_faces[]`: use `card_faces[0].mana_value` for CMC, store both face names as keys pointing to same entry
        g. Save pre-processed lookup to `data/card-lookup.json` (~5MB)
        h. Show progress with consola: "Downloading Scryfall card data (170 MB)...", "Processing cards..."
    - Types:
      ```typescript
      interface CardData {
        name: string;
        manaValue: number;       // CMC (was cmc, now mana_value in Scryfall)
        typeLine: string;        // "Creature — Goblin"
        colorIdentity: string[]; // ["R"]
        oracleText: string;      // card rules text
      }
      type CardLookup = Map<string, CardData>;
      ```
  - Tests use the small `scryfall-cards-sample.json` fixture (not the full 170MB file):
    - Mock the download step, feed the fixture as a stream
    - Verify pre-processed lookup has correct card count
    - Verify split card is indexed under both face names
    - Verify cache TTL logic (mock file mtime)

  **Must NOT do**:
  - Don't `JSON.parse()` the full 170MB file (MUST stream)
  - Don't store the full Scryfall data — only the pre-processed lookup
  - Don't add card images or art URLs

  **Recommended Agent Profile**:
  - **Category**: `deep`
    - Reason: Stream processing of large JSON, cache management, split card handling
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES (with Tasks 10, 12)
  - **Parallel Group**: Wave 4
  - **Blocks**: Task 13
  - **Blocked By**: Tasks 1, 2

  **References**:

  **Pattern References**:
  - `src/test/fixtures/scryfall-cards-sample.json` (Task 6) — Small card sample for testing

  **External References**:
  - Scryfall bulk data API: `https://api.scryfall.com/bulk-data` — returns JSON with `data[]` array containing `download_uri` for each bulk type
  - stream-json docs: `https://github.com/uhop/stream-json` — `StreamArray` for processing array items one-by-one
  - Scryfall card object: `card_faces[]` present on split/DFC/adventure cards; `mana_value` replaced `cmc` in recent API versions

  **WHY Each Reference Matters**:
  - `stream-json` is CRITICAL: loading 170MB into memory with `JSON.parse()` uses ~537MB RAM. Streaming uses ~19MB. The `StreamArray` pattern processes one card at a time from the JSON array.
  - Split cards like "Fire // Ice" have two `card_faces` entries with separate `mana_value`. The reducer needs face[0]'s CMC. The lookup must index under both "Fire // Ice" (full name) for matching against decklist card names.

  **Acceptance Criteria**:

  - [ ] `bun test src/scryfall/` passes
  - [ ] Card lookup built from fixture sample has correct card count
  - [ ] Split card "Fire // Ice" (or similar) is findable by full name
  - [ ] `manaValue` is a number (not string) for all cards
  - [ ] Cache check: lookup not rebuilt if file < 24h old
  - [ ] Cache check: lookup rebuilt if file > 24h old
  - [ ] Pre-processed lookup file is significantly smaller than source (~5MB concept, tested proportionally with sample)

  **QA Scenarios**:

  ```
  Scenario: Scryfall handler builds card lookup from sample
    Tool: Bash
    Preconditions: Scryfall service implemented, fixture sample available
    Steps:
      1. Run `bun test src/scryfall/ --reporter=verbose`
      2. Verify tests include "builds lookup from card stream"
      3. Verify tests include "indexes split cards by full name"
      4. Verify tests include "respects cache TTL"
    Expected Result: All Scryfall tests pass
    Failure Indicators: Missing cards in lookup, split card not found, cache not respected
    Evidence: .sisyphus/evidence/task-11-scryfall-tests.txt

  Scenario: Card data has correct structure
    Tool: Bash
    Preconditions: Scryfall tests pass
    Steps:
      1. Run test that inspects a known card (e.g., "Lightning Bolt") in the lookup
      2. Assert manaValue === 1
      3. Assert typeLine === "Instant"
      4. Assert colorIdentity includes "R"
    Expected Result: Card data fields match expected values
    Failure Indicators: Wrong CMC, missing type, wrong color
    Evidence: .sisyphus/evidence/task-11-card-data-structure.txt
  ```

  **Commit**: YES
  - Message: `feat(scryfall): add bulk data handler with streaming, caching, and card lookup index`
  - Files: `src/scryfall/scryfall.service.ts, src/scryfall/scryfall.test.ts, src/scryfall/index.ts`
  - Pre-commit: `bun test`

- [x] 12. Tier Classification + Generate Command

  **What to do**:
  - TDD: Write tests in `src/commands/generate/generate.service.test.ts`
  - Create `src/commands/generate/generate.service.ts`:
    - Function `classifyTier(metaShare: number): 1 | 2 | 3` — uses thresholds from `TIER_THRESHOLDS` (>5% = T1, 2-5% = T2, <2% = T3)
    - Function `selectDecks(options: SelectOptions): DeckFile[]`:
      ```typescript
      interface SelectOptions {
        format: SupportedFormat;
        tier: 1 | 2 | 3;
        count: number;
        storage: DeckStorage;
      }
      ```
    - Selection algorithm with **forced archetype diversity**:
      1. Load all scraped decks for the format from storage
      2. Classify each deck's tier based on its metaShare
      3. Filter to requested tier
      4. Group by category (aggro/control/combo)
      5. Round-robin pick from each category until `count` reached:
         - If count=3 and we have aggro+control+combo → pick 1 from each
         - If count=4 → pick 1 from each, then 1 more from the largest category
         - If count=2 → pick from 2 different categories
         - If count=1 → pick from the most populated category
      6. Within each category, pick the highest metaShare archetype
      7. If not enough decks in the tier, warn and return what's available (don't error)
    - Function `generateDecks(options: SelectOptions & { fetcher: Fetcher }): Promise<DeckFile[]>`:
      - Calls `selectDecks()` to get selected deck stubs
      - For any deck that doesn't have full card data yet: fetch and parse its decklist from MTGGoldfish archetype page
      - Mark selected decks with `tier` field set
      - Return selected DeckFile[] (also saved to storage with tier field)
  - Wire into CLI: Update `src/commands/generate/generate.command.ts`
  - Tests: tier classification with various metaShares, diversity selection (mock storage with 10 decks, verify round-robin picks), edge case (fewer decks than requested)

  **Must NOT do**:
  - Don't add MIDRANGE as a category (only aggro/control/combo)
  - Don't add win-rate based selection
  - Don't modify decks (no reduction here)

  **Recommended Agent Profile**:
  - **Category**: `deep`
    - Reason: Selection algorithm with diversity constraint is the most complex business logic
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES (with Tasks 10, 11, but depends on 10 completing first for stored decks)
  - **Parallel Group**: Wave 4 (starts after Task 10)
  - **Blocks**: Task 13
  - **Blocked By**: Tasks 3, 5, 7, 8, 9, 10

  **References**:

  **Pattern References**:
  - `src/types/formats.ts` (Task 2) — `TIER_THRESHOLDS` constants
  - `src/storage/storage.interface.ts` (Task 5) — `DeckStorage.list()` for loading decks with filters
  - `src/commands/scrape/scrape.service.ts` (Task 10) — Scrape must have run first to populate storage

  **WHY Each Reference Matters**:
  - Tier thresholds are defined centrally in Task 2's format constants. The generate service READS these, doesn't hardcode its own thresholds.
  - The diversity algorithm is the core "mapping decks of similar power" feature. It ensures N selected decks from the same tier have different strategies (aggro vs control vs combo), making for interesting matchups.

  **Acceptance Criteria**:

  - [ ] `bun test src/commands/generate/` passes
  - [ ] `classifyTier(0.08)` returns 1 (>5%)
  - [ ] `classifyTier(0.03)` returns 2 (2-5%)
  - [ ] `classifyTier(0.01)` returns 3 (<2%)
  - [ ] Selecting 3 decks with aggro+control+combo available → gets 1 of each
  - [ ] Selecting 4 decks from 2 categories → round-robin fills correctly
  - [ ] Selecting 5 decks when only 3 exist → warns and returns 3

  **QA Scenarios**:

  ```
  Scenario: Tier classification is correct
    Tool: Bash
    Preconditions: Generate service implemented
    Steps:
      1. Run `bun test src/commands/generate/ --reporter=verbose`
      2. Verify tests include "classifies >5% as Tier 1"
      3. Verify tests include "classifies 2-5% as Tier 2"
      4. Verify tests include "classifies <2% as Tier 3"
    Expected Result: All tier classification tests pass
    Failure Indicators: Wrong tier for given metaShare
    Evidence: .sisyphus/evidence/task-12-tier-tests.txt

  Scenario: Diversity selection picks varied archetypes
    Tool: Bash
    Preconditions: Generate service with mock storage containing diverse decks
    Steps:
      1. Run test selecting 3 decks from a tier with aggro + control + combo archetypes
      2. Assert result contains exactly 1 aggro, 1 control, 1 combo
      3. Run test selecting more decks than available
      4. Assert result length ≤ available decks, warning logged
    Expected Result: Round-robin diversity enforced, graceful degradation on insufficient decks
    Failure Indicators: All same category, crash on insufficient decks
    Evidence: .sisyphus/evidence/task-12-diversity-tests.txt
  ```

  **Commit**: YES
  - Message: `feat(generate): add tier classification and diverse deck selection algorithm`
  - Files: `src/commands/generate/generate.service.ts, src/commands/generate/generate.service.test.ts, src/commands/generate/generate.command.ts`
  - Pre-commit: `bun test`

- [x] 13. 40-Card Reduction Algorithm + Reduce Command

  **What to do**:
  - TDD: Write tests in `src/commands/reduce/reduce.service.test.ts`
  - Create `src/commands/reduce/reduce.service.ts`:
    - Function `reduceDeck(deck: DeckFile, cardLookup: CardLookup): DeckFile`:
    - **Reduction Algorithm**:
      1. **Input validation**: Accept any deck ≥40 cards. Warn if not exactly 60. If already ≤40, return as-is.
      2. **Calculate target land count**: `targetLands = Math.round(40 × (currentLands / currentTotal))` — floor of 15, ceiling of 18. Identify lands by `typeLine` containing "Land".
      3. **Identify core cards**: Any card that appears as 4-of in the original → "core card", keep at minimum 2 copies.
      4. **Identify at least 1 win condition**: The highest-CMC creature, or a card with "damage" or "deals" in oracle_text. Protect from cutting.
      5. **Score non-land, non-core cards**:
         - `manaEfficiency = 1 / (manaValue + 1)` — lower CMC = higher efficiency
         - `cmcPenalty = max(0, manaValue - 3) × 0.5` — penalize CMC > 3
         - `quantityBonus = quantity × 0.3` — multiple copies suggest importance
         - `totalScore = manaEfficiency + quantityBonus - cmcPenalty`
      6. **Reduce lands**: Remove copies of basic lands proportionally to reach `targetLands`. If multiple land types, reduce each proportionally.
      7. **Reduce non-lands**: Sort by score ascending. Cut lowest-scoring cards first (reduce quantity by 1 at a time). Skip core cards until they're at 2 copies. Skip win condition.
      8. **Iterate** until total card count = 40 exactly.
      9. **Final validation**: Verify total = 40, land count ∈ [15, 18], at least 1 win condition preserved, all core 4-ofs have ≥2 copies.
    - The reduced deck is stored in the `reducedCards` field of the DeckFile, preserving the original `cards` field.
    - Save updated DeckFile back to storage.
  - Wire into CLI: Update `src/commands/reduce/reduce.command.ts`:
    - `--deck` takes a path to a deck JSON file
    - `--output` optionally specifies output path (default: overwrites the deck file, adding `reducedCards`)
    - Before reducing, call `ensureCardLookup()` to get/refresh Scryfall data
  - Tests use `sample-deck-60.json` fixture + `scryfall-cards-sample.json` fixture:
    - Verify output is exactly 40 cards
    - Verify land count is between 15-18
    - Verify core 4-ofs have ≥2 copies in reduced deck
    - Verify at least 1 creature/win condition preserved
    - Verify cards with highest CMC are preferentially cut
    - Test edge case: deck already 40 cards → returned unchanged
    - Test edge case: deck with 80 cards (Yorion) → reduces to 40

  **Must NOT do**:
  - Don't use AI/ML for card scoring (deterministic algorithm only)
  - Don't consider sideboard
  - Don't modify the original `cards` array (store reduction in `reducedCards`)
  - Don't consider card price

  **Recommended Agent Profile**:
  - **Category**: `deep`
    - Reason: Novel algorithm with multiple scoring heuristics, edge cases, and careful invariant maintenance
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES (with Tasks 14, 15, 16)
  - **Parallel Group**: Wave 5
  - **Blocks**: None
  - **Blocked By**: Tasks 3, 5, 11, 12

  **References**:

  **Pattern References**:
  - `src/scryfall/scryfall.service.ts` (Task 11) — `CardLookup` and `CardData` types, `ensureCardLookup()` function
  - `src/test/fixtures/sample-deck-60.json` (Task 6) — 60-card deck fixture for testing reduction
  - `src/test/fixtures/scryfall-cards-sample.json` (Task 6) — Card data for the fixture deck
  - `src/types/deck.ts` (Task 2) — `DeckFile.reducedCards` field

  **External References**:
  - Sealed deck building priority: Bombs > Removal > Curve > Creatures — the scoring algorithm approximates this with mana efficiency + CMC penalty
  - 40-card land ratio: typically 17 lands in a 40-card deck (42.5%), matching the 24/60 ratio (40%) of constructed

  **WHY Each Reference Matters**:
  - The CardLookup from Scryfall (Task 11) provides the CMC, type_line, and oracle_text needed to score each card. Without this, reduction would be "dumb" (random cuts).
  - The fixture deck (Task 6) must contain a realistic mix of cards at varied CMCs so the scoring algorithm can be meaningfully tested.

  **Acceptance Criteria**:

  - [ ] `bun test src/commands/reduce/` passes
  - [ ] 60-card fixture deck reduces to exactly 40 cards
  - [ ] Land count in reduced deck is between 15 and 18
  - [ ] All original 4-ofs have ≥2 copies in reduced deck
  - [ ] At least 1 creature/win condition preserved
  - [ ] High-CMC cards preferentially removed (cards with CMC ≥5 reduced more than CMC ≤2)
  - [ ] Original `cards` array untouched, reduction stored in `reducedCards`
  - [ ] Deck already ≤40 cards → returned unchanged (no reduction needed)

  **QA Scenarios**:

  ```
  Scenario: 60-card deck reduces to exactly 40 cards
    Tool: Bash
    Preconditions: Reduction service implemented, fixture deck and Scryfall sample available
    Steps:
      1. Run `bun test src/commands/reduce/ --reporter=verbose`
      2. Verify test "reduces 60-card deck to exactly 40"
      3. Verify test "land count between 15 and 18"
      4. Verify test "preserves core 4-ofs at minimum 2 copies"
      5. Verify test "preserves at least 1 win condition"
    Expected Result: All reduction invariants hold
    Failure Indicators: Card count ≠ 40, land count out of range, core cards completely removed
    Evidence: .sisyphus/evidence/task-13-reduction-tests.txt

  Scenario: Edge case — already 40 cards
    Tool: Bash
    Preconditions: Reduction service implemented
    Steps:
      1. Run test with a 40-card input deck
      2. Assert output identical to input
      3. Assert no warning logged
    Expected Result: No changes made to already-legal deck
    Failure Indicators: Cards removed from 40-card deck, error thrown
    Evidence: .sisyphus/evidence/task-13-reduction-edge-40.txt

  Scenario: Edge case — 80-card Yorion deck
    Tool: Bash
    Preconditions: Reduction service implemented
    Steps:
      1. Run test with an 80-card input deck
      2. Assert output is exactly 40 cards
      3. Assert warning about non-60-card input is logged
    Expected Result: Successfully reduces to 40 with warning
    Failure Indicators: Crash, wrong card count, no warning
    Evidence: .sisyphus/evidence/task-13-reduction-edge-80.txt
  ```

  **Commit**: YES
  - Message: `feat(reduce): add intelligent 40-card reduction algorithm with CMC scoring`
  - Files: `src/commands/reduce/reduce.service.ts, src/commands/reduce/reduce.service.test.ts, src/commands/reduce/reduce.command.ts`
  - Pre-commit: `bun test`

- [x] 14. Pedagogical Curated Decks + Command

  **What to do**:
  - TDD: Write tests in `src/commands/pedagogical/pedagogical.service.test.ts`
  - Create `src/commands/pedagogical/deck-data.ts` — hardcoded curated decks:
    - **Mono-Red Burn** (teaches: aggro, mana curve, direct damage)
      - Classic burn cards: Lightning Bolt, Lava Spike, Rift Bolt, Goblin Guide, Monastery Swiftspear, Eidolon of the Great Revel, Searing Blaze, etc.
      - 24 Mountains, 36 spells, curve peaks at CMC 1-2
    - **White Weenie** (teaches: go-wide, combat math, creature aggro)
      - Classic white creatures: Savannah Lions, Mother of Runes, Thalia Guardian of Thraben, Honor of the Pure, etc.
      - 22 Plains, 38 spells
    - **Mono-Blue Control** (teaches: counterspells, card advantage, tempo)
      - Classic blue control: Counterspell, Mana Leak, Snapcaster Mage, Jace the Mind Sculptor, etc.
      - 24-26 Islands, heavy draw/counter suite
    - **Mono-Black Midrange** (teaches: removal, hand disruption, attrition)
      - Classic black: Dark Ritual, Hymn to Tourach, Hypnotic Specter, Phyrexian Arena, etc.
      - 24 Swamps, removal + disruption suite
    - **Mono-Green Stompy** (teaches: mana ramp, big creatures)
      - Classic green: Llanowar Elves, Rancor, Leatherback Baloth, Thrun the Last Troll, etc.
      - 22 Forests, ramp + beaters
    - **UW Control** (teaches: two-color mana, reactive play, card draw)
      - Classic UW: Counterspell, Swords to Plowshares, Wrath of God, Jace, Fact or Fiction, etc.
      - Mixed land base: Plains + Islands + Azorius Chancery/Glacial Fortress
    - **Goblins** (teaches: tribal synergies, lord effects)
      - Classic goblins: Goblin Lackey, Goblin Warchief, Goblin Ringleader, Goblin Matron, etc.
      - 22 Mountains, full tribal synergy
  - Each deck = a `DeckFile` object with:
    - `format: "casual"`, `source: "curated"`, `pedagogical: true`
    - `teaches: string[]` listing concepts
    - `cards: CardEntry[]` — full 60-card list
  - Create `src/commands/pedagogical/pedagogical.service.ts`:
    - Function `getPedagogicalDecks(): DeckFile[]` — returns all curated decks
    - Function `savePedagogicalDecks(storage: DeckStorage): Promise<void>` — saves all to storage
  - Wire into CLI: Update `src/commands/pedagogical/pedagogical.command.ts`:
    - `--list` flag: print a table of pedagogical decks (name, colors, teaches)
    - `--reduce` flag: also generate 40-card versions (calls reduce service from Task 13)
    - No flags: save all pedagogical decks to storage
  - Tests: verify 7 decks returned, each has 60 cards, correct teaches tags, valid DeckFile schema

  **Must NOT do**:
  - Don't tie pedagogical decks to any competitive format (they're `format: "casual"`)
  - Don't scrape these decks from websites (hardcoded only)
  - Don't add more than 7 decks in v1

  **Recommended Agent Profile**:
  - **Category**: `unspecified-high`
    - Reason: Requires MTG domain knowledge to curate realistic 60-card decks for each archetype
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES (with Tasks 13, 15, 16)
  - **Parallel Group**: Wave 5
  - **Blocks**: None
  - **Blocked By**: Tasks 2, 3, 5

  **References**:

  **Pattern References**:
  - `src/types/deck.ts` (Task 2) — DeckFile interface with `pedagogical`, `teaches` fields
  - `src/storage/storage.interface.ts` (Task 5) — DeckStorage for saving
  - `src/commands/reduce/reduce.service.ts` (Task 13) — For `--reduce` flag integration

  **External References**:
  - Classic Sligh deck (1996): The foundational aggro deck that defined mana curve — `https://magic.wizards.com/en/news/feature/famous-red-decks-magic-history`
  - Community consensus on teaching decks: 5 mono-color archetypes + UW Control + Goblins — from r/magicTCG and WotC Starter Kit patterns

  **WHY Each Reference Matters**:
  - Each pedagogical deck must be a REALISTIC 60-card decklist using actual MTG card names. The agent needs MTG domain knowledge to select cards that genuinely teach the intended concept (e.g., Burn should have low-CMC direct damage, not random red cards).
  - The `--reduce` flag reuses Task 13's reduction service — the same algorithm that reduces competitive decks also works on pedagogical ones.

  **Acceptance Criteria**:

  - [ ] `bun test src/commands/pedagogical/` passes
  - [ ] `getPedagogicalDecks()` returns exactly 7 decks
  - [ ] Each deck has exactly 60 cards (sum of quantities)
  - [ ] Each deck has `pedagogical: true`, `format: "casual"`, `source: "curated"`
  - [ ] Each deck has a non-empty `teaches` array
  - [ ] Deck names are: Mono-Red Burn, White Weenie, Mono-Blue Control, Mono-Black Midrange, Mono-Green Stompy, UW Control, Goblins
  - [ ] All card names are real MTG card names

  **QA Scenarios**:

  ```
  Scenario: Pedagogical decks are complete and valid
    Tool: Bash
    Preconditions: Pedagogical service implemented
    Steps:
      1. Run `bun test src/commands/pedagogical/ --reporter=verbose`
      2. Verify test "returns 7 pedagogical decks"
      3. Verify test "each deck has 60 cards"
      4. Verify test "each deck has teaches array"
      5. Verify test "each deck is format casual"
    Expected Result: All 7 decks valid, complete, and properly tagged
    Failure Indicators: Wrong deck count, wrong card count, missing teaches
    Evidence: .sisyphus/evidence/task-14-pedagogical-tests.txt

  Scenario: CLI lists pedagogical decks
    Tool: Bash
    Preconditions: CLI wired to pedagogical service
    Steps:
      1. Run `bun run src/index.ts pedagogical --list`
      2. Assert stdout contains "Mono-Red Burn"
      3. Assert stdout contains "aggro"
      4. Assert stdout contains "mana_curve"
    Expected Result: Table output with deck names, colors, and teaches concepts
    Failure Indicators: Missing deck in output, no teaches info
    Evidence: .sisyphus/evidence/task-14-pedagogical-cli.txt
  ```

  **Commit**: YES
  - Message: `feat(pedagogical): add 7 curated classic archetype decks with teaches metadata`
  - Files: `src/commands/pedagogical/deck-data.ts, src/commands/pedagogical/pedagogical.service.ts, src/commands/pedagogical/pedagogical.service.test.ts, src/commands/pedagogical/pedagogical.command.ts`
  - Pre-commit: `bun test`

- [x] 15. List Command

  **What to do**:
  - TDD: Write tests in `src/commands/list/list.service.test.ts`
  - Create `src/commands/list/list.service.ts`:
    - Function `listDecks(storage: DeckStorage, filters?: ListFilters): Promise<DeckSummary[]>`
    - `ListFilters`: `{ format?, tier?, category?, pedagogical? }`
    - `DeckSummary`: `{ id, name, format, tier, category, cardCount, hasReduced, pedagogical, teaches? }`
    - Uses `storage.list(filters)` and maps to summary objects
    - Formats output as a table using consola (name | format | tier | category | cards | reduced?)
  - Wire into CLI: Update `src/commands/list/list.command.ts`:
    - `--format standard` — filter by format
    - `--tier 1` — filter by tier
    - `--category aggro` — filter by category
    - No flags: list all decks
  - Tests: mock storage with 5 diverse decks, verify filtering works, verify table formatting

  **Must NOT do**:
  - Don't add sorting options (just list alphabetically by name)
  - Don't add pagination
  - Don't show full card lists in the table (just summary)

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: Simple read + filter + format output
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES (with Tasks 13, 14, 16)
  - **Parallel Group**: Wave 5
  - **Blocks**: None
  - **Blocked By**: Tasks 3, 5

  **References**:

  **Pattern References**:
  - `src/storage/storage.interface.ts` (Task 5) — `DeckStorage.list()` with filter support
  - `src/commands/generate/generate.command.ts` (Task 12) — Similar CLI argument pattern to follow

  **WHY Each Reference Matters**:
  - The storage layer (Task 5) already has filter support. This command is a thin wrapper that formats storage results for human consumption.

  **Acceptance Criteria**:

  - [ ] `bun test src/commands/list/` passes
  - [ ] Unfiltered list returns all stored decks
  - [ ] `--format standard` filters to Standard decks only
  - [ ] `--tier 1` filters to Tier 1 decks only
  - [ ] Output includes: name, format, tier, category, card count
  - [ ] Empty result (no decks match filters) shows helpful message, not error

  **QA Scenarios**:

  ```
  Scenario: List command displays stored decks
    Tool: Bash
    Preconditions: Storage populated with test decks
    Steps:
      1. Run `bun test src/commands/list/ --reporter=verbose`
      2. Verify test "lists all decks without filters"
      3. Verify test "filters by format"
      4. Verify test "filters by tier"
      5. Verify test "shows message when no decks match"
    Expected Result: All filter combinations work correctly
    Failure Indicators: Wrong decks returned, crash on empty results
    Evidence: .sisyphus/evidence/task-15-list-tests.txt
  ```

  **Commit**: YES
  - Message: `feat(list): add deck browsing command with format/tier/category filters`
  - Files: `src/commands/list/list.service.ts, src/commands/list/list.service.test.ts, src/commands/list/list.command.ts`
  - Pre-commit: `bun test`

- [x] 16. Error Handling + Retry Logic

  **What to do**:
  - TDD: Write tests in `src/scraper/fetcher/retry.test.ts`
  - Enhance `src/scraper/fetcher/http-fetcher.ts` with retry logic:
    - Add `RetryOptions`: `{ maxRetries: 3, baseDelay: 2000, maxDelay: 30000 }`
    - Implement exponential backoff with jitter: `delay = min(baseDelay × 2^attempt + random(0, 1000), maxDelay)`
    - Retry on: HTTP 429 (rate limit), 503 (service unavailable), network errors (ECONNRESET, ETIMEDOUT)
    - Do NOT retry on: 403 (blocked — likely Cloudflare, log warning about potential block), 404 (not found)
    - Log each retry attempt with consola: "Retry 2/3 after 4200ms (HTTP 429)..."
  - Add graceful error handling across all commands:
    - `scrape`: If one archetype fails to fetch, log error and continue with remaining (partial success)
    - `generate`: If no decks available for tier, suggest running `mtg scrape` first
    - `reduce`: If Scryfall data unavailable, suggest running scrape or checking network
    - All commands: Catch unhandled errors, print user-friendly message with consola.error
  - Create `src/utils/errors.ts` with custom error classes:
    - `ScrapingError` — selector not found, page structure changed
    - `NetworkError` — HTTP failures after retries exhausted
    - `ValidationError` — Zod schema validation failures
    - `StorageError` — file read/write failures

  **Must NOT do**:
  - Don't add Playwright/Puppeteer fallback for Cloudflare
  - Don't add circuit breaker pattern (overkill for CLI)
  - Don't suppress errors silently — always log descriptive messages

  **Recommended Agent Profile**:
  - **Category**: `unspecified-high`
    - Reason: Cross-cutting concern touching multiple modules, requires understanding of error propagation
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES (with Tasks 13, 14, 15)
  - **Parallel Group**: Wave 5
  - **Blocks**: None
  - **Blocked By**: Task 4

  **References**:

  **Pattern References**:
  - `src/scraper/fetcher/http-fetcher.ts` (Task 4) — Base fetcher to enhance with retry
  - `src/commands/scrape/scrape.service.ts` (Task 10) — Scrape service needs partial failure handling

  **External References**:
  - Exponential backoff: `delay = min(base × 2^attempt + jitter, maxDelay)` — standard pattern for API rate limiting
  - consola error formatting: `consola.error(new Error("..."))` displays stack traces; `consola.error("...")` shows just message

  **WHY Each Reference Matters**:
  - The fetcher (Task 4) is the single point where all HTTP errors originate. Adding retry here automatically protects all scrapers.
  - The scrape service (Task 10) is the most likely to encounter rate limiting since it makes many sequential requests. Partial failure handling ensures one broken archetype doesn't void the entire scrape.

  **Acceptance Criteria**:

  - [ ] `bun test src/scraper/fetcher/retry.test.ts` passes
  - [ ] HTTP 429 triggers retry with exponential backoff
  - [ ] HTTP 403 does NOT retry (logs warning instead)
  - [ ] Max 3 retries before giving up
  - [ ] Backoff delay increases exponentially (2s → 4s → 8s roughly)
  - [ ] Partial scrape failure: successful archetypes still saved
  - [ ] User-friendly error messages (no raw stack traces for expected errors)

  **QA Scenarios**:

  ```
  Scenario: Retry logic handles rate limiting
    Tool: Bash
    Preconditions: Retry logic implemented
    Steps:
      1. Run `bun test src/scraper/fetcher/retry.test.ts --reporter=verbose`
      2. Verify test "retries on HTTP 429"
      3. Verify test "does not retry on HTTP 403"
      4. Verify test "gives up after max retries"
      5. Verify test "exponential backoff delays increase"
    Expected Result: Retry behavior correct for all HTTP status codes
    Failure Indicators: Retry on 403, no retry on 429, infinite retries
    Evidence: .sisyphus/evidence/task-16-retry-tests.txt

  Scenario: Scrape continues despite individual failures
    Tool: Bash
    Preconditions: Error handling integrated into scrape service
    Steps:
      1. Run test where MockFetcher returns 500 for one archetype but 200 for others
      2. Assert successful archetypes are saved
      3. Assert failed archetype is logged as error
      4. Assert exit code is 0 (partial success, not failure)
    Expected Result: Partial success with clear error logging
    Failure Indicators: All decks lost due to one failure, silent error
    Evidence: .sisyphus/evidence/task-16-partial-failure-tests.txt
  ```

  **Commit**: YES
  - Message: `feat(resilience): add retry logic with exponential backoff and graceful error handling`
  - Files: `src/scraper/fetcher/http-fetcher.ts, src/scraper/fetcher/retry.test.ts, src/utils/errors.ts`
  - Pre-commit: `bun test`

---

## Final Verification Wave

> 4 review agents run in PARALLEL. ALL must APPROVE. Rejection → fix → re-run.

- [x] F1. **Plan Compliance Audit** — `oracle`
  Read the plan end-to-end. For each "Must Have": verify implementation exists (read file, run command). For each "Must NOT Have": search codebase for forbidden patterns — reject with file:line if found. Check evidence files exist in `.sisyphus/evidence/`. Compare deliverables against plan.
  Output: `Must Have [N/N] | Must NOT Have [N/N] | Tasks [N/N] | VERDICT: APPROVE/REJECT`

- [x] F2. **Code Quality Review** — `unspecified-high`
  Run `bunx tsc --noEmit` + `bun test`. Review all changed files for: `as any`/`@ts-ignore`, empty catches, `console.log` in prod, commented-out code, unused imports. Check AI slop: excessive comments, over-abstraction, generic names (data/result/item/temp). Verify Zod schemas validate scraped data correctly.
  Output: `Build [PASS/FAIL] | Tests [N pass/N fail] | Files [N clean/N issues] | VERDICT`

- [x] F3. **Real Manual QA** — `unspecified-high`
  Start from clean state. Execute EVERY QA scenario from EVERY task — follow exact steps, capture evidence. Test cross-command integration (scrape → generate → reduce pipeline). Test edge cases: invalid format, empty metagame, network error simulation. Save to `.sisyphus/evidence/final-qa/`.
  Output: `Scenarios [N/N pass] | Integration [N/N] | Edge Cases [N tested] | VERDICT`

- [x] F4. **Scope Fidelity Check** — `deep`
  For each task: read "What to do", read actual diff. Verify 1:1 — everything in spec was built, nothing beyond spec was built. Check "Must NOT do" compliance: no sideboard handling, no Commander, no price tracking, no web server, no `/deck/download/` usage. Flag unaccounted changes.
  Output: `Tasks [N/N compliant] | Guardrails [N/N respected] | Unaccounted [CLEAN/N files] | VERDICT`

---

## Commit Strategy

| Order | Message | Key Files | Pre-commit Check |
|-------|---------|-----------|-----------------|
| 1 | `init: project scaffolding with TypeScript + Vitest + citty` | package.json, tsconfig.json, vitest.config.ts | `bunx tsc --noEmit` |
| 2 | `feat(types): add DeckFile, CardEntry, MetagameEntry schemas` | src/types/*.ts | `bun test` |
| 3 | `feat(cli): add citty skeleton with 5 subcommand stubs` | src/index.ts, src/commands/**/*.ts | `bun test` |
| 4 | `feat(fetcher): add HTTP fetcher layer with mock support` | src/scraper/fetcher/*.ts | `bun test` |
| 5 | `feat(storage): add JSON file storage layer` | src/storage/*.ts | `bun test` |
| 6 | `test(fixtures): add HTML fixture files for scrapers` | src/test/fixtures/*.html | — |
| 7 | `feat(parser): add MTGGoldfish metagame parser` | src/scraper/goldfish/*.ts | `bun test` |
| 8 | `feat(parser): add MTGGoldfish decklist parser` | src/scraper/goldfish/*.ts | `bun test` |
| 9 | `feat(parser): add MTGTop8 category parser` | src/scraper/mtgtop8/*.ts | `bun test` |
| 10 | `feat(scrape): wire scrape command with parsers + storage` | src/commands/scrape/*.ts | `bun test` |
| 11 | `feat(scryfall): add bulk data handler with streaming + cache` | src/scryfall/*.ts | `bun test` |
| 12 | `feat(generate): add tier classification + diverse deck selection` | src/commands/generate/*.ts | `bun test` |
| 13 | `feat(reduce): add intelligent 40-card reduction algorithm` | src/commands/reduce/*.ts | `bun test` |
| 14 | `feat(pedagogical): add curated classic archetype decks` | src/commands/pedagogical/*.ts | `bun test` |
| 15 | `feat(list): add deck browsing with filters` | src/commands/list/*.ts | `bun test` |
| 16 | `feat(resilience): add error handling + retry logic` | src/scraper/fetcher/*.ts | `bun test` |

---

## Success Criteria

### Verification Commands
```bash
bun test                                                           # Expected: all tests pass, 0 failures
bunx tsc --noEmit                                                  # Expected: no type errors
bun run src/index.ts scrape --format standard                      # Expected: JSON files in decks/, exit code 0
bun run src/index.ts generate --format standard --tier 1 --count 3 # Expected: 3 diverse deck JSONs selected
bun run src/index.ts reduce --deck decks/<some-deck>.json          # Expected: 40-card reduced deck JSON
bun run src/index.ts pedagogical --list                            # Expected: lists 5-7 classic archetypes
bun run src/index.ts list                                          # Expected: lists all stored decks
```

### Final Checklist
- [ ] All "Must Have" present
- [ ] All "Must NOT Have" absent
- [ ] All tests pass (`bun test`)
- [ ] TypeScript compiles cleanly (`bunx tsc --noEmit`)
- [ ] CLI commands produce valid JSON conforming to DeckFile schema
- [ ] 40-card reduction preserves deck strategy (core cards protected, lands balanced)
- [ ] Pedagogical decks cover 5+ distinct archetypes
- [ ] No real HTTP requests in test suite
- [ ] All fixture-based scraper tests pass
