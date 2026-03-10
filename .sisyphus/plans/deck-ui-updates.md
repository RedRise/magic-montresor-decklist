# Deck UI Updates & Fixes

## TL;DR

> **Quick Summary**: Fix broken mana curve data (Scryfall `cmc` field mapping), enrich the card data pipeline, then deliver 12 frontend improvements: image grid view, section-based card grouping, mana-font icons, deck list filters, enhanced PDF export, and 5 quick wins (real colors, avg CMC, section counts, categorized copy, deck search).
> 
> **Deliverables**:
> - Fixed mana curve data (all 38k cards with correct manaValue)
> - New card image grid view grouped by type sections
> - Section-based grouping in existing list view
> - Official MTG mana symbols via mana-font
> - Format + color filters on deck list page
> - PDF export with embedded card images + clickable source links
> - Real deck colors computed from card data
> - Average CMC display, section counts, categorized clipboard, card search
> 
> **Estimated Effort**: Large
> **Parallel Execution**: YES — 5 waves
> **Critical Path**: T1 (fix cmc) → T4 (enrich API) → T6-T12 (frontend features) → T13-T14 (complex features) → F1-F4

---

## Context

### Original Request
User wants 12 updates/fixes for their MTG deck management web app:
1. Card image grid view grouped by type sections (Lands first)
2. Section-based grouping in existing list/column view
3. Fix mana curve displaying 0 for all cards
4. Local card cache improvements
5. Deck list filters (format + colors)
6. Official MTG mana icons (mana-font)
7. PDF export with embedded card images + clickable hyperlinks
8. Real deck colors from card data (not archetype name)
9. Average CMC display
10. Section card counts
11. Categorized clipboard copy
12. Card search in deck detail

### Interview Summary
**Key Discussions**:
- Grid view = Scryfall card image thumbnails grouped by section (NOT a text table)
- Cache = server-side JSON (already exists at `data/card-lookup.json`, 38k cards, 24h TTL)
- Color filter = inclusive "contains this color"
- Mana icons = mana-font npm package (MIT, self-hosted)
- Tests = tests-after with vitest

**Research Findings**:
- **Mana curve ROOT CAUSE**: `data/card-lookup.json` has all `manaValue` at 0. Code reads `card.mana_value` but Scryfall bulk data uses `cmc`. `toNumber(undefined)` → 0.
- **Test fixture masks bug**: `scryfall-cards-sample.json` was hand-crafted with `mana_value` to match the code, not real Scryfall data.
- **Frontend card data gap**: API returns `{name, quantity}` per card. No typeLine, manaCost, colorIdentity. Must enrich response.
- **Color inference fragile**: `inferColorsFromArchetype("Izzet")` works but fails for "Burn", "Affinity", "Tron".
- **No categorization exists**: Only `isLand()` regex exists. No creature/instant/sorcery/artifact/enchantment/planeswalker classification.
- **mana-font**: npm package v1.18.0, MIT, CSS classes `ms-w`, `ms-u`, etc. Parse `"{2}{W}{U}"` → `["{2}", "{W}", "{U}"]` → CSS classes.
- **Scryfall images**: `ScryfallTooltip` already uses `api.scryfall.com/cards/named?exact=X&format=image`. Can reuse pattern for grid view.

### Metis Review
**Identified Gaps** (addressed):
- Split/DFC card handling: use parent `cmc` for mana curve (acceptable for deck building); first face `typeLine` for categorization
- Grid view performance: lazy loading images + Scryfall CDN (no rate limit on `*.scryfall.io`)
- PDF timeout: blocking request acceptable (10-15s), add loading indicator on frontend
- Cards not in CardLookup: fallback to "Other" category, no mana cost display
- Colorless decks: empty colors array, colorless mana symbol with mana-font
- `mana_cost` string needed in CardData for mana-font rendering (currently missing)
- Test fixture needs update to real Scryfall field names

---

## Work Objectives

### Core Objective
Fix the broken card data pipeline and deliver 12 UI improvements that make deck visualization richer, more interactive, and more MTG-authentic.

### Concrete Deliverables
- Fixed `data/card-lookup.json` with correct `manaValue` + new `manaCost` field
- `categorizeCard()` shared utility with 4-section grouping
- `ManaSymbols` component using mana-font (replaces `ColorPips`)
- Enriched `/api/decks/:id` response with `typeLine`, `manaCost`, `colorIdentity` per card + `avgCmc`
- Real `colors` array in deck list from card data
- New "Grid" view tab in `DeckDetailPage` with card images by section
- Section headers with counts in list + grid views
- Format dropdown + color filter buttons in `DeckListPage`
- Enhanced PDF with embedded card images by section + clickable "Source" hyperlink
- Average CMC number next to mana curve chart
- Categorized decklist copy (with `// Section` comments)
- Card name search filter in deck detail

### Definition of Done
- [ ] `bun test` — all tests pass (existing + new)
- [ ] `bun run typecheck` — no TypeScript errors (backend)
- [ ] `bun --cwd web tsc --noEmit` — no TypeScript errors (frontend)
- [ ] `bun run web:build` — production build succeeds with mana-font assets
- [ ] `curl localhost:3000/api/decks/:id | jq '.manaCurve'` — non-zero values
- [ ] `curl localhost:3000/api/decks/:id | jq '.cards[0]'` — includes typeLine, manaCost, colorIdentity
- [ ] `curl localhost:3000/api/decks | jq '.[0].colors'` — non-empty array from real card data

### Must Have
- Scryfall `cmc` field fix (blocks everything)
- `manaCost` string in CardData (blocks mana-font rendering)
- Card categorization into exactly 4 sections: Lands, Creatures & Planeswalkers, Other Permanents, Instants & Sorceries
- Lands displayed FIRST in all views
- Enriched API response (typeLine + manaCost + colorIdentity per card)
- mana-font installed and working in production build

### Must NOT Have (Guardrails)
- No card database browser — grid view is within a specific deck only
- No sideboard support
- No card price data
- No mana-font in PDF (use Scryfall card images + text)
- No new routes or pages — all features within existing `/` and `/deck/:id`
- No drag-and-drop in grid view
- No server-side Scryfall image proxy/cache
- No per-card mana cost icons in DeckListPage summary table
- No sub-categories beyond the 4 sections (no "Equipment" separate from "Artifacts")
- No creature subtype parsing
- No fuzzy search — exact substring match only
- No multiple export formats (Arena, MTGO, etc.) — just enhanced current format

---

## Verification Strategy

> **ZERO HUMAN INTERVENTION** — ALL verification is agent-executed. No exceptions.

### Test Decision
- **Infrastructure exists**: YES (vitest workspace: `api` + `ui` projects)
- **Automated tests**: Tests-after
- **Framework**: vitest (bun test)
- **Pattern**: Follow existing `describe/it/expect`, `vi.fn()` mocks, fixture files in `src/test/fixtures/`

### QA Policy
Every task MUST include agent-executed QA scenarios.
Evidence saved to `.sisyphus/evidence/task-{N}-{scenario-slug}.{ext}`.

- **Backend/API**: Use Bash (curl) — send requests, assert status + response fields
- **Frontend/UI**: Use Playwright (playwright skill) — navigate, interact, assert DOM, screenshot
- **Utility functions**: Use Bash (bun test) — run specific test files

---

## Execution Strategy

### Parallel Execution Waves

```
Wave 1 (Start Immediately — data foundation, 3 parallel):
├── Task 1: Fix Scryfall cmc field mapping + add manaCost + update fixtures [deep]
├── Task 2: Create card categorization utility [quick]
└── Task 3: Install mana-font + ManaSymbols component + parser [quick]

Wave 2 (After Wave 1 — API enrichment, 2 parallel):
├── Task 4: Enrich deck detail API with card metadata + avgCmc [unspecified-high]
└── Task 5: Real deck colors from card data + deck list API update [unspecified-high]

Wave 3 (After Wave 2 — frontend features, 7 parallel):
├── Task 6: Section grouping in list view (vue colonne ventilée) [visual-engineering]
├── Task 7: Section card counts in headers [quick]
├── Task 8: Average CMC display next to mana curve [quick]
├── Task 9: Card search filter in deck detail [quick]
├── Task 10: Categorized clipboard copy [quick]
├── Task 11: Replace ColorPips with ManaSymbols [visual-engineering]
└── Task 12: Deck list filters — format dropdown + color buttons [visual-engineering]

Wave 4 (After Wave 3 — complex features, 2 parallel):
├── Task 13: Card image grid view by section (vue grille) [visual-engineering]
└── Task 14: PDF export with embedded images + hyperlink [deep]

Wave FINAL (After ALL tasks — verification, 4 parallel):
├── Task F1: Plan compliance audit [oracle]
├── Task F2: Code quality review [unspecified-high]
├── Task F3: Real manual QA [unspecified-high]
└── Task F4: Scope fidelity check [deep]

Critical Path: T1 → T4 → T6 → T13 → F1-F4
Parallel Speedup: ~65% faster than sequential
Max Concurrent: 7 (Wave 3)
```

