2026-03-09 - F2 code quality review
- Requested anti-pattern grep across non-test `src/**/*.ts` found no `as any`, `@ts-ignore`, `console.log`, empty catch blocks, or obvious commented-out code blocks.
- Zod validation is wired into the requested paths: `MetagameEntrySchema.parse()` in `src/scraper/goldfish/metagame-parser.ts`, `DeckFileSchema.parse()` before save/load in `src/storage/json-storage.ts`, and `CardEntrySchema.parse()` in `src/scraper/goldfish/decklist-parser.ts`.
- Sample tests in `src/commands/reduce/reduce.service.test.ts`, `src/commands/pedagogical/pedagogical.service.test.ts`, and `src/scraper/fetcher/retry.test.ts` assert concrete behavior rather than trivial truths.


2026-03-09 - F3 manual QA rerun
- `bun run src/index.ts --help`, `bun run src/index.ts pedagogical --help`, `bun run src/index.ts list --help`, and `bun run src/index.ts reduce --help` all returned clean CLI help output.
- `bun run src/index.ts pedagogical --list` now lists 7 pedagogical decks with their teaches concepts, `bun run src/index.ts list --category aggro` returns the expected four aggro decks, and `bun run src/index.ts reduce --deck nonexistent.json` now shows a friendly missing-file message with a recovery tip instead of an ENOENT stack trace.


2026-03-09 - F3 final manual QA rerun
- Fresh `bun run src/index.ts pedagogical` recreated 7 saved decks, `bun run src/index.ts list` showed all 7, `bun run src/index.ts list --category aggro` showed Goblins / Mono-Green Stompy / Mono-Red Burn / White Weenie, and `bun run src/index.ts list --category control` showed Mono-Black Midrange / Mono-Blue Control / UW Control.
- `bun run src/index.ts reduce --deck decks/pedagogical-mono-red-burn.json` wrote `reducedCards` back into the deck file with an exact 40-card total, and the saved schema still includes `id`, `name`, `format`, `source`, `scrapedAt`, `cards`, `cardCount`, `category`, `pedagogical`, and `teaches`.
