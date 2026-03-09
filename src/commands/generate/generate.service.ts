import { consola } from 'consola';
import type { DeckStorage } from '../../storage/storage.interface.js';
import { TIER_THRESHOLDS, type DeckFile, type SupportedFormat } from '../../types/index.js';

export interface SelectOptions {
  format: SupportedFormat;
  tier: 1 | 2 | 3;
  count: number;
  storage: DeckStorage;
}

const CATEGORY_ORDER: Record<string, number> = {
  aggro: 0,
  control: 1,
  combo: 2,
  undefined: 3
};

export function classifyTier(metaShare: number): 1 | 2 | 3 {
  if (metaShare > TIER_THRESHOLDS.tier1) {
    return 1;
  }

  if (metaShare > TIER_THRESHOLDS.tier2) {
    return 2;
  }

  return 3;
}

export async function selectDecks(options: SelectOptions): Promise<DeckFile[]> {
  const decks = await options.storage.list({ format: options.format });
  const tierDecks = decks.filter((deck) => classifyTier(deck.metaShare ?? 0) === options.tier);
  const groupedDecks = new Map<string, DeckFile[]>();

  for (const deck of tierDecks) {
    const category = deck.category === 'aggro' || deck.category === 'control' || deck.category === 'combo'
      ? deck.category
      : 'undefined';
    const group = groupedDecks.get(category) ?? [];
    group.push(deck);
    groupedDecks.set(category, group);
  }

  const categories = [...groupedDecks.entries()]
    .map(([category, categoryDecks]) => ({
      category,
      decks: [...categoryDecks].sort((left, right) => (right.metaShare ?? 0) - (left.metaShare ?? 0))
    }))
    .sort((left, right) => {
      if (right.decks.length !== left.decks.length) {
        return right.decks.length - left.decks.length;
      }

      return CATEGORY_ORDER[left.category] - CATEGORY_ORDER[right.category];
    });

  const selected: DeckFile[] = [];

  while (selected.length < options.count) {
    let pickedAny = false;

    for (const category of categories) {
      if (selected.length >= options.count) {
        break;
      }

      const nextDeck = category.decks.shift();
      if (!nextDeck) {
        continue;
      }

      selected.push(nextDeck);
      pickedAny = true;
    }

    if (!pickedAny) {
      break;
    }
  }

  if (selected.length < options.count) {
    consola.warn(`Only ${selected.length} decks available for format=${options.format} tier=${options.tier}; requested ${options.count}`);
  }

  return selected;
}