### Dependency Matrix

| Task | Depends On | Blocks | Wave |
|------|-----------|--------|------|
| T1 | — | T4, T5 | 1 |
| T2 | — | T4, T6, T7, T10 | 1 |
| T3 | — | T11, T12 | 1 |
| T4 | T1, T2 | T6, T7, T8, T9, T10, T13, T14 | 2 |
| T5 | T1 | T12, T14 | 2 |
| T6 | T4, T2 | T13 | 3 |
| T7 | T4, T2 | — | 3 |
| T8 | T4 | — | 3 |
| T9 | T4 | — | 3 |
| T10 | T4, T2 | — | 3 |
| T11 | T3, T5 | — | 3 |
| T12 | T3, T5 | — | 3 |
| T13 | T6 | — | 4 |
| T14 | T2, T4, T5 | — | 4 |

### Agent Dispatch Summary

- **Wave 1**: **3** — T1 → `deep`, T2 → `quick`, T3 → `quick`
- **Wave 2**: **2** — T4 → `unspecified-high`, T5 → `unspecified-high`
- **Wave 3**: **7** — T6 → `visual-engineering`, T7 → `quick`, T8 → `quick`, T9 → `quick`, T10 → `quick`, T11 → `visual-engineering`, T12 → `visual-engineering`
- **Wave 4**: **2** — T13 → `visual-engineering`, T14 → `deep`
- **FINAL**: **4** — F1 → `oracle`, F2 → `unspecified-high`, F3 → `unspecified-high`, F4 → `deep`

---

## TODOs

- [ ] 1. Fix Scryfall cmc field mapping + add manaCost + update fixtures + regenerate cache

  **What to do**:
  - In `src/scryfall/scryfall.service.ts`, change `addCardToLookup()` to read `card.cmc` (number) instead of `card.mana_value` for the `manaValue` field
  - For split/DFC cards with faces: use `card.cmc` from parent (Scryfall aggregates both faces). Do NOT try to read `cmc` from individual `card_faces` — it may not exist
  - Add `manaCost: string` field to `CardData` interface (e.g. `"{2}{W}{U}"` or `""` for lands). Read from `card.mana_cost` (string). For DFC: read `card_faces[0].mana_cost`
  - Update `toCardData()` / `addCardToLookup()` extraction logic accordingly
  - Update test fixture `src/test/fixtures/scryfall-cards-sample.json`: rename `mana_value` → `cmc`, add `mana_cost` string fields matching real Scryfall data
  - Update `src/scryfall/scryfall.test.ts` to assert `manaCost` is populated correctly
  - Update `src/utils/mana-curve.test.ts` if it references the old fixture shape
  - Delete `data/card-lookup.json` so the server regenerates it on next start
  - Verify by starting server and checking the regenerated cache has non-zero manaValues

  **Must NOT do**:
  - Do not change the `ManaCurve` bucket structure ("0"–"5+")
  - Do not change the mana curve exclusion logic for lands
  - Do not add new API endpoints

  **Recommended Agent Profile**:
  - **Category**: `deep`
    - Reason: Data pipeline fix requiring careful field mapping verification across multiple files + fixture updates + empirical validation against real Scryfall data
  - **Skills**: []
  - **Skills Evaluated but Omitted**:
    - `playwright`: No browser interaction needed — pure backend fix

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 1 (with Tasks 2, 3)
  - **Blocks**: Tasks 4, 5
  - **Blocked By**: None (can start immediately)

  **References**:

  **Pattern References**:
  - `src/scryfall/scryfall.service.ts:62-96` — `addCardToLookup()` function: current extraction logic reading `card.mana_value` (line 79). Change to `card.cmc` and add `card.mana_cost` extraction
  - `src/scryfall/scryfall.service.ts:42-44` — `toNumber()` helper: returns 0 for non-number values. This is fine, just the input field name is wrong
  - `src/scryfall/scryfall.service.ts:13-19` — `CardData` interface: add `manaCost: string` field here

  **API/Type References**:
  - `src/scryfall/scryfall.service.ts:13-19` — `CardData` interface to modify
  - Scryfall bulk data fields: `cmc` (number), `mana_cost` (string like `"{2}{W}{U}"`), `card_faces[].mana_cost` (string)

  **Test References**:
  - `src/scryfall/scryfall.test.ts` — existing tests using fixture data
  - `src/test/fixtures/scryfall-cards-sample.json` — hand-crafted fixture with wrong field names (`mana_value` instead of `cmc`)
  - `src/utils/mana-curve.test.ts` — tests that depend on CardData shape

  **External References**:
  - Scryfall Card Object docs: fields `cmc` (number), `mana_cost` (string), `card_faces[].mana_cost`

  **WHY Each Reference Matters**:
  - `addCardToLookup()` is the SINGLE extraction point where Scryfall raw → CardData. Fix here propagates everywhere.
  - The fixture must match real Scryfall field names so tests catch regressions against actual data.
  - `mana-curve.test.ts` may break if CardData shape changes — verify and update.

  **Acceptance Criteria**:

  - [ ] `CardData` interface has `manaCost: string` field
  - [ ] `addCardToLookup()` reads `card.cmc` not `card.mana_value`
  - [ ] `addCardToLookup()` reads `card.mana_cost` for manaCost string
  - [ ] Test fixture uses `cmc` and `mana_cost` fields (not `mana_value`)
  - [ ] `bun test src/scryfall/` → PASS
  - [ ] `bun test src/utils/mana-curve` → PASS
  - [ ] `data/card-lookup.json` deleted
  - [ ] After server restart: `grep -c '"manaValue":[1-9]' data/card-lookup.json` → > 10000
  - [ ] After server restart: `grep -c '"manaCost":"{'  data/card-lookup.json` → > 10000

  **QA Scenarios**:

  ```
  Scenario: Mana curve returns non-zero values after fix
    Tool: Bash (curl)
    Preconditions: Server restarted after cache deletion (bun run server), wait for "Card lookup loaded" log
    Steps:
      1. curl -s http://localhost:3000/api/decks | jq -r '.[0].id' → capture DECK_ID
      2. curl -s http://localhost:3000/api/decks/$DECK_ID | jq '.manaCurve'
      3. Assert: at least 3 of the 6 buckets ("0"–"5+") have values > 0
    Expected Result: manaCurve has non-zero values like {"0": 2, "1": 8, "2": 12, "3": 6, "4": 3, "5+": 1}
    Failure Indicators: All buckets are 0, or API returns 404/500
    Evidence: .sisyphus/evidence/task-1-mana-curve-fixed.json

  Scenario: Cards not in lookup get manaValue 0 gracefully
    Tool: Bash (curl)
    Preconditions: Server running
    Steps:
      1. Check that computeManaCurve handles missing cards by examining test output
      2. bun test src/utils/mana-curve -- --reporter=verbose
      3. Assert: tests include a case for cards not found in lookup
    Expected Result: Missing cards default to manaValue 0, no crash
    Evidence: .sisyphus/evidence/task-1-missing-card-fallback.txt
  ```

  **Commit**: YES
  - Message: `fix(scryfall): read cmc field instead of mana_value + add manaCost string`
  - Files: `src/scryfall/scryfall.service.ts`, `src/scryfall/scryfall.test.ts`, `src/test/fixtures/scryfall-cards-sample.json`, `src/utils/mana-curve.test.ts`
  - Pre-commit: `bun test src/scryfall/ && bun test src/utils/mana-curve`

