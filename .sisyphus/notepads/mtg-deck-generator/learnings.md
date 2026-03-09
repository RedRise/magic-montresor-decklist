# Learnings

## [2026-03-09] Session start
- No git repo yet (greenfield)
- Bun 1.2.17 available, Node v22.17.0 available
- Working dir: /home/redrise/repos/magic-montresor-decklist
- Stack: TypeScript + citty + Vitest + cheerio + axios + zod + stream-json + iconv-lite
- CRITICAL: MTGGoldfish robots.txt BLOCKS /deck/download/ → use <input id="deck_input_deck"> instead
- CRITICAL: Scryfall oracle-cards.json is 170MB → MUST stream-parse with stream-json, never JSON.parse()
- MTGTop8 serves latin-1 encoded HTML → use iconv-lite for decoding
- citty defineCommand returns pure objects → testable via runCommand() without process.argv
