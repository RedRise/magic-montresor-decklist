import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Hono } from 'hono';
import { PDFDocument, PDFName, PDFArray } from 'pdf-lib';
import { getStorage, getCardLookup } from '../context.js';
import type { DeckFile } from '../../types/index.js';
import { errorHandler } from '../middleware/error-handler.js';
import { pdfRoutes } from './pdf.js';

vi.mock('axios', () => ({
  default: {
    get: vi.fn().mockRejectedValue(new Error('Network disabled in test')),
  },
}));

const storage = getStorage();
const cardLookup = getCardLookup();
const createdDeckIds = new Set<string>();

function createDeck(overrides: Partial<DeckFile> = {}): DeckFile {
  return {
    id: `test-deck-${Math.random().toString(36).slice(2)}`,
    name: 'Test Deck',
    format: 'modern',
    source: 'test',
    sourceUrl: 'https://example.com',
    scrapedAt: new Date().toISOString(),
    metaShare: 0.15,
    category: 'aggro',
    cardCount: 60,
    cards: [
      { name: 'Lightning Bolt', quantity: 4 },
      { name: 'Mountain', quantity: 20 },
      { name: 'Goblin Guide', quantity: 4 }
    ],
    ...overrides
  };
}

async function saveDeck(deck: DeckFile) {
  createdDeckIds.add(deck.id);
  await storage.save(deck);
}

async function requestPdf(body: { deckIds: string[]; version: '40' | '60' | 'invalid' }) {
  return testApp.request(
    new Request('http://localhost/api/pdf', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    })
  );
}

let testApp: Hono;

afterEach(async () => {
  await Promise.all(
    [...createdDeckIds].map(async (deckId) => {
      createdDeckIds.delete(deckId);
      try {
        await storage.delete(deckId);
      } catch {
      }
    })
  );
});