- [ ] 2. Create card categorization utility

  **What to do**:
  - Create `src/utils/card-categories.ts` with:
    - `type CardCategory = 'land' | 'creature-planeswalker' | 'other-permanent' | 'instant-sorcery'`
    - `categorizeCard(typeLine: string): CardCategory` — splits on ` // ` first (DFC), then checks FIRST half in order: Land > Creature > Planeswalker > Artifact > Enchantment > Instant > Sorcery. Maps to 4 groups.
    - `SECTION_ORDER: CardCategory[]` = `['land', 'creature-planeswalker', 'other-permanent', 'instant-sorcery']`
    - `SECTION_LABELS: Record<CardCategory, string>` = `{ land: 'Lands', 'creature-planeswalker': 'Creatures & Planeswalkers', 'other-permanent': 'Other Permanents', 'instant-sorcery': 'Instants & Sorceries' }`
    - `groupCardsByCategory<T>(cards: T[], getTypeLine: (card: T) => string): Record<CardCategory, T[]>` — groups cards into sections, maintaining order within each group
  - Create `src/utils/card-categories.test.ts` with tests for:
    - Basic types: "Creature — Human", "Instant", "Sorcery", "Land", "Artifact", "Enchantment", "Planeswalker — Chandra"
    - Multi-type: "Artifact Creature — Construct" → creature-planeswalker, "Enchantment Creature — God" → creature-planeswalker
    - DFC: "Creature — Human // Land" → creature-planeswalker (first face), "Land // Creature" → land (first face)
    - Edge cases: "Enchantment Land" → land (Land takes priority), "Tribal Instant — Goblin" → instant-sorcery
    - Unknown type: "" → instant-sorcery (fallback)

  **Must NOT do**:
  - Do not add sub-categories (no separate "Equipment", "Aura", etc.)
  - Do not parse creature subtypes
  - Do not add a "Battle" category (fold into other-permanent if encountered)

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: Pure utility function + tests, no dependencies, small scope
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 1 (with Tasks 1, 3)
  - **Blocks**: Tasks 4, 6, 7, 10
  - **Blocked By**: None (can start immediately)

  **References**:

  **Pattern References**:
  - `src/utils/mana-curve.ts` — existing utility pattern: pure function, exported, tested separately
  - `src/commands/reduce/reduce.service.ts:isLand()` — existing land detection regex (line ~60): `/land/i.test(typeLine)`. Reuse this logic but within the categorization function

  **Test References**:
  - `src/utils/mana-curve.test.ts` — test file pattern to follow

  **External References**:
  - MTG type_line format: `"Legendary Creature — Dragon"`, `"Artifact — Equipment"`, `"Basic Land — Forest"`, DFC: `"Creature — Human // Land"`

  **WHY Each Reference Matters**:
  - `mana-curve.ts` shows the project's pattern for utility functions (pure function, separate test file)
  - `isLand()` shows existing land detection — categorization must be compatible
  - Understanding real type_line strings prevents bugs with multi-type cards

  **Acceptance Criteria**:

  - [ ] `src/utils/card-categories.ts` exists with `categorizeCard`, `groupCardsByCategory`, `SECTION_ORDER`, `SECTION_LABELS`
  - [ ] `bun test src/utils/card-categories` → PASS (≥10 test cases)
  - [ ] Multi-type cards categorized correctly (Artifact Creature → creature-planeswalker)
  - [ ] DFC cards use first face only
  - [ ] Land takes priority over all other types

  **QA Scenarios**:

  ```
  Scenario: Categorization handles all MTG card types correctly
    Tool: Bash (bun test)
    Preconditions: Test file created
    Steps:
      1. bun test src/utils/card-categories --reporter=verbose
      2. Assert: all tests pass, including multi-type and DFC edge cases
    Expected Result: ≥10 tests, 0 failures
    Failure Indicators: Any test failure, especially on multi-type cards
    Evidence: .sisyphus/evidence/task-2-categorization-tests.txt

  Scenario: groupCardsByCategory produces correct sections
    Tool: Bash (bun test)
    Preconditions: Test includes grouping test with mixed card types
    Steps:
      1. bun test src/utils/card-categories --reporter=verbose
      2. Assert: grouping test verifies cards are in correct sections and SECTION_ORDER is respected
    Expected Result: Cards grouped into exactly 4 categories in correct order
    Evidence: .sisyphus/evidence/task-2-grouping-tests.txt
  ```

  **Commit**: YES
  - Message: `feat(utils): add card type categorization utility`
  - Files: `src/utils/card-categories.ts`, `src/utils/card-categories.test.ts`
  - Pre-commit: `bun test src/utils/card-categories`

- [ ] 3. Install mana-font + ManaSymbols component + mana cost parser

  **What to do**:
  - Install `mana-font` in `web/`: `bun add mana-font --cwd web`
  - Import mana-font CSS globally in `web/src/App.tsx` or `web/src/main.tsx`: `import 'mana-font/css/mana.css'`
  - Create `web/src/utils/mana-parser.ts`:
    - `parseManaSymbols(manaCost: string): string[]` — parses `"{2}{W}{U}"` → `["{2}", "{W}", "{U}"]` using regex `/\{[^}]+\}/g`
    - `symbolToManaClass(symbol: string): string` — maps `"{W}"` → `"ms-w"`, `"{2}"` → `"ms-2"`, `"{W/U}"` → `"ms-wu ms-split"`, `"{W/P}"` → `"ms-wp"`, etc.
  - Create `web/src/components/ManaSymbols.tsx`:
    - `ManaSymbols({ manaCost }: { manaCost: string })` — renders mana cost string as mana-font icons
    - `ManaColorPips({ colors }: { colors: string[] })` — renders color identity as mana-font pips (replaces current ColorPips). Maps `"W"` → `ms-w ms-cost`, `"U"` → `ms-u ms-cost`, etc.
  - Verify production build bundles font files correctly: `bun run web:build`

  **Must NOT do**:
  - Do not replace ColorPips usages yet (Task 11 does that)
  - Do not modify any page components
  - Do not add mana symbols to the deck list summary table

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: npm install + small component + utility function, well-documented API (mana-font)
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 1 (with Tasks 1, 2)
  - **Blocks**: Tasks 11, 12
  - **Blocked By**: None (can start immediately)

  **References**:

  **Pattern References**:
  - `web/src/components/ColorPips.tsx` — existing color display component to understand the pattern being replaced
  - `web/src/components/ScryfallTooltip.tsx` — component pattern in this project (functional, Tailwind classes)
  - `web/src/App.tsx` — where global CSS imports go

  **External References**:
  - mana-font docs: https://mana.andrewgioia.com — CSS classes: `ms-w`, `ms-u`, `ms-b`, `ms-r`, `ms-g`, `ms-c`, `ms-0` through `ms-20`, `ms-x`, `ms-cost` (badge styling), `ms-shadow`
  - mana-font npm: `mana-font` package, import as `import 'mana-font/css/mana.css'`

  **WHY Each Reference Matters**:
  - ColorPips shows the current rendering approach (colored circles) — ManaColorPips must be a drop-in replacement with same props interface
  - mana-font docs provide the complete class-to-symbol mapping needed for the parser

  **Acceptance Criteria**:

  - [ ] `mana-font` in `web/package.json` dependencies
  - [ ] `ManaSymbols` component renders mana cost string as icons
  - [ ] `ManaColorPips` component renders color array as mana pips
  - [ ] `parseManaSymbols` correctly parses `"{2}{W}{U}"` → 3 symbols
  - [ ] `bun run web:build` → exit 0 (fonts bundled correctly)
  - [ ] `ls web/dist/assets/` contains mana font files (woff/woff2)

  **QA Scenarios**:

  ```
  Scenario: mana-font CSS is bundled in production build
    Tool: Bash
    Preconditions: mana-font installed, CSS imported
    Steps:
      1. bun run web:build
      2. ls web/dist/assets/ | grep -i mana
      3. Assert: at least one font file (woff or woff2) is present
    Expected Result: Font files in dist/assets/, build exit 0
    Failure Indicators: Build fails, no font files in dist/assets/
    Evidence: .sisyphus/evidence/task-3-mana-font-build.txt

  Scenario: ManaSymbols renders correct icons for a mana cost string
    Tool: Bash (bun test)
    Preconditions: Component and parser exist
    Steps:
      1. bun test web/src/utils/mana-parser --reporter=verbose (if test exists)
      2. Or: verify parseManaSymbols("{2}{W}{U}") returns ["{2}", "{W}", "{U}"] and symbolToManaClass maps correctly
    Expected Result: Parser produces correct CSS classes
    Evidence: .sisyphus/evidence/task-3-mana-parser-tests.txt
  ```

  **Commit**: YES
  - Message: `feat(web): install mana-font + ManaSymbols component + parser`
  - Files: `web/package.json`, `web/src/components/ManaSymbols.tsx`, `web/src/utils/mana-parser.ts`, `web/src/App.tsx`
  - Pre-commit: `bun run web:build`

