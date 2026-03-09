import { describe, it, expect } from 'vitest';
import { CardEntrySchema, DeckFileSchema, MetagameEntrySchema } from './schemas.js';
import { SUPPORTED_FORMATS, TIER_THRESHOLDS } from './formats.js';
import { z } from 'zod';

describe('CardEntrySchema', () => {
  it('should parse valid CardEntry', () => {
    const valid = { name: 'Lightning Bolt', quantity: 4 };
    const result = CardEntrySchema.parse(valid);
    expect(result.name).toBe('Lightning Bolt');
    expect(result.quantity).toBe(4);
  });

  it('should reject CardEntry with quantity = 0', () => {
    const invalid = { name: 'Lightning Bolt', quantity: 0 };
    expect(() => CardEntrySchema.parse(invalid)).toThrow(z.ZodError);
  });

  it('should reject CardEntry with negative quantity', () => {
    const invalid = { name: 'Lightning Bolt', quantity: -1 };
    expect(() => CardEntrySchema.parse(invalid)).toThrow(z.ZodError);
  });
});

describe('DeckFileSchema', () => {
  const validDeck = {
    id: 'standard-izzet-lessons-2026-03',
    name: 'Izzet Lessons',
    format: 'standard',
    source: 'mtggoldfish',
    scrapedAt: '2026-03-09T10:00:00Z',
    cardCount: 60,
    cards: [
      { name: 'Lightning Bolt', quantity: 4 },
      { name: 'Counterspell', quantity: 3 }
    ]
  };

  it('should parse valid DeckFile with all required fields', () => {
    const result = DeckFileSchema.parse(validDeck);
    expect(result.id).toBe('standard-izzet-lessons-2026-03');
    expect(result.name).toBe('Izzet Lessons');
    expect(result.format).toBe('standard');
    expect(result.cards).toHaveLength(2);
  });

  it('should reject DeckFile missing name', () => {
    const { name, ...invalid } = validDeck;
    expect(() => DeckFileSchema.parse(invalid)).toThrow(z.ZodError);
  });

  it('should reject DeckFile missing cards', () => {
    const { cards, ...invalid } = validDeck;
    expect(() => DeckFileSchema.parse(invalid)).toThrow(z.ZodError);
  });

  it('should accept DeckFile with empty cards array', () => {
    const deckWithEmptyCards = { ...validDeck, cards: [] };
    const result = DeckFileSchema.parse(deckWithEmptyCards);
    expect(result.cards).toHaveLength(0);
  });

  it('should accept optional fields (sourceUrl, tier, metaShare, category, reducedCards, pedagogical, teaches)', () => {
    const deckWithOptionals = {
      ...validDeck,
      sourceUrl: 'https://example.com/deck',
      tier: 1,
      metaShare: 0.12,
      category: 'aggro',
      reducedCards: [{ name: 'Lightning Bolt', quantity: 2 }],
      pedagogical: true,
      teaches: ['mana_curve', 'aggro']
    };
    const result = DeckFileSchema.parse(deckWithOptionals);
    expect(result.sourceUrl).toBe('https://example.com/deck');
    expect(result.tier).toBe(1);
    expect(result.metaShare).toBe(0.12);
    expect(result.category).toBe('aggro');
    expect(result.pedagogical).toBe(true);
    expect(result.teaches).toEqual(['mana_curve', 'aggro']);
  });
});

describe('MetagameEntrySchema', () => {
  const validMetagame = {
    archetype: 'Izzet Lessons',
    slug: 'standard-izzet-lessons-woe',
    metaShare: 0.12,
    deckCount: 554,
    colors: ['U', 'R'],
    format: 'standard',
    sourceUrl: 'https://example.com/archetype'
  };

  it('should parse valid MetagameEntry', () => {
    const result = MetagameEntrySchema.parse(validMetagame);
    expect(result.archetype).toBe('Izzet Lessons');
    expect(result.metaShare).toBe(0.12);
    expect(result.deckCount).toBe(554);
  });

  it('should store metaShare correctly (0.12 for 12%)', () => {
    const result = MetagameEntrySchema.parse(validMetagame);
    expect(result.metaShare).toBe(0.12);
  });

  it('should accept optional category field', () => {
    const withCategory = { ...validMetagame, category: 'control' };
    const result = MetagameEntrySchema.parse(withCategory);
    expect(result.category).toBe('control');
  });
});

describe('Format constants', () => {
  it('should have SUPPORTED_FORMATS with exactly ["standard", "modern", "pauper", "legacy"]', () => {
    expect(SUPPORTED_FORMATS).toEqual(['standard', 'modern', 'pauper', 'legacy']);
  });

  it('should have TIER_THRESHOLDS.tier1 === 0.05', () => {
    expect(TIER_THRESHOLDS.tier1).toBe(0.05);
  });

  it('should have TIER_THRESHOLDS.tier2 === 0.02', () => {
    expect(TIER_THRESHOLDS.tier2).toBe(0.02);
  });
});
