# UI Fixes & Improvements v2

## TL;DR

> **Quick Summary**: Fix the mana curve histogram bars, add reduce buttons, grid hover tooltips, logo/favicon, deck categorization heuristic backfill, and 6 UI quick wins (stats panel, Scryfall links, sticky header, category placeholder, column tooltips).
> 
> **Deliverables**:
> - Fixed mana curve chart with visible bars
> - "Reduce" button in deck detail + "Reduce All" in deck list
> - Grid view hover-to-zoom (ScryfallTooltip)
> - Logo in header + SVG favicon
> - Category heuristic CLI command with dry-run + backfilled deck data
> - Stats panel, Scryfall links, sticky header, category placeholder, column tooltips
> 
> **Estimated Effort**: Medium
> **Parallel Execution**: YES — 4 waves
> **Critical Path**: T1 (logo) → T3 (favicon ref) | T11 (heuristic) → T12 (backfill data)

---

## Context

> **CRITICAL**: All work happens in the git worktree at `/home/guillaume/repos/magic-montresor-decklist-deck-ui-updates` on branch `deck-ui-updates`. This branch has 5 commits ahead of main (`b5e4659`) with significant frontend changes: grid view, card sections, enriched types, mana-font icons, search, filters, etc. File references point to the WORKTREE, not the main repo. The main repo at `/home/guillaume/repos/magic-montresor-decklist` contains the plan files only.

### Original Request
User reported 6 adjustments/bugs after verifying the initial deck-ui-updates implementation:
1. Mana curve bars too small
2. Missing "Reduce" button in deck detail view
3. No hover zoom on grid view cards
4. Logo needs to be added to UI
5. Need "Reduce All" in deck list
6. Many decks lack category — need heuristic to fill gaps

User also selected 6 quick wins proposed during consultation.

### Interview Summary
**Key Discussions**:
- Grid hover: User chose tooltip popup (same ScryfallTooltip as list view)
- Reduce All scope: All decks in database, skip already-reduced ("ceux qui ne le sont pas déjà")
- Category heuristic: Persistent backfill (writes to JSON deck files)
- Quick wins: All 6 selected (favicon, stats panel, Scryfall links, sticky header, category placeholder, column tooltips)

**Research Findings**:
- ManaCurveChart bug: `flex items-end` on parent prevents columns from stretching → bars get 0 height reference
- 55/118 decks have no category (46 aggro, 14 control, 3 combo among categorized)
- `CategoryBadge` already supports 4 categories: aggro, control, combo, midrange
- Logo file at `/home/guillaume/repos/magic-montresor-decklist/mm_logo.svg` (main repo, not worktree)
- `reduceDeck()` exists in client.ts — just needs UI button
- ScryfallTooltip is `pointer-events-none` — safe to use on grid without click conflicts

### Metis Review
**Identified Gaps** (addressed):
- "Reduce All" needs separate fetchDecks() call without filters to get all deck IDs
- Category heuristic should include midrange as 4th category (CategoryBadge already supports it)
- Grid hover tooltip loads same image twice — mitigated by browser cache
- Backfill script should default to dry-run with --write flag for safety
- Logo file not in worktree — must copy from main repo
- DeckFileSchema has no category enum — backfill script validates internally

---

## Work Objectives

### Core Objective
Fix the mana curve histogram, add missing reduce buttons, grid hover tooltips, logo/favicon, category backfill heuristic, and 6 UI polish improvements.

### Concrete Deliverables
- `web/src/components/ManaCurveChart.tsx` — pixel-based bar heights
- `web/src/pages/DeckDetailPage.tsx` — Reduce button, grid hover, stats panel, Scryfall links
- `web/src/pages/DeckListPage.tsx` — Reduce All button, sticky header, column tooltips
- `web/src/App.tsx` — Logo in header
- `web/index.html` — Favicon link
- `web/src/assets/mm_logo.svg` — Logo file (moved from repo root)
- `web/src/components/CategoryBadge.tsx` — "—" placeholder for missing categories
- `src/commands/backfill-categories/` — New CLI command with heuristic service
- 55+ deck JSON files — backfilled categories

### Definition of Done
- [ ] `bun run typecheck` exits 0
- [ ] `bun --cwd web tsc --noEmit` exits 0
- [ ] `bun run web:build` succeeds
- [ ] `npx vitest run` → 197+ pass (3 pre-existing CLI failures allowed)
- [ ] Mana curve bars visually proportional (Playwright screenshot)
- [ ] All 55 uncategorized decks have a category after backfill

### Must Have
- Pixel-based mana curve bar heights (not flex percentage)
- "Reduce" button in deck detail (non-editing mode)
- "Reduce All" button with progress indicator
- ScryfallTooltip on grid view cards
- Logo in header + SVG favicon
- Category heuristic with dry-run default
- Stats panel (creature/spell/land counts)
- Scryfall clickable card links in list view
- Sticky table header in deck list

### Must NOT Have (Guardrails)
- No new npm dependencies (use existing mana-font, tailwind, etc.)
- No changes to the reduce algorithm (`reduce.service.ts`)
- No modification of existing test assertions
- No changes to DeckFileSchema Zod validation
- No batch/bulk reduce API endpoint (use existing per-deck endpoint)
- No SVG charts or animation libraries for mana curve
- No card database browser, sideboard, card prices, drag-and-drop
- No midrange detection via external card databases — use local Scryfall cache only

---

## Verification Strategy

> **ZERO HUMAN INTERVENTION** — ALL verification is agent-executed. No exceptions.

