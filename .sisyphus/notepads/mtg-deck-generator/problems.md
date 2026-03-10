# Problems

## [2026-03-09] No blocking problems yet
(none)

## [2026-03-09] F3 manual QA rejection
- Category filtering is ineffective for pedagogical decks because saved deck JSON lacks category metadata and `mtg list --category aggro` returns no matches.
- Missing deck-file handling still exposes raw `ENOENT` output instead of a user-oriented error message.