- [ ] 4. Enrich deck detail API with card metadata + avgCmc

  **What to do**:
  - Add `EnrichedCardEntry` type in `src/api/types.ts`: extends `CardEntry` with `typeLine: string`, `manaCost: string`, `colorIdentity: string[]`, `category: CardCategory`
  - Add `avgCmc: number` field to `ApiDeckDetail`
  - In `src/api/routes/decks.ts` GET `/api/decks/:id` handler:
    - For each card in `deck.cards`, look up `cardLookup.get(card.name)` and merge `typeLine`, `manaCost`, `colorIdentity`
    - Compute `category` using `categorizeCard(typeLine)` from Task 2
    - Fallback for cards not in lookup: `typeLine: "Unknown"`, `manaCost: ""`, `colorIdentity: []`, `category: "instant-sorcery"`
    - Compute `avgCmc`: sum of (manaValue × quantity) / total non-land card count
  - Mirror types in `web/src/api/types.ts`: update `CardEntry` to include optional `typeLine?`, `manaCost?`, `colorIdentity?`, `category?` fields. Add `avgCmc?: number` to `DeckDetail`.
  - Add tests in `src/api/routes/decks.test.ts` for enriched response

  **Must NOT do**:
  - Do not change the DeckSummary (list endpoint) card data — it doesn't include individual cards
  - Do not change the deck file storage format (DeckFile still stores `{name, quantity}`)
  - Do not add new endpoints

  **Recommended Agent Profile**:
  - **Category**: `unspecified-high`
    - Reason: API changes touching types across frontend/backend boundary + joins with CardLookup
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 2 (with Task 5)
  - **Blocks**: Tasks 6, 7, 8, 9, 10, 13, 14
  - **Blocked By**: Tasks 1, 2

  **References**:

  **Pattern References**:
  - `src/api/routes/decks.ts:41-56` — current GET `/api/decks/:id` handler: loads deck, computes mana curve, returns ApiDeckDetail. Add enrichment here.
  - `src/utils/mana-curve.ts:8-23` — `computeManaCurve()`: pattern for iterating cards × cardLookup. Follow same pattern for enrichment.

  **API/Type References**:
  - `src/api/types.ts:21-37` — `ApiDeckDetail` interface to extend
  - `web/src/api/types.ts` — frontend mirror types to update
  - `src/types/deck.ts:1-5` — `CardEntry { name, quantity }` — do NOT modify this
  - `src/utils/card-categories.ts` — `categorizeCard()` from Task 2

  **Test References**:
  - `src/api/routes/decks.test.ts` — existing test patterns for deck routes

  **WHY Each Reference Matters**:
  - The GET handler is where CardLookup join happens — this is the single enrichment point
  - `computeManaCurve()` shows the existing cardLookup iteration pattern
  - Frontend types must mirror backend types for TypeScript safety

  **Acceptance Criteria**:

  - [ ] `curl localhost:3000/api/decks/:id | jq '.cards[0]'` includes `typeLine`, `manaCost`, `colorIdentity`, `category`
  - [ ] `curl localhost:3000/api/decks/:id | jq '.avgCmc'` returns a number > 0
  - [ ] Cards not in lookup get fallback values (no crash)
  - [ ] `bun test src/api/routes/decks` → PASS
  - [ ] `bun --cwd web tsc --noEmit` → exit 0

  **QA Scenarios**:

  ```
  Scenario: Deck detail API returns enriched card data
    Tool: Bash (curl)
    Preconditions: Server running with regenerated cache (Task 1 completed)
    Steps:
      1. DECK_ID=$(curl -s http://localhost:3000/api/decks | jq -r '.[0].id')
      2. curl -s http://localhost:3000/api/decks/$DECK_ID | jq '.cards[0]'
      3. Assert: response includes "typeLine", "manaCost", "colorIdentity", "category" fields
      4. curl -s http://localhost:3000/api/decks/$DECK_ID | jq '.avgCmc'
      5. Assert: returns a number > 0
    Expected Result: Each card has metadata fields, avgCmc is a positive number
    Failure Indicators: Missing fields, avgCmc is 0 or null, 500 error
    Evidence: .sisyphus/evidence/task-4-enriched-api.json

  Scenario: Cards not in lookup don't crash the API
    Tool: Bash (curl)
    Preconditions: Server running
    Steps:
      1. bun test src/api/routes/decks --reporter=verbose
      2. Assert: test for unknown card name returns fallback values
    Expected Result: Fallback typeLine="Unknown", manaCost="", category="instant-sorcery"
    Evidence: .sisyphus/evidence/task-4-fallback-handling.txt
  ```

  **Commit**: YES
  - Message: `feat(api): enrich deck detail with card metadata + avgCmc`
  - Files: `src/api/routes/decks.ts`, `src/api/types.ts`, `web/src/api/types.ts`, `src/api/routes/decks.test.ts`
  - Pre-commit: `bun test src/api/routes/decks`

- [ ] 5. Real deck colors from card colorIdentity + deck list API update

  **What to do**:
  - In `src/commands/list/list.service.ts`, replace `inferColorsFromArchetype(deck.name)` with actual computation:
    - For each card in deck, look up `cardLookup.get(card.name)?.colorIdentity`
    - Union all unique colors into a single `string[]` (e.g., `["U", "R"]`)
    - Use standard WUBRG order for consistency
  - Keep `inferColorsFromArchetype()` in `src/utils/colors.ts` as fallback if no card data available, but prefer computed colors
  - Update `src/commands/list/list.service.ts` tests if they exist
  - Also fix `DeckDetailPage.tsx` line 165: it currently passes `colors={[]}` hardcoded. After Task 4 enriches the API, compute colors from `deck.cards[].colorIdentity` union on the frontend, or add `colors` to the detail API response too.

  **Must NOT do**:
  - Do not remove `inferColorsFromArchetype()` entirely (keep as fallback)
  - Do not change the DeckSummary API shape (just update the colors value)

  **Recommended Agent Profile**:
  - **Category**: `unspecified-high`
    - Reason: Touches backend service + frontend display logic, needs CardLookup access
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 2 (with Task 4)
  - **Blocks**: Tasks 11, 12, 14
  - **Blocked By**: Task 1

  **References**:

  **Pattern References**:
  - `src/commands/list/list.service.ts:48` — current `colors: inferColorsFromArchetype(deck.name)` line to replace
  - `src/utils/colors.ts` — `inferColorsFromArchetype()` function (pattern matching guilds/shards)
  - `web/src/pages/DeckDetailPage.tsx:165` — hardcoded `colors={[]}` to fix

  **API/Type References**:
  - `src/api/types.ts:5-19` — `ApiDeckSummary` with `colors: string[]`
  - `src/scryfall/scryfall.service.ts:13-19` — `CardData.colorIdentity: string[]`

  **WHY Each Reference Matters**:
  - `list.service.ts:48` is the SINGLE place colors are computed for the deck list — fix here propagates to all list views
  - The hardcoded `colors={[]}` in DeckDetailPage means detail view NEVER shows colors — must fix

  **Acceptance Criteria**:

  - [ ] `curl localhost:3000/api/decks | jq '.[] | select(.name | test("Burn|Affinity|Tron")) | {name, colors}'` → non-empty colors arrays
  - [ ] Colors are in WUBRG order
  - [ ] Decks with no matching cards in lookup fall back to `inferColorsFromArchetype()`
  - [ ] `bun test` → PASS (all tests)

  **QA Scenarios**:

  ```
  Scenario: Deck list shows real colors computed from card data
    Tool: Bash (curl)
    Preconditions: Server running with regenerated cache
    Steps:
      1. curl -s http://localhost:3000/api/decks | jq '[.[] | {name, colors}] | .[0:5]'
      2. Assert: at least 3 of 5 decks have non-empty colors arrays
      3. Assert: colors contain valid values from ["W", "U", "B", "R", "G"]
    Expected Result: Real color arrays like ["U","R"] instead of empty []
    Failure Indicators: All colors are empty, or contain invalid values
    Evidence: .sisyphus/evidence/task-5-real-colors.json

  Scenario: Non-guild-named deck gets correct colors
    Tool: Bash (curl)
    Preconditions: Server running, a deck named "Burn" or similar exists
    Steps:
      1. curl -s http://localhost:3000/api/decks | jq '.[] | select(.colors | length > 0) | select(.name | test("guild|izzet|azorius|dimir") | not) | {name, colors}' | head -3
      2. Assert: at least one result — proves color isn't just from name matching
    Expected Result: Decks with non-guild names have computed colors
    Evidence: .sisyphus/evidence/task-5-non-guild-colors.json
  ```

  **Commit**: YES
  - Message: `fix(api): compute deck colors from card colorIdentity`
  - Files: `src/commands/list/list.service.ts`, `web/src/pages/DeckDetailPage.tsx`
  - Pre-commit: `bun test`