### Test Decision
- **Infrastructure exists**: YES (vitest)
- **Automated tests**: Tests-after
- **Framework**: vitest with vi.mock()
- **Runner command**: `npx vitest run`

### QA Policy
Every task MUST include agent-executed QA scenarios.
Evidence saved to `.sisyphus/evidence/v2-task-{N}-{scenario-slug}.{ext}`.

- **Frontend/UI**: Playwright — navigate, interact, assert DOM, screenshot
- **CLI**: Bash — run command, validate output
- **API/Backend**: Bash (curl) — send requests, assert status + response fields

---

## Execution Strategy

### Parallel Execution Waves

```
Wave 1 (Start Immediately — all different files, safe parallel):
├── Task 1: Fix mana curve bar heights [quick] — ManaCurveChart.tsx
├── Task 2: Move logo + add to header + favicon [quick] — App.tsx, index.html, new assets
├── Task 3: Category "—" placeholder [quick] — CategoryBadge.tsx
└── Task 4: Sticky table header + column tooltips [quick] — DeckListPage.tsx

Wave 2 (After Wave 1 — grouped by file to avoid conflicts):
├── Task 5: Stats panel + Scryfall links in deck detail [quick] — DeckDetailPage.tsx
├── Task 9: "Reduce All" button in deck list [unspecified-high] — DeckListPage.tsx
└── Task 10: Category heuristic CLI command + service [deep] — new files in src/commands/

Wave 3 (After Wave 2 — DeckDetailPage changes, sequential):
├── Task 7: Grid hover tooltip + Reduce button [quick] — DeckDetailPage.tsx
└── Task 11: Run backfill, commit data changes [quick] — decks/*.json (depends: T10)

Wave FINAL (After ALL tasks — verification):
├── Task F1: Plan compliance audit [oracle]
├── Task F2: Code quality review [unspecified-high]
├── Task F3: Visual QA with Playwright [unspecified-high]
└── Task F4: Scope fidelity check [deep]

Critical Path: T10 → T11 (heuristic before backfill)
Parallel Speedup: ~55% faster than sequential
Max Concurrent: 4 (Wave 1)
```

> **File-to-wave mapping** (prevents same-file merge conflicts):
> - `ManaCurveChart.tsx`: Wave 1 only (T1)
> - `App.tsx` + `index.html`: Wave 1 only (T2)
> - `CategoryBadge.tsx`: Wave 1 only (T3)
> - `DeckListPage.tsx`: Wave 1 (T4), Wave 2 (T9) — different waves, no conflict
> - `DeckDetailPage.tsx`: Wave 2 (T5), Wave 3 (T7) — different waves, no conflict
> - `src/commands/backfill-categories/`: Wave 2 (T10), Wave 3 (T11) — sequential dependency

### Dependency Matrix

