export interface CardEntry {
  name: string;
  quantity: number;
}

export interface DeckFile {
  id: string;                    // e.g., "standard-izzet-lessons-2026-03"
  name: string;                  // "Izzet Lessons"
  format: string;                // "standard" | "modern" | "pauper" | "legacy" | "casual"
  source: string;                // "mtggoldfish" | "mtgtop8" | "curated"
  sourceUrl?: string;
  tier?: number;                 // 1, 2, or 3
  metaShare?: number;            // 0.12 for 12%
  category?: string;             // "aggro" | "control" | "combo"
  scrapedAt: string;             // ISO date string
  cardCount: number;             // total card count (sum of quantities)
  cards: CardEntry[];            // mainboard cards only
  reducedCards?: CardEntry[];    // 40-card version (if reduced)
  pedagogical?: boolean;         // true for curated teaching decks
  teaches?: string[];            // ["mana_curve", "aggro"] for pedagogical decks
}

export interface MetagameEntry {
  archetype: string;             // "Izzet Lessons"
  slug: string;                  // "standard-izzet-lessons-woe"
  metaShare: number;             // 0.12 for 12%
  deckCount: number;             // 554
  category?: string;             // "aggro" | "control" | "combo"
  colors: string[];              // ["U", "R"]
  format: string;                // "standard"
  sourceUrl: string;
}