- [ ] 6. Section grouping in deck detail list view (vue colonne ventilée)

  **What to do**:
  - In `DeckDetailPage.tsx`, replace flat alphabetical card list with section-grouped display
  - Use `groupCardsByCategory()` from Task 2 (import shared util) and `SECTION_ORDER` / `SECTION_LABELS`
  - Group the enriched cards (from Task 4) by their `category` field
  - Render sections in order: Lands → Creatures & Planeswalkers → Other Permanents → Instants & Sorceries
  - Each section has a header with the section label
  - Cards within each section sorted alphabetically by name
  - The 40-card overlay (excluded/reduced/included styling) must still work within sections
  - Keep the existing card rendering (ScryfallTooltip, quantity, card name) — just reorganize into sections

  **Must NOT do**:
  - Do not create the grid/image view (Task 13)
  - Do not add section counts yet (Task 7)
  - Do not change the edit mode behavior

  **Recommended Agent Profile**:
  - **Category**: `visual-engineering`
    - Reason: UI restructuring with visual layout changes in React + Tailwind
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 3 (with Tasks 7–12)
  - **Blocks**: Task 13
  - **Blocked By**: Tasks 4, 2

  **References**:

  **Pattern References**:
  - `web/src/pages/DeckDetailPage.tsx:100-180` — current card list rendering (flat alphabetical). Restructure this into sections.
  - `src/utils/card-categories.ts` — `groupCardsByCategory()`, `SECTION_ORDER`, `SECTION_LABELS` from Task 2

  **API/Type References**:
  - `web/src/api/types.ts` — enriched `CardEntry` with `category` field (from Task 4)

  **WHY Each Reference Matters**:
  - DeckDetailPage card list section is the exact code to restructure
  - groupCardsByCategory provides the grouping logic — just call it with the enriched cards

  **Acceptance Criteria**:

  - [ ] Cards grouped by 4 sections in DeckDetailPage
  - [ ] Sections ordered: Lands first, then Creatures/PWs, Other Permanents, Instants/Sorceries
  - [ ] 40-card overlay still works within sections
  - [ ] `bun --cwd web tsc --noEmit` → exit 0

  **QA Scenarios**:

  ```
  Scenario: Deck detail shows cards grouped by type section
    Tool: Playwright (playwright skill)
    Preconditions: Server running, web dev server running (bun run web:dev)
    Steps:
      1. Navigate to http://localhost:5173/deck/<a-known-deck-id>
      2. Assert: page contains text "Lands" as a section header
      3. Assert: page contains text "Creatures & Planeswalkers" as a section header
      4. Assert: "Lands" section appears before "Creatures & Planeswalkers" in DOM order
      5. Screenshot the full page
    Expected Result: Cards visually grouped under 4 section headers, Lands first
    Failure Indicators: Flat alphabetical list, missing section headers, wrong order
    Evidence: .sisyphus/evidence/task-6-section-grouping.png

  Scenario: 40-card overlay works within sections
    Tool: Playwright (playwright skill)
    Preconditions: A deck with reducedCards exists
    Steps:
      1. Navigate to deck detail page
      2. Toggle 40-card overlay on
      3. Assert: cards have visual differentiation (strikethrough for excluded, green border for included)
      4. Screenshot
    Expected Result: Overlay styling applies correctly within section groups
    Evidence: .sisyphus/evidence/task-6-overlay-sections.png
  ```

  **Commit**: YES
  - Message: `feat(web): add section grouping to deck detail list view`
  - Files: `web/src/pages/DeckDetailPage.tsx`
  - Pre-commit: `bun --cwd web tsc --noEmit`

- [ ] 7. Section card counts in headers

  **What to do**:
  - In `DeckDetailPage.tsx`, update section headers to show card count: `"Creatures & Planeswalkers (24)"` 
  - Count = sum of `quantity` for all cards in the section
  - Apply in both list view (Task 6) and grid view (Task 13 — add count to section headers there too)
  - For now, just update the list view section headers from Task 6

  **Must NOT do**:
  - Do not make counts clickable or filterable
  - Do not add percentages

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: Simple string interpolation in existing section headers
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 3 (with Tasks 6, 8–12)
  - **Blocks**: None
  - **Blocked By**: Tasks 4, 2

  **References**:

  **Pattern References**:
  - `web/src/pages/DeckDetailPage.tsx` — section headers from Task 6

  **Acceptance Criteria**:

  - [ ] Section headers show card count: "Lands (22)"
  - [ ] Count reflects sum of quantities (not unique cards)
  - [ ] `bun --cwd web tsc --noEmit` → exit 0

  **QA Scenarios**:

  ```
  Scenario: Section headers include card counts
    Tool: Playwright (playwright skill)
    Preconditions: Server + web dev server running
    Steps:
      1. Navigate to http://localhost:5173/deck/<deck-id>
      2. Assert: text matching pattern "Lands (\\d+)" exists on page
      3. Assert: text matching pattern "Creatures & Planeswalkers (\\d+)" exists
      4. Assert: counts are > 0
    Expected Result: Each section header shows (N) where N is the sum of card quantities
    Failure Indicators: No counts, counts show 0, counts show unique card count instead of quantity sum
    Evidence: .sisyphus/evidence/task-7-section-counts.png
  ```

  **Commit**: YES (groups with Task 6)
  - Message: `feat(web): add section card counts to headers`
  - Files: `web/src/pages/DeckDetailPage.tsx`
  - Pre-commit: `bun --cwd web tsc --noEmit`

- [ ] 8. Average CMC display next to mana curve

  **What to do**:
  - In `DeckDetailPage.tsx` or `ManaCurveChart.tsx`, display the `avgCmc` value from the enriched API response (Task 4)
  - Format: "Avg CMC: 2.4" (one decimal) displayed above or below the mana curve chart
  - Style with Tailwind to match existing chart styling

  **Must NOT do**:
  - Do not compute avgCmc on frontend — use the backend value
  - Do not add median, mode, or distribution statistics

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: Single text display of an existing API value
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 3 (with Tasks 6, 7, 9–12)
  - **Blocks**: None
  - **Blocked By**: Task 4

  **References**:

  **Pattern References**:
  - `web/src/components/ManaCurveChart.tsx` — mana curve component to add avgCmc display near
  - `web/src/pages/DeckDetailPage.tsx:334` — where ManaCurveChart is rendered

  **Acceptance Criteria**:

  - [ ] "Avg CMC: X.X" displayed near the mana curve chart
  - [ ] Value matches backend `avgCmc` field
  - [ ] `bun --cwd web tsc --noEmit` → exit 0

  **QA Scenarios**:

  ```
  Scenario: Average CMC is displayed next to mana curve
    Tool: Playwright (playwright skill)
    Preconditions: Server + web dev server running
    Steps:
      1. Navigate to http://localhost:5173/deck/<deck-id>
      2. Assert: text matching "Avg CMC:" is visible on page
      3. Assert: the number after "Avg CMC:" is > 0 and < 10
    Expected Result: "Avg CMC: 2.4" (or similar) displayed near the bar chart
    Failure Indicators: Missing text, value is 0.0, value is NaN
    Evidence: .sisyphus/evidence/task-8-avg-cmc.png
  ```

  **Commit**: YES
  - Message: `feat(web): display average CMC next to mana curve`
  - Files: `web/src/pages/DeckDetailPage.tsx` or `web/src/components/ManaCurveChart.tsx`
  - Pre-commit: `bun --cwd web tsc --noEmit`

