import { describe, expect, it, vi } from 'vitest';
import type { DeckStorage } from '../../storage/storage.interface.js';
import type { DeckFile } from '../../types/index.js';
import { DeckFileSchema } from '../../types/index.js';
import { getPedagogicalDecks, savePedagogicalDecks } from './pedagogical.service.js';

const expectedTeaches = new Map([
  ['Mono-Red Burn', ['aggro', 'mana_curve', 'direct_damage']],
  ['White Weenie', ['aggro', 'go_wide', 'combat_math']],
  ['Mono-Blue Control', ['control', 'counterspells', 'card_advantage']],
  ['Mono-Black Midrange', ['midrange', 'removal', 'hand_disruption']],
  ['Mono-Green Stompy', ['aggro', 'mana_ramp', 'big_creatures']],
  ['UW Control', ['control', 'two_color_mana', 'reactive_play']],
  ['Goblins', ['aggro', 'tribal_synergies', 'lord_effects']]
]);

function sumCards(cards: Array<{ quantity: number }>): number {
  return cards.reduce((total, card) => total + card.quantity, 0);
}

describe('getPedagogicalDecks', () => {
  it('returns 7 curated pedagogical decks with deterministic metadata', () => {
    const decks = getPedagogicalDecks();

    expect(decks).toHaveLength(7);
    expect(decks.map((deck) => deck.id)).toEqual([
      'pedagogical-mono-red-burn',
      'pedagogical-white-weenie',
      'pedagogical-mono-blue-control',
      'pedagogical-mono-black-midrange',
      'pedagogical-mono-green-stompy',
      'pedagogical-uw-control',
      'pedagogical-goblins'
    ]);

    for (const deck of decks) {
      expect(deck.format).toBe('casual');
      expect(deck.source).toBe('curated');
      expect(deck.pedagogical).toBe(true);
      expect(deck.scrapedAt).toBe('2026-03-09T00:00:00.000Z');
      expect(deck.teaches).toEqual(expectedTeaches.get(deck.name));
    }
  });

  it('builds 60-card decks with matching cardCount that validate against the schema', () => {
    const decks = getPedagogicalDecks();

    for (const deck of decks) {
      expect(sumCards(deck.cards)).toBe(60);
      expect(deck.cardCount).toBe(60);
      expect(DeckFileSchema.safeParse(deck).success).toBe(true);
    }
  });
});

describe('savePedagogicalDecks', () => {
  it('saves all curated decks to storage', async () => {
    const saveMock = vi.fn(async (_deck: DeckFile) => undefined);
    const storage: DeckStorage = {
      save: saveMock,
      load: async () => {
        throw new Error('Not implemented in test storage');
      },
      list: async () => [],
      exists: async () => false,
      delete: async () => undefined
    };

    await savePedagogicalDecks(storage);

    const savedDecks = saveMock.mock.calls.map(([deck]) => deck);
    expect(saveMock).toHaveBeenCalledTimes(7);
    expect(savedDecks.map((deck) => deck.id)).toEqual(getPedagogicalDecks().map((deck) => deck.id));
  });
});
