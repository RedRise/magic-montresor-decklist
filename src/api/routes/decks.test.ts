import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../context.js', () => {
  const mockStorage = {
    list: vi.fn(),
    load: vi.fn(),
    save: vi.fn(),
    exists: vi.fn(),
    delete: vi.fn()
  };
  const mockCardLookup = new Map();

  return {
    getStorage: () => mockStorage,
    getCardLookup: () => mockCardLookup
  };
});

vi.mock('../../commands/reduce/reduce.service.js', () => ({
  reduceDeck: vi.fn((deck) => {
    deck.reducedCards = [{ name: 'Lightning Bolt', quantity: 40 }];
    return deck;
  })
}));

import { Hono } from 'hono';
import { reduceDeck } from '../../commands/reduce/reduce.service.js';
import { getCardLookup, getStorage } from '../context.js';
import type { DeckFile } from '../../types/index.js';
import { errorHandler } from '../middleware/error-handler.js';
import { deckRoutes } from './decks.js';

function createDeck(overrides: Partial<DeckFile> = {}): DeckFile {
  return {
    id: 'modern-burn',
    name: 'Modern Burn',
    format: 'modern',
    source: 'mtggoldfish',
    scrapedAt: '2026-01-01T00:00:00.000Z',
    cardCount: 60,
    cards: [
      { name: 'Mountain', quantity: 20 },
      { name: 'Lightning Bolt', quantity: 4 },
      { name: 'Lava Spike', quantity: 4 },
      { name: 'Monastery Swiftspear', quantity: 4 },
      { name: 'Skewer the Critics', quantity: 4 },
      { name: 'Rift Bolt', quantity: 4 },
      { name: 'Searing Blaze', quantity: 4 },
      { name: 'Goblin Guide', quantity: 4 },
      { name: 'Roiling Vortex', quantity: 4 },
      { name: 'Boros Charm', quantity: 4 },
      { name: 'Eidolon of the Great Revel', quantity: 4 }
    ],
    ...overrides
  };
}

