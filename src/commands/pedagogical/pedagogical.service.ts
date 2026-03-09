import type { DeckStorage } from '../../storage/storage.interface.js';
import type { DeckFile } from '../../types/index.js';
import { PEDAGOGICAL_DECKS } from './deck-data.js';

export function getPedagogicalDecks(): DeckFile[] {
  return PEDAGOGICAL_DECKS.map((deck) => ({
    ...deck,
    cards: deck.cards.map((card) => ({ ...card })),
    teaches: deck.teaches ? [...deck.teaches] : undefined
  }));
}

export async function savePedagogicalDecks(storage: DeckStorage): Promise<void> {
  for (const deck of getPedagogicalDecks()) {
    await storage.save(deck);
  }
}
