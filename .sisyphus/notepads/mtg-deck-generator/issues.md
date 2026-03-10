2026-03-09 - F2 code quality review
- `src/commands/reduce/reduce.service.ts:21` embeds several reduction heuristics as inline literals (`3`, `0.5`, `0.3`, `18`, `15`, `40`, `20`), which makes tuning and intent opaque.
- `src/commands/scrape/scrape.service.ts:42` maps `4c` archetypes to all five colors, so exact color-key matching can misclassify or fail to classify four-color decks.

2026-03-09 - F3 manual QA
- `bun run src/index.ts list --category aggro` returned no decks after `bun run src/index.ts pedagogical` saved 7 pedagogical decks; list output shows those decks as `uncategorized`, so category filtering does not surface aggro pedagogical decks.
- `bun run src/index.ts reduce --deck nonexistent.json` prints raw filesystem `ENOENT` details instead of a friendly CLI error.


2026-03-09 - F3 manual QA rerun
- `bun run src/index.ts pedagogical` still omits `category` on at least one saved pedagogical deck: `decks/pedagogical-mono-black-midrange.json` contains `teaches: ["midrange", ...]` but no `category`, so the schema expectation is not met consistently across saved pedagogical decks.