| Task | Depends On | Blocks | File(s) |
|------|-----------|--------|---------|
| T1   | —         | F1-F4  | ManaCurveChart.tsx |
| T2   | —         | F1-F4  | App.tsx, index.html, new assets |
| T3   | —         | F1-F4  | CategoryBadge.tsx |
| T4   | —         | F1-F4  | DeckListPage.tsx |
| T5   | T1-T4     | T7, F1-F4 | DeckDetailPage.tsx |
| T7   | T5        | F1-F4  | DeckDetailPage.tsx |
| T9   | T4        | F1-F4  | DeckListPage.tsx |
| T10  | —         | T11    | src/commands/backfill-categories/*.ts |
| T11  | T10       | F1-F4  | decks/*.json |
| F1-F4| T1-T11    | —      | — |

### Agent Dispatch Summary

- **Wave 1**: **4** — T1-T4 → `quick`
- **Wave 2**: **3** — T5 → `quick`, T9 → `unspecified-high`, T10 → `deep`
- **Wave 3**: **2** — T7 → `quick`, T11 → `quick`
- **FINAL**: **4** — F1 → `oracle`, F2 → `unspecified-high`, F3 → `unspecified-high`, F4 → `deep`

---

## TODOs

- [ ] 1. Fix mana curve histogram bar heights

  **What to do**:
  - In `ManaCurveChart.tsx`, replace the flex-percentage approach with pixel-based bar heights
  - The bug: parent has `flex items-end` which prevents columns from stretching to 120px. Each column is content-sized. `flex-1` on bar container gets 0 growth space. `height: ${heightPct}%` of ~0 = nothing visible
  - Fix: Calculate bar height in pixels: `barHeightPx = Math.round((count / max) * MAX_BAR_HEIGHT)` where `MAX_BAR_HEIGHT` is a constant (e.g., 80px)
  - Keep the container at `height: 120px` but switch to a layout where bars have explicit pixel heights
  - Preserve: indigo-500 color, rounded tops, count labels above bars, bucket labels below, dark mode support
  - Verify the all-zeros edge case still shows "No mana data" message

  **Must NOT do**:
  - Change the chart's outer height from 120px
  - Add SVG, canvas, or chart libraries
  - Add animations

  **Recommended Agent Profile**:
  - **Category**: `quick`
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 1 (with Tasks 2-6)
  - **Blocks**: F1-F4
  - **Blocked By**: None

  **References**:
  - `web/src/components/ManaCurveChart.tsx` — Full component (33 lines). The bug is in the flex layout at line 14 (`items-end`) and the percentage height at line 24 (`height: ${heightPct}%`)
  - `web/src/pages/DeckDetailPage.tsx:474-485` — Where ManaCurveChart is rendered (sidebar)
  - `web/src/api/types.ts` — `ManaCurve` type definition (Record<string, number>)

  **Acceptance Criteria**:
  - [ ] `bun --cwd web tsc --noEmit` exits 0
  - [ ] ManaCurveChart with `{ '1': 5, '2': 9, '3': 3, '4': 3, '5+': 15 }` renders bars with the tallest bar (5+) at ~80px and others proportional

  **QA Scenarios**:
  ```
  Scenario: Mana curve bars proportional to card counts
    Tool: Playwright
    Preconditions: Backend running on port 3000, vite on port 5173
    Steps:
      1. Navigate to http://localhost:5173/deck/standard-4c-elementals-woe
      2. Locate the Mana Curve section in the right sidebar
      3. Evaluate: document.querySelectorAll('.bg-indigo-500, .dark\\:bg-indigo-400')[n].offsetHeight for each bar
      4. Assert: the tallest bar (5+ bucket, 15 cards) has offsetHeight >= 50
      5. Assert: the ratio between bar heights approximates the ratio between card counts (±20%)
    Expected Result: Bars are clearly visible and proportional. The 5+ bar is tallest, 2-cost bar is second tallest.
    Evidence: .sisyphus/evidence/v2-task-1-mana-curve-bars.png

  Scenario: All-zeros still shows "No mana data"
    Tool: Playwright
    Preconditions: (use a deck with all zero mana values, or mock)
    Steps:
      1. If no zero-mana deck exists, verify the code path: ManaCurveChart line 9 returns early for all-zeros
    Expected Result: Code path preserved (read file verification acceptable)
    Evidence: .sisyphus/evidence/v2-task-1-zero-check.txt
  ```

  **Commit**: YES
  - Message: `fix: calculate mana curve bar heights in pixels instead of flex percentages`
  - Files: `web/src/components/ManaCurveChart.tsx`

- [ ] 2. Move logo to web assets + add to header + favicon

  **What to do**:
  - Copy `mm_logo.svg` from `/home/guillaume/repos/magic-montresor-decklist/mm_logo.svg` to worktree `web/src/assets/mm_logo.svg`
  - Also copy to `web/public/favicon.svg` for the favicon
  - In `App.tsx`, import the logo and render it in the header before the "Montresor" text: `<img src={logo} alt="Montresor logo" className="h-7 w-7" />`
  - In `web/index.html`, add `<link rel="icon" type="image/svg+xml" href="/favicon.svg" />` in `<head>`
  - Keep logo proportional to header text (~24-28px height)

  **Must NOT do**:
  - Remove the "Montresor" text
  - Make logo larger than the header text
  - Add PNG fallback favicon (SVG is sufficient for this tool)

  **Recommended Agent Profile**:
  - **Category**: `quick`
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 1 (with Tasks 1, 3-6)
  - **Blocks**: F1-F4
  - **Blocked By**: None

  **References**:
  - `/home/guillaume/repos/magic-montresor-decklist/mm_logo.svg` — Source logo file (in main repo, NOT worktree)
  - `web/src/App.tsx:35-37` — Header section where logo should be placed (before the h1 "Montresor")
  - `web/index.html:4-5` — Head section where favicon link goes

  **Acceptance Criteria**:
  - [ ] `web/src/assets/mm_logo.svg` exists
  - [ ] `web/public/favicon.svg` exists
  - [ ] Logo renders in header (img[alt="Montresor logo"] visible)
  - [ ] Favicon served at /favicon.svg (HTTP 200)

  **QA Scenarios**:
  ```
  Scenario: Logo visible in header
    Tool: Playwright
    Steps:
      1. Navigate to http://localhost:5173/
      2. Assert: img[alt="Montresor logo"] is visible in the header
      3. Assert: img natural dimensions are > 0 (loaded successfully)
      4. Screenshot the header area
    Expected Result: Logo displays to the left of "Montresor" text
    Evidence: .sisyphus/evidence/v2-task-2-logo-header.png

  Scenario: Favicon served
    Tool: Bash (curl)
    Steps:
      1. curl -s -o /dev/null -w "%{http_code}" http://localhost:5173/favicon.svg
    Expected Result: HTTP 200
    Evidence: .sisyphus/evidence/v2-task-2-favicon.txt
  ```

  **Commit**: YES
  - Message: `feat: add Montresor logo to header and SVG favicon`
  - Files: `web/src/assets/mm_logo.svg`, `web/public/favicon.svg`, `web/src/App.tsx`, `web/index.html`

- [ ] 3. Category "—" placeholder for empty categories

  **What to do**:
  - In `CategoryBadge.tsx`, modify the component to return a muted "—" when `category` is undefined/null instead of returning `null`
  - Use `text-gray-400 dark:text-gray-600` styling (not a colored badge)
  - Check with `lsp_find_references` on `CategoryBadge` to verify no other consumers are affected

  **Must NOT do**:
  - Use a colored badge for the placeholder
  - Change existing category badge styles

  **Recommended Agent Profile**:
  - **Category**: `quick`
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 1
  - **Blocks**: F1-F4
  - **Blocked By**: None

  **References**:
  - `web/src/components/CategoryBadge.tsx` — Component to modify (returns null for missing category)
  - `web/src/pages/DeckListPage.tsx:379` — Usage in deck list table
  - `web/src/pages/DeckDetailPage.tsx:208` — Usage in deck detail header

  **Acceptance Criteria**:
  - [ ] Decks without category show "—" in the table
  - [ ] "—" is styled with muted gray text

  **QA Scenarios**:
  ```
  Scenario: Dash shown for uncategorized decks
    Tool: Playwright
    Steps:
      1. Navigate to http://localhost:5173/
      2. Find a deck row with no category (e.g., "4c Elementals" has no category)
      3. Assert: the category cell contains "—" text
    Expected Result: No empty category cells visible
    Evidence: .sisyphus/evidence/v2-task-3-category-placeholder.png
  ```

  **Commit**: YES
  - Message: `feat: show dash placeholder for empty deck categories`
  - Files: `web/src/components/CategoryBadge.tsx`

- [ ] 4. Sticky table header + column tooltips (40/Ped.)

  **What to do**:
  - In `DeckListPage.tsx`, add `sticky top-0 z-10` to the `<thead>` element (line 338)
  - Background is already opaque (`bg-gray-50 dark:bg-gray-800`) — just verify it covers content on scroll
  - Add `title="Has 40-card reduced version"` to the "40" column header (line 346)
  - Add `title="Pedagogical/teaching deck"` to the "Ped." column header (line 347)
  - Optionally add tooltips to the cell values too (✓ and 📚)

  **Must NOT do**:
  - Change column order or names
  - Add JavaScript-based tooltip components (HTML title attribute is sufficient)
  - Change table structure

  **Recommended Agent Profile**:
  - **Category**: `quick`
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 1
  - **Blocks**: F1-F4
  - **Blocked By**: None

  **References**:
  - `web/src/pages/DeckListPage.tsx:336-349` — Table thead with column headers
  - `web/src/pages/DeckListPage.tsx:381-382` — Cell rendering for 40/Ped. columns

  **Acceptance Criteria**:
  - [ ] Table header stays visible when scrolling down the deck list
  - [ ] Hovering "40" header shows "Has 40-card reduced version"
  - [ ] Hovering "Ped." header shows "Pedagogical/teaching deck"

  **QA Scenarios**:
  ```
  Scenario: Sticky header stays visible after scroll
    Tool: Playwright
    Steps:
      1. Navigate to http://localhost:5173/
      2. Scroll down 500px
      3. Evaluate: document.querySelector('thead').getBoundingClientRect().top
      4. Assert: top >= 0 (header still in viewport)
    Expected Result: Table header remains fixed at top
    Evidence: .sisyphus/evidence/v2-task-4-sticky-header.png

  Scenario: Column tooltips visible on hover
    Tool: Playwright
    Steps:
      1. Navigate to http://localhost:5173/
      2. Evaluate: document.querySelector('th[title*="40-card"]') !== null
      3. Evaluate: document.querySelector('th[title*="Pedagogical"]') !== null
    Expected Result: Both title attributes present
    Evidence: .sisyphus/evidence/v2-task-4-tooltips.txt
  ```

  **Commit**: YES
  - Message: `feat: sticky table header and column tooltips in deck list`
  - Files: `web/src/pages/DeckListPage.tsx`

- [ ] 5. Deck stats panel in sidebar

  **What to do**:
  - In `DeckDetailPage.tsx`, add a new stats section below the Mana Curve in the right sidebar (`div.space-y-6` at line 474)
  - Compute from `deck.cards` (already enriched with `category` field):
    - **Creature count**: sum quantities where `card.category === 'creature-planeswalker'`
    - **Spell count**: sum quantities where `card.category === 'instant-sorcery'`
    - **Other permanent count**: sum quantities where `card.category === 'other-permanent'`
    - **Land count**: sum quantities where `card.category === 'land'`
  - Display as a simple list with labels and counts, styled like the mana curve header
  - Optionally add color distribution: group cards by `colorIdentity` and show percentage bars (e.g., ██░░░ 40% Blue)
  - Use `useMemo` to avoid recalculation on re-renders

  **Must NOT do**:
  - Add new API endpoint — compute client-side from existing data
  - Add chart libraries — use simple div-based bars or text

  **Recommended Agent Profile**:
  - **Category**: `quick`
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 1
  - **Blocks**: F1-F4
  - **Blocked By**: None

  **References**:
  - **NOTE**: All references are in the worktree at `/home/guillaume/repos/magic-montresor-decklist-deck-ui-updates/`, NOT the main repo. Enriched types were added in commit `f8719fd` (wave 2).
  - `web/src/pages/DeckDetailPage.tsx:474-486` — Sidebar section (right column) where stats should go, below the Mana Curve. The sidebar is inside `div.space-y-6` at line 474.
  - `web/src/api/types.ts` — In the WORKTREE, `CardEntry` has enriched optional fields: `category?: CardCategory` (land/creature-planeswalker/other-permanent/instant-sorcery), `colorIdentity?: string[]`, `manaCost?: string`, `manaValue?: number`. These fields are populated by the `/api/decks/:id` detail endpoint.
  - `web/src/pages/DeckDetailPage.tsx:10-16` — `SECTION_ORDER` (array of CardCategory) and `SECTION_LABELS` (Record mapping category → display name). These are used to group cards into sections.
  - `web/src/pages/DeckDetailPage.tsx:60-74` — `sectionedCards` useMemo that groups and filters cards by category — reuse this data for stats computation.

  **Acceptance Criteria**:
  - [ ] Stats panel shows Creatures, Spells, Other Permanents, Lands counts
  - [ ] Counts sum to total card count
  - [ ] Color distribution shows percentage for each color present

  **QA Scenarios**:
  ```
  Scenario: Stats panel shows correct counts
    Tool: Playwright
    Steps:
      1. Navigate to http://localhost:5173/deck/standard-4c-elementals-woe
      2. Locate the stats section in the right sidebar
      3. Assert: text contains "Creatures" with count "26"
      4. Assert: text contains "Lands" with count "25"
      5. Assert: text contains "Spells" or "Instants" with count "9"
    Expected Result: All counts match the section headings already visible in the card list
    Evidence: .sisyphus/evidence/v2-task-5-stats-panel.png
  ```

  Additionally:
  - Make card names in **list view** clickable links to Scryfall
  - URL format: `https://scryfall.com/search?q=!"${encodeURIComponent(cardName)}"`
  - Open in new tab: `target="_blank" rel="noopener noreferrer"`
  - The link should be the INNER content of `ScryfallTooltip` (preserve hover behavior)
  - Style: use existing indigo hover color, add underline on hover
  - Apply to list view only — grid view already shows card images

  **Must NOT do**:
  - Add new API endpoint — compute stats client-side from existing data
  - Add chart libraries — use simple div-based bars or text
  - Add click behavior to grid view card names
  - Change ScryfallTooltip component itself

  **Additional References**:
  - `web/src/pages/DeckDetailPage.tsx:417-419` — List view card name rendering inside `ScryfallTooltip`
  - `web/src/components/ScryfallTooltip.tsx` — Tooltip component (wraps children, pointer-events-none on popup)

  **Acceptance Criteria** (extended):
  - [ ] Card names in list view are `<a>` tags with href to Scryfall
  - [ ] Clicking opens Scryfall in new tab
  - [ ] Hover tooltip still works alongside links

  **Additional QA Scenarios**:
  ```
  Scenario: Card name links to Scryfall
    Tool: Playwright
    Steps:
      1. Navigate to http://localhost:5173/deck/standard-4c-elementals-woe
      2. In list view, find the link for "Breeding Pool"
      3. Evaluate: link.href contains "scryfall.com/search"
      4. Evaluate: link.target === "_blank"
    Expected Result: Link points to Scryfall with exact card name search
    Evidence: .sisyphus/evidence/v2-task-5-scryfall-link.txt

  Scenario: Hover tooltip still works on linked card names
    Tool: Playwright
    Steps:
      1. Hover over "Breeding Pool" link
      2. Wait 1s for tooltip image to appear
      3. Assert: element matching '.pointer-events-none.fixed.z-50' is visible
    Expected Result: Tooltip popup appears with card image despite the link wrapper
    Evidence: .sisyphus/evidence/v2-task-5-hover-with-link.png
  ```

  **Commit**: YES
  - Message: `feat: add stats panel and Scryfall card links to deck detail`
  - Files: `web/src/pages/DeckDetailPage.tsx`

- [ ] 7. Grid hover tooltip + Reduce button in deck detail

  **What to do** (Grid hover):
  - In `DeckDetailPage.tsx` grid view section (lines 428-468), wrap each card's `<div>` container with `<ScryfallTooltip cardName={card.name}>`
  - The tooltip will show a larger version of the card image on hover (same as list view)
  - Browser cache will serve the image from its already-loaded grid thumbnail — no double network request
  - Ensure the tooltip doesn't conflict with the existing card status indicators (ring-2 green/amber/gray)

  **What to do** (Reduce button):
  - In `DeckDetailPage.tsx`, add a "Reduce" button in the non-editing toolbar (alongside "Edit 40-card" and "Copy decklist", lines 297-312)
  - If deck has no `reducedCards`: show "Reduce" button, clicking calls `reduceDeck(id, false)` directly
  - If deck already has `reducedCards`: show "Re-reduce" button with confirmation dialog (mirror DeckListPage pattern)
  - After successful reduce: update `deck` state with the response, show success feedback
  - Add loading state while reduce is in progress (disable button, show "Reducing...")
  - Import `ConfirmDialog` component (already exists, used in DeckListPage)

  **Must NOT do**:
  - Create a new tooltip component or change ScryfallTooltip positioning/size
  - Add CSS transform/scale zoom (user chose tooltip popup)
  - Enter edit mode on reduce — it's a direct API call
  - Modify the reduce algorithm or API endpoint
  - Change existing "Edit 40-card" or "Copy decklist" behavior

  **Recommended Agent Profile**:
  - **Category**: `quick`
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES (parallel with T11)
  - **Parallel Group**: Wave 3
  - **Blocks**: F1-F4
  - **Blocked By**: T5 (both touch DeckDetailPage.tsx — must be in different waves)

  **References**:
  - **NOTE**: All references are in the worktree at `/home/guillaume/repos/magic-montresor-decklist-deck-ui-updates/`, NOT the main repo. The grid view was added in commit `2ed91d5` (wave 4 of deck-ui-updates plan).
  - `web/src/pages/DeckDetailPage.tsx:427-468` — Grid view rendering loop (inside the `viewMode === 'grid'` branch). The file is 490 lines total. Lines 434-464 contain the grid card rendering with `gridTemplateColumns`, `<img>` tags, and status indicators.
  - `web/src/components/ScryfallTooltip.tsx` — Tooltip component (pointer-events-none, fixed position, z-50). 68 lines total.
  - `web/src/pages/DeckDetailPage.tsx:297-312` — Non-editing toolbar buttons (Edit 40-card, Copy decklist)
  - `web/src/api/client.ts:75-83` — `reduceDeck(id, overwrite)` function
  - `web/src/pages/DeckListPage.tsx:133-158` — `handleReduce` pattern with confirmation dialog (copy this pattern)
  - `web/src/components/ConfirmDialog.tsx` — Reusable confirmation dialog

  **Acceptance Criteria**:
  - [ ] Hovering over a grid card image shows the ScryfallTooltip popup
  - [ ] Tooltip disappears on mouse leave
  - [ ] Card status indicators (ring/opacity) still render correctly
  - [ ] "Reduce" button visible in deck detail view (non-editing mode)
  - [ ] Clicking calls reduceDeck API and updates deck state
  - [ ] "Re-reduce" shown when deck already has reducedCards, with confirmation

  **QA Scenarios**:
  ```
  Scenario: Grid card hover shows tooltip
    Tool: Playwright
    Steps:
      1. Navigate to http://localhost:5173/deck/standard-4c-elementals-woe
      2. Click "Grid" button to switch to grid view
      3. Hover over the first card image
      4. Wait 1s for tooltip to appear
      5. Assert: element matching '.pointer-events-none.fixed.z-50' is visible
    Expected Result: Large card image popup appears on hover
    Evidence: .sisyphus/evidence/v2-task-7-grid-tooltip.png

  Scenario: Reduce button present and functional
    Tool: Playwright
    Steps:
      1. Navigate to http://localhost:5173/deck/standard-4c-elementals-woe (list view)
      2. Assert: button with text "Reduce" or "Re-reduce" is visible
      3. Click the reduce button
      4. If confirmation dialog appears, click confirm
      5. Wait for loading to complete
      6. Assert: "Show 40-card overlay" checkbox appears (indicating reducedCards exists)
    Expected Result: Deck is reduced, overlay toggle becomes available
    Evidence: .sisyphus/evidence/v2-task-7-reduce-button.png

  Scenario: Re-reduce shows confirmation
    Tool: Playwright
    Preconditions: Deck already has reducedCards
    Steps:
      1. Navigate to deck that already has reducedCards
      2. Assert: button text is "Re-reduce"
      3. Click it
      4. Assert: confirmation dialog is visible with overwrite warning
    Expected Result: Confirmation shown before overwriting
    Evidence: .sisyphus/evidence/v2-task-7-rereduce-confirm.png
  ```

  **Commit**: YES
  - Message: `feat: add grid hover tooltip and Reduce button to deck detail`
  - Files: `web/src/pages/DeckDetailPage.tsx`

- [ ] 9. "Reduce All" button in deck list

  **What to do**:
  - In `DeckListPage.tsx`, add a "Reduce All" button in the filter/toolbar area (near "Select for PDF")
  - On click: show confirmation dialog "Reduce all N unreduced decks? This may take a moment."
  - Fetch ALL deck IDs with `fetchDecks()` (no filters) — do NOT use the filtered `decks` state
  - Filter to those where `hasReduced === false`
  - Call `reduceDeck(deckId, false)` sequentially for each unreduced deck
  - Show progress: "Reducing... 12/55" with a progress bar or counter
  - On completion: reload the deck list to refresh `hasReduced` flags
  - Handle partial failures: continue reducing remaining decks, show error count at end
  - Add a cancel button during the operation (sets a ref flag to abort the loop)

  **Must NOT do**:
  - Add a batch/bulk reduce API endpoint
  - Overwrite already-reduced decks (user said "ceux qui ne le sont pas déjà")
  - Block the entire UI — keep cancel available

  **Recommended Agent Profile**:
  - **Category**: `unspecified-high`
    - Reason: Involves async loop with progress tracking, error handling, and cancel mechanism — more complex than a simple button
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 2
  - **Blocks**: F1-F4
  - **Blocked By**: None

  **References**:
  - `web/src/pages/DeckListPage.tsx:287-334` — Filter toolbar area where button goes
  - `web/src/api/client.ts:40-48` — `fetchDecks(filters?)` function
  - `web/src/api/client.ts:75-83` — `reduceDeck(id, overwrite)` function
  - `web/src/pages/DeckListPage.tsx:133-158` — Existing per-deck `handleReduce` for pattern reference

  **Acceptance Criteria**:
  - [ ] "Reduce All" button visible in deck list toolbar
  - [ ] Confirmation dialog shows count of unreduced decks
  - [ ] Progress indicator updates during operation
  - [ ] After completion, deck list refreshes and shows updated hasReduced flags
  - [ ] Partial failures handled gracefully

  **QA Scenarios**:
  ```
  Scenario: Reduce All with progress
    Tool: Playwright
    Steps:
      1. Navigate to http://localhost:5173/
      2. Assert: "Reduce All" button is visible
      3. Click "Reduce All"
      4. Assert: confirmation dialog appears with deck count
      5. Click confirm
      6. Assert: progress indicator appears (text matching /Reducing.*\d+\/\d+/)
      7. Wait for completion (up to 120s)
      8. Assert: progress disappears, deck list reloaded
      9. Count rows where "40" column shows "✓" — should be more than before
    Expected Result: All unreduced decks are reduced, progress shown throughout
    Evidence: .sisyphus/evidence/v2-task-9-reduce-all-progress.png

  Scenario: Reduce All skips already-reduced decks
    Tool: Bash (curl) + Playwright
    Steps:
      1. Before clicking Reduce All, pick a deck that already has hasReduced=true (e.g., "4c Elementals")
      2. curl -s http://localhost:3000/api/decks/standard-4c-elementals-woe | python3 -c "import sys,json; d=json.load(sys.stdin); print(len(d.get('reducedCards', [])))" — note the reducedCards count
      3. Run Reduce All (from scenario above)
      4. After completion, curl the same deck: curl -s http://localhost:3000/api/decks/standard-4c-elementals-woe | python3 -c "import sys,json; d=json.load(sys.stdin); print(len(d.get('reducedCards', [])))"
      5. Assert: reducedCards count is identical (deck was NOT re-reduced)
    Expected Result: Already-reduced decks retain their existing reducedCards unchanged
    Evidence: .sisyphus/evidence/v2-task-9-skip-existing.txt
  ```

  **Commit**: YES
  - Message: `feat: add Reduce All button with progress to deck list`
  - Files: `web/src/pages/DeckListPage.tsx`

- [ ] 10. Category heuristic CLI command + service

  **What to do**:
  - Create new CLI command `backfill-categories` following existing command pattern:
    - `src/commands/backfill-categories/backfill-categories.command.ts` — CLI entry point
    - `src/commands/backfill-categories/backfill-categories.service.ts` — Heuristic logic
    - `src/commands/backfill-categories/backfill-categories.service.test.ts` — Unit tests
  - The heuristic service receives a deck's enriched card data and returns a category:
    - **Step 1**: Cross-reference archetype name against already-categorized decks (e.g., "Burn" in legacy inherits "aggro" from "Burn" in standard)
    - **Step 2**: If no match, use card composition heuristics:
      - Compute: `creatureRatio = creatureCount / nonLandCount`, `avgCmc` (non-land cards), `instantSorceryRatio`
      - **Aggro**: `creatureRatio >= 0.55` AND `avgCmc < 3.0`
      - **Control**: `instantSorceryRatio >= 0.40` AND `avgCmc >= 3.0`
      - **Combo**: Known combo indicators (very high avgCmc >4.0 with low creature count, or archetype name contains "combo")
      - **Midrange**: Default when none of the above match clearly (moderate creature ratio + moderate CMC)
  - CLI behavior:
    - Default: dry-run mode — prints proposed classifications with metrics, does NOT write
    - `--write` flag: persists categories to deck JSON files using `JsonStorage`
    - Only backfills decks where `category` is null/undefined
    - Skips decks with ≤5 cards
    - Logs each decision with metrics used
  - Register command as a subcommand in `src/index.ts` (uses `citty` framework — add `'backfill-categories': backfillCategoriesCommand` to the `subCommands` object alongside existing commands)
  - Write vitest tests for the heuristic service with concrete deck fixtures

  **Must NOT do**:
  - Overwrite existing non-null categories
  - Use external card databases (use local Scryfall cache only)
  - Modify DeckFileSchema Zod validation
  - Write categories outside the set {aggro, control, combo, midrange}

  **Recommended Agent Profile**:
  - **Category**: `deep`
    - Reason: New CLI command with heuristic logic, cross-reference matching, and test suite — requires understanding of existing command patterns and card data model
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES (independent of frontend tasks)
  - **Parallel Group**: Wave 3
  - **Blocks**: T11
  - **Blocked By**: None

  **References**:
  - `src/commands/` — Existing command directory (follow pattern from `list/`, `generate/`, `reduce/`)
  - `src/index.ts` — CLI entry point using `citty` framework. The new command must be registered here as a subcommand (line 13-19, add alongside scrape/generate/reduce/pedagogical/list)
  - `src/commands/list/list.command.ts` — Example CLI command pattern using `citty`'s `defineCommand()`
  - `src/commands/list/list.service.ts` — Example service pattern
  - `src/storage/json-storage.ts` — `JsonStorage.load()` and `.save()` for reading/writing deck files
  - `src/scryfall/scryfall.service.ts` — `getCardLookup()` for accessing cached Scryfall card data
  - `src/utils/card-categories.ts` — `categorizeCard()` function for type classification (land, creature, etc.)
  - `src/types/deck.ts:14` — `DeckFile.category` optional field
  - `src/scraper/mtgtop8/category-parser.ts` — Existing category parsing from MTGTop8 (aggro/control/combo)

  **Acceptance Criteria**:
  - [ ] `npx vitest run src/commands/backfill-categories` → all tests pass
  - [ ] Dry-run mode prints classifications without modifying files
  - [ ] `--write` mode persists categories to deck JSON files
  - [ ] Does not overwrite existing categories
  - [ ] Categories are one of: aggro, control, combo, midrange

  **QA Scenarios**:
  ```
  Scenario: Dry-run mode prints classifications without modifying deck files
    Tool: Bash
    Steps:
      1. Record checksums of all deck files: md5sum decks/*.json > /tmp/decks-before.md5
      2. Run: bun run src/index.ts backfill-categories
      3. Assert: output contains deck names with proposed categories
      4. Assert: output contains "DRY RUN" indicator
      5. Verify no deck files changed: md5sum -c /tmp/decks-before.md5 (all OK)
    Expected Result: Classifications printed, zero deck JSON files modified
    Evidence: .sisyphus/evidence/v2-task-10-dryrun.txt

  Scenario: Heuristic correctly classifies known archetypes
    Tool: vitest
    Steps:
      1. Run: npx vitest run src/commands/backfill-categories
      2. Test cases:
        - Deck with 28 creatures, avgCmc 1.5, 35 nonland → aggro (creatureRatio=0.8)
        - Deck with 4 creatures, avgCmc 3.2, 60% instants → control
        - Deck with name containing "combo" → combo
        - Deck with 15 creatures, avgCmc 2.8, mixed → midrange
        - Deck with existing category "aggro" → not modified
        - Deck with ≤5 cards → skipped
    Expected Result: All test cases pass
    Evidence: .sisyphus/evidence/v2-task-10-tests.txt
  ```

  **Commit**: YES
  - Message: `feat: add backfill-categories CLI command with heuristic classification`
  - Files: `src/commands/backfill-categories/*.ts`

- [ ] 11. Run backfill and commit data changes

  **What to do**:
  - Run the backfill command via: `bun run src/index.ts backfill-categories --write`
  - Verify all previously-uncategorized decks now have a category
  - Commit the deck JSON file changes as a separate data-only commit
  - Verify the web UI shows categories for all decks (no more "—" placeholders after backfill)

  **Must NOT do**:
  - Overwrite categories set by MTGTop8 scraper
  - Commit code changes in this task (code is committed in T10)

  **Recommended Agent Profile**:
  - **Category**: `quick`
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: NO
  - **Parallel Group**: Sequential after T10
  - **Blocks**: F1-F4
  - **Blocked By**: T10

  **References**:
  - `src/commands/backfill-categories/backfill-categories.command.ts` — Command to run
  - `decks/*.json` — Deck data files to be modified

  **Acceptance Criteria**:
  - [ ] All previously-uncategorized decks have a category
  - [ ] `curl http://localhost:3000/api/decks | python3 -c "..."` shows 0 decks with null category
  - [ ] Existing categories unchanged

  **QA Scenarios**:
  ```
  Scenario: Zero uncategorized decks after backfill
    Tool: Bash (curl)
    Steps:
      1. curl -s http://localhost:3000/api/decks | python3 -c "import sys,json; d=json.load(sys.stdin); print(sum(1 for x in d if not x.get('category')))"
    Expected Result: Output is "0"
    Evidence: .sisyphus/evidence/v2-task-11-zero-uncategorized.txt

  Scenario: Existing categories preserved
    Tool: Bash (curl)
    Steps:
      1. curl -s http://localhost:3000/api/decks | python3 -c "import sys,json; d=json.load(sys.stdin); from collections import Counter; print(Counter(x.get('category') for x in d))"
    Expected Result: aggro count >= 46, control >= 14, combo >= 3 (at least the original counts)
    Evidence: .sisyphus/evidence/v2-task-11-categories-preserved.txt
  ```

  **Commit**: YES
  - Message: `chore: backfill categories for uncategorized decks`
  - Files: `decks/*.json`

---

## Final Verification Wave

- [ ] F1. **Plan Compliance Audit** — `oracle`
  Read the plan end-to-end. For each "Must Have": verify implementation exists (read file, curl endpoint, run command). For each "Must NOT Have": search codebase for forbidden patterns — reject with file:line if found. Check evidence files exist in .sisyphus/evidence/. Compare deliverables against plan.
  Output: `Must Have [N/N] | Must NOT Have [N/N] | Tasks [N/N] | VERDICT: APPROVE/REJECT`

- [ ] F2. **Code Quality Review** — `unspecified-high`
  Run `bun run typecheck` + `npx vitest run` + `bun run web:build`. Review all changed files for: `as any`/`@ts-ignore`, empty catches, console.log in prod, commented-out code, unused imports. Check AI slop: excessive comments, over-abstraction, generic names.
  Output: `Build [PASS/FAIL] | Tests [N pass/N fail] | Files [N clean/N issues] | VERDICT`

- [ ] F3. **Visual QA with Playwright** — `unspecified-high` (+ `playwright` skill)
  Start from clean state. Navigate to deck list: verify sticky header, category placeholders, column tooltips, Reduce All button, logo+favicon. Navigate to deck detail: verify mana curve bars have proportional heights, stats panel shows counts, Reduce button present, grid view hover tooltip works, Scryfall links open in new tab. Toggle dark mode and verify all new elements respect it. Save screenshots to `.sisyphus/evidence/final-qa/`.
  Output: `Scenarios [N/N pass] | Dark Mode [PASS/FAIL] | VERDICT`

- [ ] F4. **Scope Fidelity Check** — `deep`
  For each task: read "What to do", read actual diff. Verify 1:1 — everything in spec was built, nothing beyond spec was built. Check "Must NOT do" compliance. Detect cross-task contamination. Flag unaccounted changes.
  Output: `Tasks [N/N compliant] | Contamination [CLEAN/N issues] | VERDICT`

---

## Commit Strategy

| Wave | Task | Commit Message | Files |
|------|------|---------------|-------|
| 1 | T1 | `fix: calculate mana curve bar heights in pixels` | ManaCurveChart.tsx |
| 1 | T2 | `feat: add logo to header and SVG favicon` | mm_logo.svg, App.tsx, index.html |
| 1 | T3 | `feat: show dash placeholder for empty deck categories` | CategoryBadge.tsx |
| 1 | T4 | `feat: sticky table header + column tooltips in deck list` | DeckListPage.tsx |
| 2 | T5 | `feat: add stats panel and Scryfall card links to deck detail` | DeckDetailPage.tsx |
| 2 | T9 | `feat: add Reduce All button with progress to deck list` | DeckListPage.tsx |
| 2 | T10 | `feat: add backfill-categories CLI command` | src/commands/backfill-categories/*.ts, src/index.ts |
| 3 | T7 | `feat: add grid hover tooltip and Reduce button to deck detail` | DeckDetailPage.tsx |
| 3 | T11 | `chore: backfill categories for uncategorized decks` | decks/*.json |

---

## Success Criteria

### Verification Commands
```bash
bun run typecheck          # Expected: exit 0
bun --cwd web tsc --noEmit # Expected: exit 0
bun run web:build          # Expected: exit 0
npx vitest run             # Expected: 200+ pass, 3 fail (pre-existing CLI)
```

### Final Checklist
- [ ] Mana curve bars proportional to card counts
- [ ] Logo visible in header, favicon in browser tab
- [ ] "Reduce" button in deck detail view
- [ ] "Reduce All" button in deck list with progress
- [ ] Grid view hover shows tooltip popup
- [ ] Stats panel shows creature/spell/land counts
- [ ] Card names link to Scryfall
- [ ] Sticky table header on scroll
- [ ] Category "—" for uncategorized decks
- [ ] 40/Ped columns have title tooltips
- [ ] 0 uncategorized decks after backfill
- [ ] All tests pass, build succeeds
