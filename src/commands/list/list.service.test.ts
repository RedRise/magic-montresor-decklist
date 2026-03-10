import { describe, expect, it } from 'vitest';
import type { DeckStorage } from '../../storage/storage.interface.js';
import type { DeckFile } from '../../types/index.js';
import { listDecks } from './list.service.js';

function createDeck(overrides: Partial<DeckFile>): DeckFile {
  return {
    id: 'deck-id',
    name: 'Deck Name',
    format: 'standard',
    source: 'mtggoldfish',
    scrapedAt: new Date('2026-01-01T00:00:00.000Z').toISOString(),
    cardCount: 60,
    cards: [],
    ...overrides
  };
}

function createStorage(decks: DeckFile[]): DeckStorage {
  return {
    save: async () => undefined,
    load: async () => {
      throw new Error('Not implemented in test storage');
    },
    list: async (filters) => {
      // Filter by format
      let filtered = decks;
      if (filters?.format) {
        filtered = filtered.filter((d) => d.format === filters.format);
      }
      // Filter by category
      if (filters?.category) {
        filtered = filtered.filter((d) => d.category === filters.category);
      }
      // Filter by pedagogical
      if (filters?.pedagogical !== undefined) {
        filtered = filtered.filter((d) => (d.pedagogical ?? false) === filters.pedagogical);
      }
      return filtered;
    },
    exists: async () => false,
    delete: async () => undefined
  };
}