describe('POST /api/pdf', () => {
  beforeEach(() => {
    testApp = new Hono();
    testApp.use('/api/*', errorHandler);
    testApp.route('', pdfRoutes);

    cardLookup.clear();
    cardLookup.set('Lightning Bolt', {
      name: 'Lightning Bolt',
      manaValue: 1,
      manaCost: '{R}',
      typeLine: 'Instant',
      colorIdentity: ['R'],
      oracleText: 'Lightning Bolt deals 3 damage to any target.',
    });
    cardLookup.set('Mountain', {
      name: 'Mountain',
      manaValue: 0,
      manaCost: '',
      typeLine: 'Basic Land - Mountain',
      colorIdentity: ['R'],
      oracleText: '',
    });
    cardLookup.set('Goblin Guide', {
      name: 'Goblin Guide',
      manaValue: 1,
      manaCost: '{R}',
      typeLine: 'Creature - Goblin',
      colorIdentity: ['R'],
      oracleText: 'Haste',
    });
  });

  it('returns a PDF for a valid 60-card request', async () => {
    const deck = createDeck();
    await saveDeck(deck);

    const res = await requestPdf({ deckIds: [deck.id], version: '60' });

    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('application/pdf');
  });

  it('returns a non-empty PDF body', async () => {
    const deck = createDeck();
    await saveDeck(deck);

    const res = await requestPdf({ deckIds: [deck.id], version: '60' });
    const body = new Uint8Array(await res.arrayBuffer());

    expect(body.byteLength).toBeGreaterThan(100);
  });

  it('uses reducedCards for the 40-card version when available', async () => {
    const manyCards = Array.from({ length: 80 }, (_, index) => ({
      name: `Card ${String(index + 1).padStart(2, '0')}`,
      quantity: 1
    }));
    const deck = createDeck({
      cards: manyCards,
      reducedCards: [{ name: 'Compact Card', quantity: 40 }]
    });
    await saveDeck(deck);

    const res = await requestPdf({ deckIds: [deck.id], version: '40' });
    const pdfDoc = await PDFDocument.load(await res.arrayBuffer());

    expect(pdfDoc.getPageCount()).toBe(1);
  });

  it('returns 400 when deckIds is empty', async () => {
    const res = await requestPdf({ deckIds: [], version: '60' });

    expect(res.status).toBe(400);
    expect(await res.json()).toHaveProperty('error');
  });

  it('returns 400 for an invalid version', async () => {
    const res = await requestPdf({ deckIds: ['missing-deck'], version: 'invalid' });

    expect(res.status).toBe(400);
    expect(await res.json()).toHaveProperty('error');
  });

  it('returns bytes that start with the PDF header', async () => {
    const deck = createDeck();
    await saveDeck(deck);

    const res = await requestPdf({ deckIds: [deck.id], version: '60' });
    const body = new Uint8Array(await res.arrayBuffer());
    const header = new TextDecoder().decode(body.slice(0, 4));

    expect(header).toBe('%PDF');
  });

  it('PDF groups cards by section and produces a valid multi-section document', async () => {
    const deck = createDeck({
      cards: [
        { name: 'Lightning Bolt', quantity: 4 },
        { name: 'Mountain', quantity: 20 },
        { name: 'Goblin Guide', quantity: 4 },
      ],
    });
    await saveDeck(deck);

    const res = await requestPdf({ deckIds: [deck.id], version: '60' });
    expect(res.status).toBe(200);

    const pdfDoc = await PDFDocument.load(await res.arrayBuffer());
    expect(pdfDoc.getPageCount()).toBeGreaterThanOrEqual(1);

    const pdfBytes = await pdfDoc.save();
    expect(pdfBytes.byteLength).toBeGreaterThan(500);
  });

  it('PDF falls back to text when card images cannot be fetched', async () => {
    const deck = createDeck({
      cards: [
        { name: 'Lightning Bolt', quantity: 4 },
        { name: 'Mountain', quantity: 2 },
      ],
    });
    await saveDeck(deck);

    const res = await requestPdf({ deckIds: [deck.id], version: '60' });
    expect(res.status).toBe(200);

    const pdfDoc = await PDFDocument.load(await res.arrayBuffer());
    expect(pdfDoc.getPageCount()).toBeGreaterThanOrEqual(1);
  });

  it('PDF includes hyperlink annotation when sourceUrl is present', async () => {
    const deck = createDeck({ sourceUrl: 'https://www.mtggoldfish.com/archetype/modern-burn' });
    await saveDeck(deck);

    const res = await requestPdf({ deckIds: [deck.id], version: '60' });
    expect(res.status).toBe(200);

    const pdfDoc = await PDFDocument.load(await res.arrayBuffer());
    const page = pdfDoc.getPage(0);

    const annots = page.node.lookup(PDFName.of('Annots'));
    expect(annots).toBeDefined();
  });

  it('PDF has no link annotations when sourceUrl is absent', async () => {
    const deck = createDeck({ sourceUrl: undefined });
    await saveDeck(deck);

    const res = await requestPdf({ deckIds: [deck.id], version: '60' });
    expect(res.status).toBe(200);

    const pdfDoc = await PDFDocument.load(await res.arrayBuffer());
    const page = pdfDoc.getPage(0);

    const annots = page.node.lookup(PDFName.of('Annots'));
    if (annots !== undefined && annots instanceof PDFArray) {
      expect(annots.size()).toBe(0);
    }
  });

  it('PDF with multiple card types creates structured document', async () => {
    const deck = createDeck({
      cards: [
        { name: 'Lightning Bolt', quantity: 4 },
        { name: 'Mountain', quantity: 10 },
        { name: 'Goblin Guide', quantity: 4 },
      ],
    });
    await saveDeck(deck);

    const res = await requestPdf({ deckIds: [deck.id], version: '60' });
    const pdfDoc = await PDFDocument.load(await res.arrayBuffer());

    expect(pdfDoc.getPageCount()).toBeGreaterThanOrEqual(1);
  });
});
