import type { DeckStorage } from '../../storage/storage.interface.js';
import type { DeckFile } from '../../types/index.js';
import type { CardLookup } from '../../scryfall/scryfall.service.js';
import { classifyTier } from '../generate/generate.service.js';
import { inferColorsFromArchetype } from '../../utils/colors.js';

const WUBRG = ['W', 'U', 'B', 'R', 'G'];

function computeColorsFromCards(deck: DeckFile, cardLookup?: CardLookup): string[] {
  if (!cardLookup || cardLookup.size === 0) return [];

  const colorSet = new Set<string>();
  for (const card of deck.cards) {
    const data = cardLookup.get(card.name);
    if (data) {
      for (const color of data.colorIdentity) {
        colorSet.add(color);
      }
    }
  }

  return WUBRG.filter((c) => colorSet.has(c));
}

export interface DeckSummary {
  id: string;
  name: string;
  format: string;
  tier?: 1 | 2 | 3;
  category?: string;
  cardCount: number;
  hasReduced: boolean;
  pedagogical: boolean;
  teaches?: string[];
  metaShare?: number;
  colors: string[];
}

export interface ListFilters {
  format?: string;
  tier?: 1 | 2 | 3;
  category?: string;
  pedagogical?: boolean;
}

export async function listDecks(storage: DeckStorage, filters?: ListFilters, cardLookup?: CardLookup): Promise<DeckSummary[]> {
  const decks = await storage.list({
    format: filters?.format,
    category: filters?.category,
    pedagogical: filters?.pedagogical
  });

  let summaries = decks.map((deck): DeckSummary => {
    const tier = classifyTier(deck.metaShare ?? 0);
    const hasReduced = deck.reducedCards !== undefined && deck.reducedCards.length > 0;

    const summary: DeckSummary = {
      id: deck.id,
      name: deck.name,
      format: deck.format,
      tier,
      category: deck.category,
      cardCount: deck.cardCount,
      hasReduced,
      pedagogical: deck.pedagogical ?? false,
      metaShare: deck.metaShare,
      colors: (() => {
        const computed = computeColorsFromCards(deck, cardLookup);
        return computed.length > 0 ? computed : inferColorsFromArchetype(deck.name);
      })()
    };

    if (deck.teaches) {
      summary.teaches = deck.teaches;
    }

    return summary;
  });

  if (filters?.tier !== undefined) {
    summaries = summaries.filter((summary) => summary.tier === filters.tier);
  }

  summaries.sort((a, b) => a.name.localeCompare(b.name));

  return summaries;
}