describe('listDecks', () => {
  it('returns empty array when no decks exist', async () => {
    const storage = createStorage([]);
    const result = await listDecks(storage);
    expect(result).toEqual([]);
  });

  it('maps DeckFile to DeckSummary with all required fields', async () => {
    const decks: DeckFile[] = [
      createDeck({
        id: 'standard-izzet-1',
        name: 'Izzet Lessons',
        format: 'standard',
        metaShare: 0.12,
        category: 'aggro',
        cardCount: 60,
        pedagogical: false
      })
    ];

    const storage = createStorage(decks);
    const result = await listDecks(storage);

    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({
      id: 'standard-izzet-1',
      name: 'Izzet Lessons',
      format: 'standard',
      tier: 1,
      category: 'aggro',
      cardCount: 60,
      hasReduced: false,
      pedagogical: false,
      metaShare: 0.12,
      colors: ['U', 'R']
    });
  });

  it('computes tier from metaShare using classifyTier', async () => {
    const decks: DeckFile[] = [
      createDeck({ id: 'tier1', name: 'Tier 1', metaShare: 0.12 }),
      createDeck({ id: 'tier2', name: 'Tier 2', metaShare: 0.05 }),
      createDeck({ id: 'tier3', name: 'Tier 3', metaShare: 0.01 })
    ];

    const storage = createStorage(decks);
    const result = await listDecks(storage);

    expect(result[0]?.tier).toBe(1);
    expect(result[1]?.tier).toBe(2);
    expect(result[2]?.tier).toBe(3);
  });

  it('sets hasReduced to true when reducedCards exist', async () => {
    const decks: DeckFile[] = [
      createDeck({
        id: 'with-reduced',
        name: 'With Reduced',
        reducedCards: [{ name: 'Card', quantity: 1 }]
      }),
      createDeck({
        id: 'without-reduced',
        name: 'Without Reduced',
        reducedCards: undefined
      })
    ];

    const storage = createStorage(decks);
    const result = await listDecks(storage);

    expect(result[0]?.hasReduced).toBe(true);
    expect(result[1]?.hasReduced).toBe(false);
  });

  it('sets hasReduced to false when reducedCards is empty array', async () => {
    const decks: DeckFile[] = [
      createDeck({
        id: 'empty-reduced',
        name: 'Empty Reduced',
        reducedCards: []
      })
    ];

    const storage = createStorage(decks);
    const result = await listDecks(storage);

    expect(result[0]?.hasReduced).toBe(false);
  });

  it('defaults pedagogical to false when undefined', async () => {
    const decks: DeckFile[] = [
      createDeck({ id: 'no-ped', name: 'No Ped', pedagogical: undefined }),
      createDeck({ id: 'ped-true', name: 'Ped True', pedagogical: true })
    ];

    const storage = createStorage(decks);
    const result = await listDecks(storage);

    expect(result[0]?.pedagogical).toBe(false);
    expect(result[1]?.pedagogical).toBe(true);
  });

  it('includes teaches array when pedagogical is true', async () => {
    const decks: DeckFile[] = [
      createDeck({
        id: 'teaches-deck',
        name: 'Teaching Deck',
        pedagogical: true,
        teaches: ['mana_curve', 'aggro']
      })
    ];

    const storage = createStorage(decks);
    const result = await listDecks(storage);

    expect(result[0]?.teaches).toEqual(['mana_curve', 'aggro']);
  });

  it('filters by format when provided', async () => {
    const decks: DeckFile[] = [
      createDeck({ id: 'standard-1', name: 'Standard Deck', format: 'standard' }),
      createDeck({ id: 'modern-1', name: 'Modern Deck', format: 'modern' })
    ];

    const storage = createStorage(decks);
    const result = await listDecks(storage, { format: 'standard' });

    expect(result).toHaveLength(1);
    expect(result[0]?.format).toBe('standard');
  });

  it('filters by category when provided', async () => {
    const decks: DeckFile[] = [
      createDeck({ id: 'aggro-1', name: 'Aggro', category: 'aggro' }),
      createDeck({ id: 'control-1', name: 'Control', category: 'control' })
    ];

    const storage = createStorage(decks);
    const result = await listDecks(storage, { category: 'aggro' });

    expect(result).toHaveLength(1);
    expect(result[0]?.category).toBe('aggro');
  });

  it('filters by pedagogical when provided', async () => {
    const decks: DeckFile[] = [
      createDeck({ id: 'ped-1', name: 'Pedagogical', pedagogical: true }),
      createDeck({ id: 'non-ped-1', name: 'Non-Pedagogical', pedagogical: false })
    ];

    const storage = createStorage(decks);
    const result = await listDecks(storage, { pedagogical: true });

    expect(result).toHaveLength(1);
    expect(result[0]?.pedagogical).toBe(true);
  });

  it('filters by tier when provided', async () => {
    const decks: DeckFile[] = [
      createDeck({ id: 'tier1-1', name: 'Tier 1', metaShare: 0.12 }),
      createDeck({ id: 'tier2-1', name: 'Tier 2', metaShare: 0.05 }),
      createDeck({ id: 'tier3-1', name: 'Tier 3', metaShare: 0.01 })
    ];

    const storage = createStorage(decks);
    const result = await listDecks(storage, { tier: 2 });

    expect(result).toHaveLength(1);
    expect(result[0]?.tier).toBe(2);
  });

  it('combines multiple filters (format + tier)', async () => {
    const decks: DeckFile[] = [
      createDeck({ id: 'std-t1', name: 'Standard T1', format: 'standard', metaShare: 0.12 }),
      createDeck({ id: 'std-t2', name: 'Standard T2', format: 'standard', metaShare: 0.05 }),
      createDeck({ id: 'mod-t1', name: 'Modern T1', format: 'modern', metaShare: 0.12 })
    ];

    const storage = createStorage(decks);
    const result = await listDecks(storage, { format: 'standard', tier: 1 });

    expect(result).toHaveLength(1);
    expect(result[0]?.id).toBe('std-t1');
  });

  it('sorts results alphabetically by name', async () => {
    const decks: DeckFile[] = [
      createDeck({ id: 'z-deck', name: 'Zebra Deck' }),
      createDeck({ id: 'a-deck', name: 'Aardvark Deck' }),
      createDeck({ id: 'm-deck', name: 'Monkey Deck' })
    ];

    const storage = createStorage(decks);
    const result = await listDecks(storage);

    expect(result.map((d) => d.name)).toEqual(['Aardvark Deck', 'Monkey Deck', 'Zebra Deck']);
  });

  it('handles 5 diverse decks with mixed filters', async () => {
    const decks: DeckFile[] = [
      createDeck({
        id: 'std-aggro-t1',
        name: 'Boros Aggro',
        format: 'standard',
        category: 'aggro',
        metaShare: 0.15,
        pedagogical: false
      }),
      createDeck({
        id: 'std-control-t2',
        name: 'Azorius Control',
        format: 'standard',
        category: 'control',
        metaShare: 0.04,
        pedagogical: false
      }),
      createDeck({
        id: 'mod-combo-t1',
        name: 'Murktide Combo',
        format: 'modern',
        category: 'combo',
        metaShare: 0.10,
        pedagogical: false
      }),
      createDeck({
        id: 'ped-deck',
        name: 'Teaching Aggro',
        format: 'standard',
        category: 'aggro',
        metaShare: 0.01,
        pedagogical: true,
        teaches: ['mana_curve']
      }),
      createDeck({
        id: 'std-control-t3',
        name: 'Dimir Control',
        format: 'standard',
        category: 'control',
        metaShare: 0.02,
        reducedCards: [{ name: 'Card', quantity: 1 }]
      })
    ];

    const storage = createStorage(decks);

    // Test: all decks
    const all = await listDecks(storage);
    expect(all).toHaveLength(5);

    // Test: standard only
    const standard = await listDecks(storage, { format: 'standard' });
    expect(standard).toHaveLength(4);

    // Test: tier 1 only
    const tier1 = await listDecks(storage, { tier: 1 });
    expect(tier1).toHaveLength(2);

    // Test: pedagogical only
    const ped = await listDecks(storage, { pedagogical: true });
    expect(ped).toHaveLength(1);
    expect(ped[0]?.name).toBe('Teaching Aggro');

    // Test: standard + aggro
    const stdAggro = await listDecks(storage, { format: 'standard', category: 'aggro' });
    expect(stdAggro).toHaveLength(2);
    expect(stdAggro.map((d) => d.name)).toEqual(['Boros Aggro', 'Teaching Aggro']);
  });
});
