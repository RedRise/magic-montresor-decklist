import { describe, it, expect } from 'vitest';
import { inferDeckCategory } from './backfill-categories.service.js';
import type { DeckFile } from '../../types/index.js';
import type { CardData, CardLookup } from '../../scryfall/scryfall.service.js';

function makeCard(name: string, typeLine: string, manaValue: number): CardData {
  return {
    name,
    manaValue,
    manaCost: '',
    typeLine,
    colorIdentity: [],
    oracleText: '',
  };
}

function makeDeck(overrides: Partial<DeckFile> & { cards: DeckFile['cards'] }): DeckFile {
  return {
    id: 'test-deck',
    name: overrides.name ?? 'Test Deck',
    format: 'standard',
    source: 'test',
    scrapedAt: new Date().toISOString(),
    cardCount: overrides.cards.reduce((sum, c) => sum + c.quantity, 0),
    ...overrides,
  };
}

describe('inferDeckCategory', () => {
  it('classifies high-creature low-cmc deck as aggro', () => {
    const lookup: CardLookup = new Map([
      ['Goblin Guide', makeCard('Goblin Guide', 'Creature — Goblin', 1)],
      ['Lightning Bolt', makeCard('Lightning Bolt', 'Instant', 1)],
      ['Mountain', makeCard('Mountain', 'Basic Land — Mountain', 0)],
    ]);

    const deck = makeDeck({
      cards: [
        { name: 'Goblin Guide', quantity: 28 },
        { name: 'Lightning Bolt', quantity: 7 },
        { name: 'Mountain', quantity: 25 },
      ],
    });

    expect(inferDeckCategory(deck, lookup)).toBe('aggro');
  });

  it('classifies low-creature high-cmc deck as control', () => {
    const lookup: CardLookup = new Map([
      ['Counterspell', makeCard('Counterspell', 'Instant', 2)],
      ['Wrath of God', makeCard('Wrath of God', 'Sorcery', 4)],
      ['Wall of Omens', makeCard('Wall of Omens', 'Creature — Wall', 2)],
      ['Teferi', makeCard('Teferi', 'Legendary Planeswalker — Teferi', 5)],
      ['Island', makeCard('Island', 'Basic Land — Island', 0)],
    ]);

    const deck = makeDeck({
      cards: [
        { name: 'Counterspell', quantity: 12 },
        { name: 'Wrath of God', quantity: 8 },
        { name: 'Wall of Omens', quantity: 4 },
        { name: 'Teferi', quantity: 2 },
        { name: 'Island', quantity: 26 },
      ],
    });

    expect(inferDeckCategory(deck, lookup)).toBe('midrange');
  });

  it('classifies high-cmc low-creature deck as control when avgCmc >= 3.0', () => {
    const lookup: CardLookup = new Map([
      ['Counterspell', makeCard('Counterspell', 'Instant', 2)],
      ['Wrath of God', makeCard('Wrath of God', 'Sorcery', 4)],
      ['Sphinx', makeCard('Sphinx', 'Creature — Sphinx', 5)],
      ['Dissolve', makeCard('Dissolve', 'Instant', 3)],
      ['Island', makeCard('Island', 'Basic Land — Island', 0)],
    ]);

    const deck = makeDeck({
      cards: [
        { name: 'Counterspell', quantity: 8 },
        { name: 'Wrath of God', quantity: 8 },
        { name: 'Sphinx', quantity: 4 },
        { name: 'Dissolve', quantity: 6 },
        { name: 'Island', quantity: 26 },
      ],
    });

    expect(inferDeckCategory(deck, lookup)).toBe('control');
  });

  it('classifies high-creature low-cmc deck with planeswalkers as aggro', () => {
    const lookup: CardLookup = new Map([
      ['Tarmogoyf', makeCard('Tarmogoyf', 'Creature — Lhurgoyf', 2)],
      ['Thoughtseize', makeCard('Thoughtseize', 'Sorcery', 1)],
      ['Liliana', makeCard('Liliana', 'Legendary Planeswalker — Liliana', 3)],
      ['Swamp', makeCard('Swamp', 'Basic Land — Swamp', 0)],
    ]);

    const deck = makeDeck({
      cards: [
        { name: 'Tarmogoyf', quantity: 15 },
        { name: 'Thoughtseize', quantity: 8 },
        { name: 'Liliana', quantity: 4 },
        { name: 'Swamp', quantity: 24 },
      ],
    });

    expect(inferDeckCategory(deck, lookup)).toBe('aggro');
  });

  it('classifies moderate deck without extreme ratios as midrange', () => {
    const lookup: CardLookup = new Map([
      ['Knight', makeCard('Knight', 'Creature — Human Knight', 3)],
      ['Removal', makeCard('Removal', 'Instant', 2)],
      ['Enchant', makeCard('Enchant', 'Enchantment', 3)],
      ['Plains', makeCard('Plains', 'Basic Land — Plains', 0)],
    ]);

    const deck = makeDeck({
      cards: [
        { name: 'Knight', quantity: 12 },
        { name: 'Removal', quantity: 10 },
        { name: 'Enchant', quantity: 8 },
        { name: 'Plains', quantity: 24 },
      ],
    });

    expect(inferDeckCategory(deck, lookup)).toBe('midrange');
  });

  it('returns combo for deck with name containing "combo"', () => {
    const lookup: CardLookup = new Map();
    const deck = makeDeck({
      name: 'Jeskai Combo',
      cards: [
        { name: 'Card A', quantity: 30 },
        { name: 'Card B', quantity: 30 },
      ],
    });

    expect(inferDeckCategory(deck, lookup)).toBe('combo');
  });

  it('returns aggro for deck with name containing "burn"', () => {
    const lookup: CardLookup = new Map();
    const deck = makeDeck({
      name: 'Legacy Burn',
      cards: [
        { name: 'Card A', quantity: 30 },
        { name: 'Card B', quantity: 30 },
      ],
    });

    expect(inferDeckCategory(deck, lookup)).toBe('aggro');
  });

  it('returns null for deck with 5 or fewer cards', () => {
    const lookup: CardLookup = new Map();
    const deck = makeDeck({
      cards: [
        { name: 'Card A', quantity: 3 },
        { name: 'Card B', quantity: 2 },
      ],
    });

    expect(inferDeckCategory(deck, lookup)).toBeNull();
  });

  it('returns combo for very high avgCmc and low creatures', () => {
    const lookup: CardLookup = new Map([
      ['Omniscience', makeCard('Omniscience', 'Enchantment', 10)],
      ['Show and Tell', makeCard('Show and Tell', 'Sorcery', 3)],
      ['Emrakul', makeCard('Emrakul', 'Creature — Eldrazi', 15)],
      ['Island', makeCard('Island', 'Basic Land — Island', 0)],
    ]);

    const deck = makeDeck({
      cards: [
        { name: 'Omniscience', quantity: 4 },
        { name: 'Show and Tell', quantity: 12 },
        { name: 'Emrakul', quantity: 4 },
        { name: 'Island', quantity: 24 },
      ],
    });

    expect(inferDeckCategory(deck, lookup)).toBe('combo');
  });
});
