import { describe, expect, it, vi } from 'vitest';
import { consola } from 'consola';
import type { DeckStorage } from '../../storage/storage.interface.js';
import type { DeckFile, SupportedFormat } from '../../types/index.js';
import { classifyTier, selectDecks } from './generate.service.js';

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
    list: async () => decks,
    exists: async () => false,
    delete: async () => undefined
  };
}

describe('classifyTier', () => {
  it('returns tier 1 for meta share above tier1 threshold', () => {
    expect(classifyTier(0.08)).toBe(1);
  });

  it('returns tier 2 for meta share above tier2 threshold', () => {
    expect(classifyTier(0.03)).toBe(2);
  });

  it('returns tier 3 for meta share at or below tier2 threshold', () => {
    expect(classifyTier(0.01)).toBe(3);
  });
});

describe('selectDecks', () => {
  it('selects one deck per aggro/control/combo category when count is 3', async () => {
    const decks: DeckFile[] = [
      createDeck({ id: 'aggro-1', name: 'Aggro 1', category: 'aggro', metaShare: 0.12 }),
      createDeck({ id: 'control-1', name: 'Control 1', category: 'control', metaShare: 0.11 }),
      createDeck({ id: 'combo-1', name: 'Combo 1', category: 'combo', metaShare: 0.1 })
    ];

    const selected = await selectDecks({
      format: 'standard',
      tier: 1,
      count: 3,
      storage: createStorage(decks)
    });

    expect(selected).toHaveLength(3);
    expect(new Set(selected.map((deck) => deck.category))).toEqual(new Set(['aggro', 'control', 'combo']));
  });

  it('fills round-robin across two categories when selecting 4 decks', async () => {
    const decks: DeckFile[] = [
      createDeck({ id: 'aggro-1', category: 'aggro', metaShare: 0.14 }),
      createDeck({ id: 'aggro-2', category: 'aggro', metaShare: 0.09 }),
      createDeck({ id: 'control-1', category: 'control', metaShare: 0.13 }),
      createDeck({ id: 'control-2', category: 'control', metaShare: 0.08 })
    ];

    const selected = await selectDecks({
      format: 'standard',
      tier: 1,
      count: 4,
      storage: createStorage(decks)
    });

    expect(selected.map((deck) => deck.id)).toEqual(['aggro-1', 'control-1', 'aggro-2', 'control-2']);
  });

  it('warns and returns all available decks when requested count exceeds available decks', async () => {
    const warnSpy = vi.spyOn(consola, 'warn').mockImplementation(() => undefined);
    const decks: DeckFile[] = [
      createDeck({ id: 'aggro-1', category: 'aggro', metaShare: 0.12 }),
      createDeck({ id: 'control-1', category: 'control', metaShare: 0.11 }),
      createDeck({ id: 'combo-1', category: 'combo', metaShare: 0.1 })
    ];

    const selected = await selectDecks({
      format: 'standard',
      tier: 1,
      count: 5,
      storage: createStorage(decks)
    });

    expect(selected).toHaveLength(3);
    expect(warnSpy).toHaveBeenCalledOnce();
    expect(warnSpy.mock.calls[0]?.[0]).toContain('Only 3 decks available');
  });

  it('treats decks with undefined category as a separate group', async () => {
    const decks: DeckFile[] = [
      createDeck({ id: 'aggro-1', category: 'aggro', metaShare: 0.12 }),
      createDeck({ id: 'aggro-2', category: 'aggro', metaShare: 0.1 }),
      createDeck({ id: 'unknown-1', category: undefined, metaShare: 0.09 })
    ];

    const selected = await selectDecks({
      format: 'standard',
      tier: 1,
      count: 3,
      storage: createStorage(decks)
    });

    expect(selected.map((deck) => deck.id)).toEqual(['aggro-1', 'unknown-1', 'aggro-2']);
  });

  it('loads decks from storage scoped by requested format', async () => {
    const decks: DeckFile[] = [createDeck({ id: 'aggro-1', category: 'aggro', metaShare: 0.12 })];
    const listSpy = vi.fn(async () => decks);
    const storage: DeckStorage = {
      save: async () => undefined,
      load: async () => {
        throw new Error('Not implemented in test storage');
      },
      list: listSpy,
      exists: async () => false,
      delete: async () => undefined
    };

    const format: SupportedFormat = 'modern';
    await selectDecks({ format, tier: 1, count: 1, storage });

    expect(listSpy).toHaveBeenCalledWith({ format });
  });
});