describe('deckRoutes', () => {
  let testApp: Hono;
  const storage = getStorage() as any;
  const cardLookup = getCardLookup();

  beforeEach(() => {
    testApp = new Hono();
    testApp.use('/api/*', errorHandler);
    testApp.route('', deckRoutes);

    vi.clearAllMocks();

    storage.list.mockResolvedValue([]);
    storage.load.mockResolvedValue(createDeck());
    storage.save.mockResolvedValue(undefined);
    storage.exists.mockResolvedValue(true);
    storage.delete.mockResolvedValue(undefined);

    cardLookup.clear();
    cardLookup.set('Mountain', {
      name: 'Mountain',
      manaValue: 0,
      manaCost: '',
      typeLine: 'Basic Land - Mountain',
      colorIdentity: ['R'],
      oracleText: ''
    });
    cardLookup.set('Lightning Bolt', {
      name: 'Lightning Bolt',
      manaValue: 1,
      manaCost: '{R}',
      typeLine: 'Instant',
      colorIdentity: ['R'],
      oracleText: ''
    });
  });

  it('GET /api/decks returns array of deck summaries', async () => {
    storage.list.mockResolvedValue([createDeck()]);

    const res = await testApp.request('http://localhost/api/decks');

    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data).toHaveLength(1);
    expect(data[0]).toMatchObject({
      id: 'modern-burn',
      name: 'Modern Burn',
      format: 'modern'
    });
    expect(data[0].cards).toBeUndefined();
  });

  it('GET /api/decks?format=modern filters correctly', async () => {
    storage.list.mockImplementation(async (filters: { format?: string } | undefined) => {
      const decks = [
        createDeck({ id: 'modern-burn', format: 'modern' }),
        createDeck({ id: 'legacy-burn', format: 'legacy' })
      ];
      if (!filters?.format) {
        return decks;
      }
      return decks.filter((deck) => deck.format === filters.format);
    });

    const res = await testApp.request('http://localhost/api/decks?format=modern');

    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data).toHaveLength(1);
    expect(data[0].format).toBe('modern');
  });

  it('GET /api/formats/status returns booleans by format', async () => {
    storage.list.mockImplementation(async (filters: { format?: string } | undefined) => {
      if (filters?.format === 'standard') {
        return [];
      }
      if (filters?.format === 'modern') {
        return [createDeck({ format: 'modern' })];
      }
      if (filters?.format === 'pauper') {
        return [];
      }
      if (filters?.format === 'legacy') {
        return [createDeck({ format: 'legacy' })];
      }
      return [];
    });

    const res = await testApp.request('http://localhost/api/formats/status');

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      standard: false,
      modern: true,
      pauper: false,
      legacy: true
    });
  });

  it('GET /api/decks/:id returns deck with manaCurve', async () => {
    storage.load.mockResolvedValue(createDeck({ cards: [{ name: 'Mountain', quantity: 20 }, { name: 'Lightning Bolt', quantity: 4 }] }));

    const res = await testApp.request('http://localhost/api/decks/modern-burn');

    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.id).toBe('modern-burn');
    expect(data.manaCurve).toEqual({ '0': 0, '1': 4, '2': 0, '3': 0, '4': 0, '5+': 0 });
  });

  it('GET /api/decks/:id returns enriched card fields', async () => {
    storage.load.mockResolvedValue(createDeck({ cards: [{ name: 'Mountain', quantity: 20 }, { name: 'Lightning Bolt', quantity: 4 }] }));

    const res = await testApp.request('http://localhost/api/decks/modern-burn');
    const data = await res.json();

    const mountain = data.cards.find((c: { name: string }) => c.name === 'Mountain');
    expect(mountain).toBeDefined();
    expect(mountain.typeLine).toBe('Basic Land - Mountain');
    expect(mountain.manaCost).toBe('');
    expect(mountain.colorIdentity).toEqual(['R']);
    expect(mountain.category).toBe('land');

    const bolt = data.cards.find((c: { name: string }) => c.name === 'Lightning Bolt');
    expect(bolt).toBeDefined();
    expect(bolt.typeLine).toBe('Instant');
    expect(bolt.manaCost).toBe('{R}');
    expect(bolt.colorIdentity).toEqual(['R']);
    expect(bolt.category).toBe('instant-sorcery');
  });

  it('GET /api/decks/:id returns avgCmc computed from non-land cards', async () => {
    storage.load.mockResolvedValue(createDeck({ cards: [{ name: 'Mountain', quantity: 20 }, { name: 'Lightning Bolt', quantity: 4 }] }));

    const res = await testApp.request('http://localhost/api/decks/modern-burn');
    const data = await res.json();

    expect(data.avgCmc).toBe(1);
  });

  it('GET /api/decks/:id returns colors derived from card colorIdentity', async () => {
    storage.load.mockResolvedValue(createDeck({ cards: [{ name: 'Mountain', quantity: 20 }, { name: 'Lightning Bolt', quantity: 4 }] }));

    const res = await testApp.request('http://localhost/api/decks/modern-burn');
    const data = await res.json();

    expect(data.colors).toEqual(['R']);
  });

  it('GET /api/decks/:id uses fallback values for cards not in lookup', async () => {
    storage.load.mockResolvedValue(createDeck({ cards: [{ name: 'Unknown Card XYZ', quantity: 4 }] }));

    const res = await testApp.request('http://localhost/api/decks/modern-burn');
    const data = await res.json();

    expect(res.status).toBe(200);
    const unknown = data.cards[0];
    expect(unknown.typeLine).toBe('Unknown');
    expect(unknown.manaCost).toBe('');
    expect(unknown.colorIdentity).toEqual([]);
    expect(unknown.category).toBe('instant-sorcery');
    expect(data.avgCmc).toBe(0);
    expect(data.colors).toEqual([]);
  });

  it('GET /api/decks/nonexistent returns 404', async () => {
    storage.exists.mockResolvedValue(false);

    const res = await testApp.request('http://localhost/api/decks/nonexistent');

    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: 'Not found' });
  });

  it('DELETE /api/decks/:id returns 204', async () => {
    storage.exists.mockResolvedValue(true);

    const res = await testApp.request(new Request('http://localhost/api/decks/modern-burn', { method: 'DELETE' }));

    expect(res.status).toBe(204);
    expect(storage.delete).toHaveBeenCalledWith('modern-burn');
  });

  it('DELETE /api/decks/nonexistent returns 404', async () => {
    storage.exists.mockResolvedValue(false);

    const res = await testApp.request(new Request('http://localhost/api/decks/nonexistent', { method: 'DELETE' }));

    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: 'Not found' });
  });

  it('PUT /api/decks/:id/reduced-cards valid payload returns 200', async () => {
    const deck = createDeck({ cards: [{ name: 'Mountain', quantity: 20 }, { name: 'Lightning Bolt', quantity: 20 }, { name: 'Lava Spike', quantity: 20 }] });
    storage.load.mockResolvedValue(deck);

    const res = await testApp.request(new Request('http://localhost/api/decks/modern-burn/reduced-cards', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        reducedCards: [
          { name: 'Mountain', quantity: 18 },
          { name: 'Lightning Bolt', quantity: 12 },
          { name: 'Lava Spike', quantity: 10 }
        ]
      })
    }));

    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.reducedCards).toHaveLength(3);
    expect(storage.save).toHaveBeenCalled();
  });

  it('PUT /api/decks/:id/reduced-cards rejects totals not equal to 40', async () => {
    storage.load.mockResolvedValue(createDeck({ cards: [{ name: 'Mountain', quantity: 30 }, { name: 'Lightning Bolt', quantity: 30 }] }));

    const res = await testApp.request(new Request('http://localhost/api/decks/modern-burn/reduced-cards', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        reducedCards: [
          { name: 'Mountain', quantity: 20 },
          { name: 'Lightning Bolt', quantity: 10 }
        ]
      })
    }));

    expect(res.status).toBe(400);
  });

  it('PUT /api/decks/:id/reduced-cards rejects unknown card names', async () => {
    storage.load.mockResolvedValue(createDeck({ cards: [{ name: 'Mountain', quantity: 20 }, { name: 'Lightning Bolt', quantity: 20 }, { name: 'Lava Spike', quantity: 20 }] }));

    const res = await testApp.request(new Request('http://localhost/api/decks/modern-burn/reduced-cards', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        reducedCards: [
          { name: 'Mountain', quantity: 20 },
          { name: 'Lightning Bolt', quantity: 10 },
          { name: 'Unknown Card', quantity: 10 }
        ]
      })
    }));

    expect(res.status).toBe(400);
  });

  it('PUT /api/decks/:id/reduced-cards rejects quantities greater than original', async () => {
    storage.load.mockResolvedValue(createDeck({ cards: [{ name: 'Mountain', quantity: 10 }, { name: 'Lightning Bolt', quantity: 30 }, { name: 'Lava Spike', quantity: 20 }] }));

    const res = await testApp.request(new Request('http://localhost/api/decks/modern-burn/reduced-cards', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        reducedCards: [
          { name: 'Mountain', quantity: 20 },
          { name: 'Lightning Bolt', quantity: 10 },
          { name: 'Lava Spike', quantity: 10 }
        ]
      })
    }));

    expect(res.status).toBe(400);
  });

  it('POST /api/decks/:id/reduce returns 200 and saves reduced deck', async () => {
    const deck = createDeck({ reducedCards: undefined });
    storage.load.mockResolvedValue(deck);

    const res = await testApp.request(new Request('http://localhost/api/decks/modern-burn/reduce', { method: 'POST' }));

    expect(res.status).toBe(200);
    expect(reduceDeck).toHaveBeenCalledTimes(1);
    expect(storage.save).toHaveBeenCalledTimes(1);
    const savedDeck = storage.save.mock.calls[0][0] as DeckFile;
    expect(savedDeck).not.toBe(deck);
    expect(savedDeck.reducedCards).toEqual([{ name: 'Lightning Bolt', quantity: 40 }]);
    expect(deck.reducedCards).toBeUndefined();
  });

  it('POST /api/decks/:id/reduce returns 409 when reducedCards already exists without overwrite', async () => {
    storage.load.mockResolvedValue(createDeck({ reducedCards: [{ name: 'Lightning Bolt', quantity: 40 }] }));

    const res = await testApp.request(new Request('http://localhost/api/decks/modern-burn/reduce', { method: 'POST' }));

    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ error: 'Deck already has a 40-card version. Use ?overwrite=true to replace.' });
    expect(reduceDeck).not.toHaveBeenCalled();
  });

  it('POST /api/decks/:id/reduce with overwrite=true returns 200', async () => {
    storage.load.mockResolvedValue(createDeck({ reducedCards: [{ name: 'Mountain', quantity: 40 }] }));

    const res = await testApp.request(new Request('http://localhost/api/decks/modern-burn/reduce?overwrite=true', { method: 'POST' }));

    expect(res.status).toBe(200);
    expect(reduceDeck).toHaveBeenCalledTimes(1);
  });
});
