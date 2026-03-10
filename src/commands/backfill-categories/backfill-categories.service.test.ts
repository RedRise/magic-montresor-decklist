import { describe, expect, it } from 'vitest';
import type { CardData } from '../../scryfall/scryfall.service.js';
import type { DeckFile } from '../../types/index.js';
import { inferDeckCategory } from './backfill-categories.service.js';

function createDeck(name: string, cards: DeckFile['cards']): DeckFile {
  const cardCount = cards.reduce((total, card) => total + card.quantity, 0);

  return {
    id: name.toLowerCase().replace(/\s+/g, '-'),
    name,
    format: 'modern',
    source: 'mtggoldfish',
    scrapedAt: '2026-01-01T00:00:00.000Z',
    cardCount,
    cards,
  };
}

function addCard(lookup: Map<string, CardData>, name: string, manaValue: number, typeLine: string): void {
  lookup.set(name, {
    name,
    manaValue,
    typeLine,
    manaCost: '',
    colorIdentity: [],
    oracleText: '',
  });
}

describe('inferDeckCategory', () => {
  it('classifies creature-heavy low-curve decks as aggro', () => {
    const cardLookup = new Map<string, CardData>();
    addCard(cardLookup, 'Fast Creature', 1, 'Creature');
    addCard(cardLookup, 'Cheap Burn', 3, 'Instant');
    addCard(cardLookup, 'Mountain', 0, 'Basic Land - Mountain');

    const deck = createDeck('Mono Red Beats', [
      { name: 'Fast Creature', quantity: 28 },
      { name: 'Cheap Burn', quantity: 7 },
      { name: 'Mountain', quantity: 25 },
    ]);

    expect(inferDeckCategory(deck, cardLookup)).toBe('aggro');
  });

  it('classifies low-creature high-curve stacks as control', () => {
    const cardLookup = new Map<string, CardData>();
    addCard(cardLookup, 'Control Creature', 4, 'Creature');
    addCard(cardLookup, 'Counterspell Variant', 3, 'Instant');
    addCard(cardLookup, 'Island', 0, 'Basic Land - Island');

    const deck = createDeck('Azorius Stack', [
      { name: 'Control Creature', quantity: 4 },
      { name: 'Counterspell Variant', quantity: 24 },
      { name: 'Island', quantity: 32 },
    ]);

    expect(inferDeckCategory(deck, cardLookup)).toBe('control');
  });

  it('classifies moderate curve and creature ratio as midrange', () => {
    const cardLookup = new Map<string, CardData>();
    addCard(cardLookup, 'Value Creature', 3, 'Creature');
    addCard(cardLookup, 'Two Drop Spell', 2, 'Sorcery');
    addCard(cardLookup, 'Four Drop Spell', 4, 'Instant');
    addCard(cardLookup, 'Forest', 0, 'Basic Land - Forest');

    const deck = createDeck('Golgari Value', [
      { name: 'Value Creature', quantity: 15 },
      { name: 'Two Drop Spell', quantity: 10 },
      { name: 'Four Drop Spell', quantity: 5 },
      { name: 'Forest', quantity: 30 },
    ]);

    expect(inferDeckCategory(deck, cardLookup)).toBe('midrange');
  });

  it('uses name match for combo decks', () => {
    const cardLookup = new Map<string, CardData>();
    const deck = createDeck('Temur Combo Engine', [
      { name: 'Unknown Card', quantity: 30 },
      { name: 'Unknown Card 2', quantity: 30 },
    ]);

    expect(inferDeckCategory(deck, cardLookup)).toBe('combo');
  });

  it('uses name match for burn decks as aggro', () => {
    const cardLookup = new Map<string, CardData>();
    const deck = createDeck('Pioneer Burn', [
      { name: 'Unknown Card', quantity: 30 },
      { name: 'Unknown Card 2', quantity: 30 },
    ]);

    expect(inferDeckCategory(deck, cardLookup)).toBe('aggro');
  });

  it('documents that existing-category skip is handled by command layer', () => {
    const cardLookup = new Map<string, CardData>();
    addCard(cardLookup, 'Fast Creature', 1, 'Creature');
    addCard(cardLookup, 'Cheap Burn', 3, 'Instant');
    addCard(cardLookup, 'Mountain', 0, 'Basic Land - Mountain');

    const deck = createDeck('Already Tagged Deck', [
      { name: 'Fast Creature', quantity: 28 },
      { name: 'Cheap Burn', quantity: 7 },
      { name: 'Mountain', quantity: 25 },
    ]);
    deck.category = 'control';

    expect(inferDeckCategory(deck, cardLookup)).toBe('aggro');
  });

  it('returns null for decks with five cards or fewer', () => {
    const cardLookup = new Map<string, CardData>();
    addCard(cardLookup, 'Tiny Threat', 1, 'Creature');

    const deck = createDeck('Mini Deck', [{ name: 'Tiny Threat', quantity: 5 }]);

    expect(inferDeckCategory(deck, cardLookup)).toBeNull();
  });
});