- [ ] 9. Card search filter in deck detail

  **What to do**:
  - Add a search input at the top of the card list in `DeckDetailPage.tsx`
  - Client-side filter: `card.name.toLowerCase().includes(query.toLowerCase())`
  - Debounce input (300ms, matching existing pattern in DeckListPage)
  - When filter is active, only show matching cards within their sections
  - Show "No matching cards" if filter yields zero results
  - Clear button (X) to reset filter

  **Must NOT do**:
  - No fuzzy search
  - No search by type, text, or mana cost — name only
  - No server-side filtering

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: Simple client-side text filter, existing debounce pattern in codebase
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 3 (with Tasks 6–8, 10–12)
  - **Blocks**: None
  - **Blocked By**: Task 4

  **References**:

  **Pattern References**:
  - `web/src/pages/DeckListPage.tsx` — existing search input with 300ms debounce (reuse pattern)
  - `web/src/pages/DeckDetailPage.tsx` — card list rendering to add filter to

  **Acceptance Criteria**:

  - [ ] Search input visible on deck detail page
  - [ ] Typing filters cards by name (case-insensitive substring)
  - [ ] Clear button resets filter
  - [ ] Sections with no matching cards are hidden
  - [ ] `bun --cwd web tsc --noEmit` → exit 0

  **QA Scenarios**:

  ```
  Scenario: Search filters cards by name within deck detail
    Tool: Playwright (playwright skill)
    Preconditions: Server + web dev server running
    Steps:
      1. Navigate to http://localhost:5173/deck/<deck-id>
      2. Find search input, type "bolt"
      3. Wait 500ms for debounce
      4. Assert: only cards containing "bolt" (case-insensitive) are visible
      5. Click clear button (X)
      6. Assert: all cards visible again
    Expected Result: Filter reduces visible cards, clear restores all
    Failure Indicators: No search input, filter doesn't work, cards don't restore on clear
    Evidence: .sisyphus/evidence/task-9-card-search.png
  ```

  **Commit**: YES
  - Message: `feat(web): add card search filter to deck detail`
  - Files: `web/src/pages/DeckDetailPage.tsx`
  - Pre-commit: `bun --cwd web tsc --noEmit`

