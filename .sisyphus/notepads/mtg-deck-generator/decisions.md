# Decisions

## [2026-03-09] Architecture decisions
- CLI framework: citty (UnJS) — 15KB vs Commander.js 208KB, commands as pure data objects
- HTTP: axios with iconv-lite for encoding, cheerio for HTML parsing (no Puppeteer)
- Storage: JSON files in decks/ folder, one per deck, Zod-validated on save
- Card data: Scryfall bulk download, streamed, pre-processed to ~5MB card-lookup.json
- Categories: aggro/control/combo only (MTGTop8 has no MIDRANGE category)
- Tier thresholds: Tier1 >5%, Tier2 2-5%, Tier3 <2% meta share
- Pedagogical decks: format-independent (format: "casual"), hardcoded
- Representative deck per archetype (canonical list, not individual tournament entries)
- Deck diversity: round-robin across categories when selecting N decks
