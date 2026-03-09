# Issues

## [2026-03-09] Known issues to watch for
- MTGGoldfish metagame page loads archetype data dynamically BUT the Metis research found it IS server-rendered (Cheerio + axios suffice, no headless browser needed)
- MTGTop8 uses POST for pagination (cp: pageNumber), not GET — but we only need the first page
- Scryfall bulk download URL changes every 12h (timestamped) — always fetch /bulk-data first to get current URL
- Split/DFC cards have card_faces[] with separate mana_value per face — use card_faces[0].mana_value
- iconv-lite must decode MTGTop8 responses BEFORE passing to Cheerio
