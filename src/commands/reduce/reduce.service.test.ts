import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildCardLookup } from '../../scryfall/scryfall.service.js';
import type { DeckFile } from '../../types/index.js';
import { reduceDeck } from './reduce.service.js';

function loadJsonFixture<T>(fileName: string): T {
  const fixturePath = path.join(process.cwd(), 'src', 'test', 'fixtures', fileName);
  return JSON.parse(readFileSync(fixturePath, 'utf-8')) as T;
}

function sumCards(cards: Array<{ quantity: number }>): number {
  return cards.reduce((total, card) => total + card.quantity, 0);
}

describe('reduceDeck', () => {
  it('produces exactly 40 cards in reducedCards', () => {
    const deck = loadJsonFixture<DeckFile>('sample-deck-60.json');
    const scryfallCards = loadJsonFixture<unknown[]>('scryfall-cards-sample.json');
    const reduced = reduceDeck(deck, buildCardLookup(scryfallCards));

    expect(reduced.reducedCards).toBeDefined();
    expect(sumCards(reduced.reducedCards ?? [])).toBe(40);
  });

  it('keeps reduced land count between 15 and 18', () => {
    const deck = loadJsonFixture<DeckFile>('sample-deck-60.json');
    const scryfallCards = loadJsonFixture<unknown[]>('scryfall-cards-sample.json');
    const lookup = buildCardLookup(scryfallCards);
    const reduced = reduceDeck(deck, lookup);

    const reducedLands = (reduced.reducedCards ?? []).reduce((total, card) => {
      const typeLine = lookup.get(card.name)?.typeLine ?? '';
      return /land/i.test(typeLine) ? total + card.quantity : total;
    }, 0);

    expect(reducedLands).toBeGreaterThanOrEqual(15);
    expect(reducedLands).toBeLessThanOrEqual(18);
  });

  it('retains at least two copies of each original 4-of card', () => {
    const deck = loadJsonFixture<DeckFile>('sample-deck-60.json');
    const scryfallCards = loadJsonFixture<unknown[]>('scryfall-cards-sample.json');
    const reduced = reduceDeck(deck, buildCardLookup(scryfallCards));
    const reducedMap = new Map((reduced.reducedCards ?? []).map((card) => [card.name, card.quantity]));

    for (const originalCard of deck.cards.filter((card) => card.quantity >= 4)) {
      expect(reducedMap.get(originalCard.name) ?? 0).toBeGreaterThanOrEqual(2);
    }
  });

  it('does not modify the original cards array', () => {
    const deck = loadJsonFixture<DeckFile>('sample-deck-60.json');
    const originalCardsSnapshot = JSON.parse(JSON.stringify(deck.cards));
    const scryfallCards = loadJsonFixture<unknown[]>('scryfall-cards-sample.json');

    reduceDeck(deck, buildCardLookup(scryfallCards));

    expect(deck.cards).toEqual(originalCardsSnapshot);
  });

  it('returns deck unchanged when already at or below 40 cards', () => {
    const deck = loadJsonFixture<DeckFile>('sample-deck-60.json');
    const fortyCardDeck: DeckFile = {
      ...deck,
      cards: deck.cards.map((card) => ({ ...card })),
      cardCount: 40,
    };

    fortyCardDeck.cards = [
      { name: 'Mountain', quantity: 16 },
      { name: 'Lightning Bolt', quantity: 4 },
      { name: 'Goblin Guide', quantity: 4 },
      { name: 'Monastery Swiftspear', quantity: 4 },
      { name: 'Lava Spike', quantity: 4 },
      { name: 'Rift Bolt', quantity: 4 },
      { name: 'Skullcrack', quantity: 4 },
    ];

    const lookup = buildCardLookup(loadJsonFixture<unknown[]>('scryfall-cards-sample.json'));
    const result = reduceDeck(fortyCardDeck, lookup);

    expect(result).toBe(fortyCardDeck);
    expect(result.reducedCards).toBeUndefined();
  });
});