- [ ] 10. Categorized clipboard copy

  **What to do**:
  - In `DeckDetailPage.tsx`, modify the existing copy-to-clipboard function
  - Instead of flat alphabetical list, output categorized format:
    ```
    // Lands (22)
    4 Forest
    4 Mountain
    ...

    // Creatures & Planeswalkers (20)
    4 Llanowar Elves
    ...

    // Other Permanents (4)
    2 Rancor
    ...

    // Instants & Sorceries (14)
    4 Lightning Bolt
    ...
    ```
  - Use `SECTION_ORDER`, `SECTION_LABELS`, and `groupCardsByCategory()` from Task 2
  - Cards within each section sorted alphabetically
  - Keep the existing copy button UI and toast/notification

  **Must NOT do**:
  - Do not add multiple export format options
  - Do not change the copy button location or appearance

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: String formatting change in existing copy function
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 3 (with Tasks 6–9, 11–12)
  - **Blocks**: None
  - **Blocked By**: Tasks 4, 2

  **References**:

  **Pattern References**:
  - `web/src/pages/DeckDetailPage.tsx` — existing clipboard copy function (search for `navigator.clipboard` or `copyToClipboard`)
  - `src/utils/card-categories.ts` — `groupCardsByCategory()`, `SECTION_ORDER`, `SECTION_LABELS`

  **Acceptance Criteria**:

  - [ ] Copied text includes section headers as comments (// Lands, // Creatures...)
  - [ ] Sections ordered: Lands first
  - [ ] Cards sorted alphabetically within sections
  - [ ] Section headers include counts
  - [ ] `bun --cwd web tsc --noEmit` → exit 0

  **QA Scenarios**:

  ```
  Scenario: Clipboard copy produces categorized decklist
    Tool: Playwright (playwright skill)
    Preconditions: Server + web dev server running
    Steps:
      1. Navigate to http://localhost:5173/deck/<deck-id>
      2. Click the copy-to-clipboard button
      3. Read clipboard content via page.evaluate(() => navigator.clipboard.readText())
      4. Assert: clipboard text contains "// Lands"
      5. Assert: clipboard text contains "// Creatures & Planeswalkers"
      6. Assert: "// Lands" appears before "// Creatures" in the text
    Expected Result: Categorized decklist with section comments and correct order
    Failure Indicators: Flat alphabetical list, missing sections, wrong order
    Evidence: .sisyphus/evidence/task-10-categorized-copy.txt
  ```

  **Commit**: YES
  - Message: `feat(web): categorized section comments in clipboard copy`
  - Files: `web/src/pages/DeckDetailPage.tsx`
  - Pre-commit: `bun --cwd web tsc --noEmit`

- [ ] 11. Replace ColorPips with ManaSymbols (mana-font)

  **What to do**:
  - Replace all usages of `<ColorPips colors={...} />` with `<ManaColorPips colors={...} />` from Task 3
  - Files to update:
    - `web/src/pages/DeckListPage.tsx` — deck list table color column
    - `web/src/pages/DeckDetailPage.tsx` — deck detail header
  - Remove or deprecate `web/src/components/ColorPips.tsx` (delete if no other usages)
  - Ensure mana-font icons render correctly in both light and dark mode
  - Color pips should use `ms-cost` class for the circular badge styling

  **Must NOT do**:
  - Do not add per-card mana cost rendering in the deck list summary table
  - Do not modify ManaSymbols component (already built in Task 3)

  **Recommended Agent Profile**:
  - **Category**: `visual-engineering`
    - Reason: Visual replacement affecting multiple pages, dark/light mode considerations
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 3 (with Tasks 6–10, 12)
  - **Blocks**: None
  - **Blocked By**: Tasks 3, 5

  **References**:

  **Pattern References**:
  - `web/src/components/ColorPips.tsx` — current component to replace (check all import sites)
  - `web/src/components/ManaSymbols.tsx` — replacement component from Task 3
  - `web/src/pages/DeckListPage.tsx` — uses ColorPips in table rows
  - `web/src/pages/DeckDetailPage.tsx` — uses ColorPips in header

  **Acceptance Criteria**:

  - [ ] No imports of `ColorPips` remain in codebase
  - [ ] ManaColorPips renders W/U/B/R/G as mana-font icons
  - [ ] Icons visible in both light and dark mode
  - [ ] `bun run web:build` → exit 0

  **QA Scenarios**:

  ```
  Scenario: Mana-font icons replace colored circles in deck list
    Tool: Playwright (playwright skill)
    Preconditions: Server + web dev server running
    Steps:
      1. Navigate to http://localhost:5173/
      2. Assert: at least one element with class containing "ms-" exists in the deck list table
      3. Assert: no elements with the old ColorPips styling (tiny colored circles)
      4. Screenshot the deck list
    Expected Result: Official MTG mana symbols rendered via mana-font
    Failure Indicators: Old colored circles still visible, mana-font icons missing/broken
    Evidence: .sisyphus/evidence/task-11-mana-font-icons.png

  Scenario: Mana icons work in dark mode
    Tool: Playwright (playwright skill)
    Preconditions: Same as above
    Steps:
      1. Navigate to http://localhost:5173/
      2. Toggle dark mode (click dark mode button)
      3. Assert: mana-font icons still visible and readable
      4. Screenshot
    Expected Result: Icons contrast correctly against dark background
    Evidence: .sisyphus/evidence/task-11-mana-font-dark.png
  ```

  **Commit**: YES
  - Message: `feat(web): replace ColorPips with ManaSymbols`
  - Files: `web/src/pages/DeckListPage.tsx`, `web/src/pages/DeckDetailPage.tsx`, `web/src/components/ColorPips.tsx` (delete)
  - Pre-commit: `bun run web:build`

- [ ] 12. Deck list filters — format dropdown + color buttons

  **What to do**:
  - In `DeckListPage.tsx`, add filter controls above the deck table:
    - **Format dropdown**: `<select>` with options derived from available formats in the deck list data. Include "All Formats" default option. Use existing `?format=X` API parameter.
    - **Color filter buttons**: 5 toggle buttons (W/U/B/R/G) rendered with mana-font icons (`ManaColorPips`). Multiple can be active. Inclusive filter: show decks that contain ANY of the selected colors. Client-side filter on `deck.colors` array.
  - Filter logic: format filter is server-side (API param), color filter is client-side (post-fetch)
  - Active filters should be visually indicated (highlighted buttons, selected dropdown)
  - Show result count: "Showing X of Y decks"

  **Must NOT do**:
  - Do not add a new backend endpoint for color filtering
  - Do not add tier, category, or pedagogical filters (unless already exists in UI)

  **Recommended Agent Profile**:
  - **Category**: `visual-engineering`
    - Reason: New filter UI with interactive toggle buttons, visual state management
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 3 (with Tasks 6–11)
  - **Blocks**: None
  - **Blocked By**: Tasks 3, 5

  **References**:

  **Pattern References**:
  - `web/src/pages/DeckListPage.tsx` — existing search input and sorting controls. Add filters in same area.
  - `web/src/api/client.ts` — `fetchDecks(filters?)` already supports `?format=X` parameter
  - `web/src/components/ManaSymbols.tsx` — ManaColorPips for color filter buttons

  **API/Type References**:
  - `web/src/api/types.ts` — `DeckSummary.colors: string[]` for client-side color filtering
  - `web/src/api/client.ts` — `fetchDecks` function signature to verify filter params

  **Acceptance Criteria**:

  - [ ] Format dropdown with "All Formats" default + available formats
  - [ ] 5 color toggle buttons (W/U/B/R/G) with mana-font icons
  - [ ] Format filter sends API param, color filter is client-side
  - [ ] Result count displayed: "Showing X of Y decks"
  - [ ] `bun --cwd web tsc --noEmit` → exit 0

  **QA Scenarios**:

  ```
  Scenario: Format filter reduces deck list
    Tool: Playwright (playwright skill)
    Preconditions: Server + web dev server running, decks exist in multiple formats
    Steps:
      1. Navigate to http://localhost:5173/
      2. Count initial deck rows → N
      3. Select a specific format from dropdown (e.g., "standard")
      4. Wait for list to update
      5. Count deck rows → M
      6. Assert: M ≤ N
      7. Assert: all visible decks show the selected format
    Expected Result: Filtered deck list shows only decks of selected format
    Failure Indicators: List doesn't change, shows wrong format, errors
    Evidence: .sisyphus/evidence/task-12-format-filter.png

  Scenario: Color filter shows decks containing selected color
    Tool: Playwright (playwright skill)
    Preconditions: Same as above
    Steps:
      1. Navigate to http://localhost:5173/
      2. Click the Red (R) color filter button
      3. Assert: button shows active/selected state
      4. Assert: all visible decks have red in their colors
      5. Click Red again to deselect
      6. Assert: all decks visible again
    Expected Result: Toggle filtering by color, inclusive ("contains red")
    Evidence: .sisyphus/evidence/task-12-color-filter.png
  ```

  **Commit**: YES
  - Message: `feat(web): add format + color filters to deck list`
  - Files: `web/src/pages/DeckListPage.tsx`
  - Pre-commit: `bun --cwd web tsc --noEmit`

- [ ] 13. Card image grid view by type section (vue grille)

  **What to do**:
  - Add a view toggle in `DeckDetailPage.tsx`: "List" (current) | "Grid" (new). Default to "List".
  - Create the grid view component (inline in DeckDetailPage or separate component):
    - Group cards by category using same sections as list view (Task 6)
    - Each section: header with label + count, then a CSS grid of card images
    - Card images: use Scryfall image URL pattern `https://api.scryfall.com/cards/named?exact=${encodeURIComponent(name)}&format=image&version=normal`
    - Add `loading="lazy"` on all `<img>` tags for performance
    - If card quantity > 1, show a quantity badge on the card image (e.g., "×4" overlay in corner)
    - Section order: Lands → Creatures/PWs → Other Permanents → Instants/Sorceries
  - Grid layout: responsive CSS grid with `grid-template-columns: repeat(auto-fill, minmax(150px, 1fr))`
  - ScryfallTooltip NOT needed in grid view (images are already visible)
  - The 40-card overlay should still work: excluded cards dimmed/greyed out, included cards with green border
  - The search filter (Task 9) should also apply to grid view

  **Must NOT do**:
  - No drag-and-drop
  - No card detail modal or zoom
  - No flip animation for DFC
  - No server-side image proxy

  **Recommended Agent Profile**:
  - **Category**: `visual-engineering`
    - Reason: Complex visual component with CSS grid, lazy loading, responsive layout, overlay integration
  - **Skills**: [`playwright`]
    - `playwright`: Needed for visual QA of the grid layout and image loading

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 4 (with Task 14)
  - **Blocks**: None
  - **Blocked By**: Task 6

  **References**:

  **Pattern References**:
  - `web/src/pages/DeckDetailPage.tsx` — list view sections from Task 6 to mirror in grid view
  - `web/src/components/ScryfallTooltip.tsx` — Scryfall image URL pattern: `https://api.scryfall.com/cards/named?exact=${name}&format=image&version=normal`
  - `web/src/pages/DeckDetailPage.tsx:100-180` — 40-card overlay rendering logic (dimmed/green border) to replicate on grid images

  **Acceptance Criteria**:

  - [ ] View toggle "List" | "Grid" visible on deck detail page
  - [ ] Grid view shows card images grouped by 4 sections
  - [ ] Sections ordered: Lands first
  - [ ] Quantity badge shown for cards with quantity > 1
  - [ ] Images use `loading="lazy"`
  - [ ] Grid is responsive (auto-fill columns)
  - [ ] Search filter applies to grid view
  - [ ] 40-card overlay works (dimmed excluded, green included)
  - [ ] `bun run web:build` → exit 0

  **QA Scenarios**:

  ```
  Scenario: Grid view displays card images grouped by section
    Tool: Playwright (playwright skill)
    Preconditions: Server + web dev server running
    Steps:
      1. Navigate to http://localhost:5173/deck/<deck-id>
      2. Click "Grid" view toggle
      3. Assert: images are visible (at least 5 <img> tags with src containing "api.scryfall.com")
      4. Assert: section headers "Lands", "Creatures & Planeswalkers" visible
      5. Assert: "Lands" section appears first
      6. Screenshot the grid view
    Expected Result: Card images in a grid layout, grouped by type section
    Failure Indicators: No images load, flat layout without sections, images 404
    Evidence: .sisyphus/evidence/task-13-grid-view.png

  Scenario: Quantity badge shows on multi-copy cards
    Tool: Playwright (playwright skill)
    Preconditions: Grid view active on a deck with 4x copies of cards
    Steps:
      1. Navigate to grid view of a deck
      2. Assert: at least one element showing "×4" or "x4" badge overlay
      3. Screenshot a specific card with quantity badge
    Expected Result: Badge visible in corner of card image for quantity > 1
    Evidence: .sisyphus/evidence/task-13-quantity-badge.png

  Scenario: Grid view is responsive
    Tool: Playwright (playwright skill)
    Preconditions: Grid view active
    Steps:
      1. Set viewport to 1200px wide, screenshot
      2. Set viewport to 768px wide, screenshot
      3. Assert: grid columns adjust (fewer columns at smaller width)
    Expected Result: Grid wraps to fewer columns on narrow viewport
    Evidence: .sisyphus/evidence/task-13-grid-responsive-wide.png, .sisyphus/evidence/task-13-grid-responsive-narrow.png
  ```

  **Commit**: YES
  - Message: `feat(web): add card image grid view by type section`
  - Files: `web/src/pages/DeckDetailPage.tsx` (or new grid component)
  - Pre-commit: `bun run web:build`

- [ ] 14. PDF export with embedded card images + clickable source hyperlink

  **What to do**:
  - In `src/api/routes/pdf.ts`, enhance the PDF generation:
  - **Card images by section**: 
    - Group cards using `categorizeCard()` from Task 2
    - For each section, add a section header text
    - Fetch card images from Scryfall: `https://api.scryfall.com/cards/named?exact=${name}&format=image&version=small` (use `small` for PDF — smaller file, faster)
    - Embed images using `pdf-lib`'s `embedJpg()` or `embedPng()` (Scryfall returns JPG for `small` version)
    - Layout: grid of card images within each section (4-5 per row, scale to fit page width)
    - Add 50-100ms delay between Scryfall image requests (rate limit compliance)
    - Handle fetch errors gracefully: if image fails, show card name as text instead
  - **Clickable source hyperlink**:
    - Replace raw URL with clickable text. Use `pdf-lib`'s annotation API to add a link annotation
    - Display as: "Source: [deck source name]" with the URL as a clickable hyperlink underneath or as a link on the text
  - **Performance**: total PDF generation should complete within 30 seconds for a 60-card deck

  **Must NOT do**:
  - Do not use mana-font in PDF (it's CSS-based, doesn't work in pdf-lib)
  - Do not add mana cost text per card in PDF
  - Do not cache Scryfall images server-side

  **Recommended Agent Profile**:
  - **Category**: `deep`
    - Reason: Complex PDF generation with async image fetching, rate limiting, layout calculation, and pdf-lib API for hyperlinks
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 4 (with Task 13)
  - **Blocks**: None
  - **Blocked By**: Tasks 2, 4, 5

  **References**:

  **Pattern References**:
  - `src/api/routes/pdf.ts` — current PDF generation logic. Extend this, don't replace.
  - `src/utils/card-categories.ts` — `categorizeCard()`, `SECTION_ORDER`, `SECTION_LABELS` for grouping

  **API/Type References**:
  - `pdf-lib` API: `PDFDocument.create()`, `embedJpg()`, `embedPng()`, `page.drawImage()`, `page.drawText()`
  - Scryfall image: `https://api.scryfall.com/cards/named?exact=${name}&format=image&version=small` (returns redirect to image)

  **External References**:
  - pdf-lib docs for link annotations: `createLinkAnnotation()` or manual annotation objects
  - Scryfall API: 50-100ms delay between requests, `User-Agent` + `Accept` headers required

  **WHY Each Reference Matters**:
  - Current pdf.ts is the base to extend — understand existing layout before adding images
  - pdf-lib embedding API is critical — must handle both JPG and potential PNG responses from Scryfall
  - Rate limiting is mandatory to avoid Scryfall bans

  **Acceptance Criteria**:

  - [ ] PDF contains card images grouped by section with headers
  - [ ] Source URL rendered as clickable hyperlink text (not raw URL)
  - [ ] PDF generation completes within 30s for 60-card deck
  - [ ] Failed image fetches fall back to text
  - [ ] `bun test src/api/routes/pdf` → PASS
  - [ ] Generated PDF is valid (can be opened in a PDF reader)

  **QA Scenarios**:

  ```
  Scenario: PDF contains embedded card images by section
    Tool: Bash (curl)
    Preconditions: Server running
    Steps:
      1. DECK_ID=$(curl -s http://localhost:3000/api/decks | jq -r '.[0].id')
      2. time curl -s -X POST http://localhost:3000/api/pdf -H 'Content-Type: application/json' -d "{\"deckIds\":[\"$DECK_ID\"],\"version\":\"60\"}" -o /tmp/test-images.pdf
      3. Assert: curl exit 0, file size > 100KB (images embedded)
      4. Assert: generation time < 30 seconds
      5. file /tmp/test-images.pdf → should report "PDF document"
    Expected Result: Valid PDF with embedded images, generated within timeout
    Failure Indicators: Empty PDF, tiny file size (<10KB = no images), timeout > 30s, curl error
    Evidence: .sisyphus/evidence/task-14-pdf-with-images.pdf

  Scenario: PDF has clickable source hyperlink
    Tool: Bash
    Preconditions: PDF generated from previous scenario
    Steps:
      1. strings /tmp/test-images.pdf | grep -i "source"
      2. strings /tmp/test-images.pdf | grep "http"
      3. Assert: contains "Source" text and a URL reference (annotation)
    Expected Result: PDF contains source link as annotation, not as raw URL text
    Evidence: .sisyphus/evidence/task-14-pdf-hyperlink-check.txt
  ```

  **Commit**: YES
  - Message: `feat(api): PDF export with card images + clickable source link`
  - Files: `src/api/routes/pdf.ts`, `src/api/routes/pdf.test.ts`
  - Pre-commit: `bun test src/api/routes/pdf`

---

## Final Verification Wave

- [ ] F1. **Plan Compliance Audit** — `oracle`
  Read the plan end-to-end. For each "Must Have": verify implementation exists (read file, curl endpoint, run command). For each "Must NOT Have": search codebase for forbidden patterns — reject with file:line if found. Check evidence files exist in `.sisyphus/evidence/`. Compare deliverables against plan.
  Output: `Must Have [N/N] | Must NOT Have [N/N] | Tasks [N/N] | VERDICT: APPROVE/REJECT`

- [ ] F2. **Code Quality Review** — `unspecified-high`
  Run `bun run typecheck` + `bun --cwd web tsc --noEmit` + `bun test` + `bun run web:build`. Review all changed files for: `as any`/`@ts-ignore`, empty catches, console.log in prod, commented-out code, unused imports. Check AI slop: excessive comments, over-abstraction, generic names.
  Output: `Build [PASS/FAIL] | Typecheck [PASS/FAIL] | Tests [N pass/N fail] | Files [N clean/N issues] | VERDICT`

- [ ] F3. **Real Manual QA** — `unspecified-high` (+ `playwright` skill)
  Start server (`bun run server`). Execute EVERY QA scenario from EVERY task. Test cross-feature integration: grid view + section counts + mana-font all work together. Test edge cases: empty deck, colorless deck, split cards, cards not in lookup. Save evidence to `.sisyphus/evidence/final-qa/`.
  Output: `Scenarios [N/N pass] | Integration [N/N] | Edge Cases [N tested] | VERDICT`

- [ ] F4. **Scope Fidelity Check** — `deep`
  For each task: read "What to do", read actual diff. Verify 1:1 — everything in spec was built, nothing beyond spec. Check "Must NOT Have" compliance. Detect cross-task contamination. Flag unaccounted changes.
  Output: `Tasks [N/N compliant] | Contamination [CLEAN/N issues] | Unaccounted [CLEAN/N files] | VERDICT`

---

## Commit Strategy

| Order | Message | Files | Pre-commit |
|-------|---------|-------|------------|
| 1 | `fix(scryfall): read cmc field instead of mana_value + add manaCost string` | `src/scryfall/scryfall.service.ts`, `src/scryfall/scryfall.test.ts`, fixture files | `bun test src/scryfall/` |
| 2 | `feat(utils): add card type categorization utility` | `src/utils/card-categories.ts`, `src/utils/card-categories.test.ts` | `bun test src/utils/card-categories` |
| 3 | `feat(web): install mana-font + ManaSymbols component` | `web/package.json`, `web/src/components/ManaSymbols.tsx`, CSS import | `bun run web:build` |
| 4 | `feat(api): enrich deck detail with card metadata + avgCmc` | `src/api/routes/decks.ts`, `src/api/types.ts`, `web/src/api/types.ts` | `bun test src/api/` |
| 5 | `fix(api): compute deck colors from card colorIdentity` | `src/commands/list/list.service.ts`, `src/utils/colors.ts` | `bun test` |
| 6 | `feat(web): add section grouping to deck detail list view` | `web/src/pages/DeckDetailPage.tsx` | `bun --cwd web tsc --noEmit` |
| 7 | `feat(web): add section card counts to headers` | `web/src/pages/DeckDetailPage.tsx` | `bun --cwd web tsc --noEmit` |
| 8 | `feat(web): display average CMC next to mana curve` | `web/src/components/ManaCurveChart.tsx` or `DeckDetailPage.tsx` | `bun --cwd web tsc --noEmit` |
| 9 | `feat(web): add card search filter to deck detail` | `web/src/pages/DeckDetailPage.tsx` | `bun --cwd web tsc --noEmit` |
| 10 | `feat(web): categorized section comments in clipboard copy` | `web/src/pages/DeckDetailPage.tsx` | `bun --cwd web tsc --noEmit` |
| 11 | `feat(web): replace ColorPips with ManaSymbols` | `web/src/components/ColorPips.tsx` or new, `DeckListPage.tsx`, `DeckDetailPage.tsx` | `bun run web:build` |
| 12 | `feat(web): add format + color filters to deck list` | `web/src/pages/DeckListPage.tsx` | `bun --cwd web tsc --noEmit` |
| 13 | `feat(web): add card image grid view by type section` | `web/src/pages/DeckDetailPage.tsx`, new component | `bun run web:build` |
| 14 | `feat(api): PDF export with card images + clickable source link` | `src/api/routes/pdf.ts` | `bun test src/api/routes/pdf` |

---

## Success Criteria

### Verification Commands
```bash
bun test                          # Expected: all tests pass
bun run typecheck                 # Expected: exit 0
bun --cwd web tsc --noEmit       # Expected: exit 0
bun run web:build                 # Expected: exit 0, dist/assets/ contains font files

# Data fix verification
grep -c '"manaValue":[1-9]' data/card-lookup.json  # Expected: > 10000
grep -c '"manaCost":"{' data/card-lookup.json       # Expected: > 10000

# API verification
curl -s localhost:3000/api/decks | jq '.[0].colors'                    # Expected: non-empty array
curl -s localhost:3000/api/decks | jq '.[0] | keys'                    # Expected: includes "colors"
curl -s localhost:3000/api/decks/$(curl -s localhost:3000/api/decks | jq -r '.[0].id') | jq '.manaCurve'  # Expected: non-zero values
curl -s localhost:3000/api/decks/$(curl -s localhost:3000/api/decks | jq -r '.[0].id') | jq '.cards[0]'   # Expected: has typeLine, manaCost, colorIdentity
curl -s localhost:3000/api/decks/$(curl -s localhost:3000/api/decks | jq -r '.[0].id') | jq '.avgCmc'     # Expected: number > 0
```

### Final Checklist
- [ ] All "Must Have" present
- [ ] All "Must NOT Have" absent
- [ ] All tests pass
- [ ] Production build succeeds with mana-font assets
- [ ] Mana curve shows correct non-zero values
- [ ] Card images load in grid view
- [ ] PDF generates with embedded images < 30s
