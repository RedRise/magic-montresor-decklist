import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { promises as fs } from 'fs';
import path from 'path';
import os from 'os';
import { JsonStorage } from './json-storage.js';
import type { DeckFile } from '../types/index.js';

function makeTestDeck(overrides: Partial<DeckFile> = {}): DeckFile {
  return {
    id: 'test-modern-burn-2026-03',
    name: 'Mono-Red Burn',
    format: 'modern',
    source: 'curated',
    scrapedAt: '2026-03-09T00:00:00.000Z',
    cardCount: 4,
    cards: [
      { name: 'Lightning Bolt', quantity: 4 },
    ],
    ...overrides,
  };
}

describe('JsonStorage', () => {
  let tmpDir: string;
  let storage: JsonStorage;

  beforeEach(async () => {
    tmpDir = path.join(os.tmpdir(), `mtg-test-${Date.now()}-${Math.random().toString(36).slice(2)}`);
    storage = new JsonStorage(tmpDir);
  });

  afterEach(async () => {
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it('saves and loads a deck (roundtrip)', async () => {
    const deck = makeTestDeck();
    await storage.save(deck);
    const loaded = await storage.load('test-modern-burn-2026-03');
    expect(loaded.id).toBe(deck.id);
    expect(loaded.name).toBe(deck.name);
    expect(loaded.format).toBe(deck.format);
    expect(loaded.cards).toEqual(deck.cards);
    expect(loaded.cardCount).toBe(deck.cardCount);
  });

  it('lists all decks in directory', async () => {
    await storage.save(makeTestDeck({ id: 'deck-1', name: 'Deck 1', format: 'standard' }));
    await storage.save(makeTestDeck({ id: 'deck-2', name: 'Deck 2', format: 'modern' }));
    const decks = await storage.list();
    expect(decks).toHaveLength(2);
  });

  it('filters by format', async () => {
    await storage.save(makeTestDeck({ id: 'standard-burn', name: 'Burn', format: 'standard' }));
    await storage.save(makeTestDeck({ id: 'modern-tron', name: 'Tron', format: 'modern' }));
    const standardDecks = await storage.list({ format: 'standard' });
    expect(standardDecks).toHaveLength(1);
    expect(standardDecks[0].format).toBe('standard');
  });

  it('filters by pedagogical flag', async () => {
    await storage.save(makeTestDeck({ id: 'ped-1', name: 'Pedagogical', pedagogical: true }));
    await storage.save(makeTestDeck({ id: 'comp-1', name: 'Competitive', pedagogical: false }));
    const pedDecks = await storage.list({ pedagogical: true });
    expect(pedDecks).toHaveLength(1);
    expect(pedDecks[0].pedagogical).toBe(true);
  });

  it('exists returns true for saved deck', async () => {
    await storage.save(makeTestDeck());
    expect(await storage.exists('test-modern-burn-2026-03')).toBe(true);
  });

  it('exists returns false for missing deck', async () => {
    expect(await storage.exists('nonexistent')).toBe(false);
  });

  it('rejects invalid deck (missing name)', async () => {
    const invalidDeck = { id: 'bad', format: 'modern', source: 'test', scrapedAt: '2026-03-09T00:00:00.000Z', cardCount: 0, cards: [] } as unknown as DeckFile;
    await expect(storage.save(invalidDeck)).rejects.toThrow();
  });

  it('list returns empty array for empty directory', async () => {
    const decks = await storage.list();
    expect(decks).toHaveLength(0);
  });

  it('filters by tier', async () => {
    await storage.save(makeTestDeck({ id: 'tier1-deck', name: 'Tier 1', tier: 1 }));
    await storage.save(makeTestDeck({ id: 'tier2-deck', name: 'Tier 2', tier: 2 }));
    const tier1Decks = await storage.list({ tier: 1 });
    expect(tier1Decks).toHaveLength(1);
    expect(tier1Decks[0].tier).toBe(1);
  });

  it('filters by category', async () => {
    await storage.save(makeTestDeck({ id: 'aggro-deck', name: 'Aggro', category: 'aggro' }));
    await storage.save(makeTestDeck({ id: 'control-deck', name: 'Control', category: 'control' }));
    const aggroDecks = await storage.list({ category: 'aggro' });
    expect(aggroDecks).toHaveLength(1);
    expect(aggroDecks[0].category).toBe('aggro');
  });

  it('combines multiple filters', async () => {
    await storage.save(makeTestDeck({ id: 'deck-1', format: 'standard', tier: 1, category: 'aggro' }));
    await storage.save(makeTestDeck({ id: 'deck-2', format: 'standard', tier: 2, category: 'aggro' }));
    await storage.save(makeTestDeck({ id: 'deck-3', format: 'modern', tier: 1, category: 'aggro' }));
    const filtered = await storage.list({ format: 'standard', tier: 1 });
    expect(filtered).toHaveLength(1);
    expect(filtered[0].id).toBe('deck-1');
  });

  it('preserves all DeckFile fields on roundtrip', async () => {
    const deck = makeTestDeck({
      id: 'full-deck',
      name: 'Full Deck',
      format: 'legacy',
      source: 'mtggoldfish',
      sourceUrl: 'https://example.com',
      tier: 1,
      metaShare: 0.08,
      category: 'control',
      scrapedAt: '2026-03-09T12:34:56.789Z',
      cardCount: 60,
      cards: [
        { name: 'Card A', quantity: 4 },
        { name: 'Card B', quantity: 2 },
      ],
      pedagogical: false,
      teaches: ['mana_curve'],
    });
    await storage.save(deck);
    const loaded = await storage.load('full-deck');
    expect(loaded).toEqual(deck);
  });

  it('delete removes a deck file', async () => {
    await storage.save(makeTestDeck({ id: 'to-delete' }));
    expect(await storage.exists('to-delete')).toBe(true);
    await storage.delete('to-delete');
    expect(await storage.exists('to-delete')).toBe(false);
  });

  it('list skips malformed JSON files', async () => {
    await storage.save(makeTestDeck({ id: 'valid-deck' }));
    await fs.writeFile(path.join(tmpDir, 'broken.json'), '{"id":"broken"', 'utf-8');

    const decks = await storage.list();

    expect(decks).toHaveLength(1);
    expect(decks[0].id).toBe('valid-deck');
  });

  it('list skips JSON files that do not match DeckFile schema', async () => {
    await storage.save(makeTestDeck({ id: 'valid-deck' }));
    await fs.writeFile(path.join(tmpDir, 'invalid-shape.json'), JSON.stringify({ id: 'oops' }), 'utf-8');

    const decks = await storage.list();

    expect(decks).toHaveLength(1);
    expect(decks[0].id).toBe('valid-deck');
  });
});
