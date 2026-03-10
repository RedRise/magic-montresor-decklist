import { describe, it, expect } from 'vitest';
import { z } from 'zod';
import {
  ReducedCardsBodySchema,
  GenerateBodySchema,
  PdfBodySchema,
  ScrapeParamsSchema
} from './schemas.js';

describe('ReducedCardsBodySchema', () => {
  it('should parse valid reducedCards array', () => {
    const valid = {
      reducedCards: [
        { name: 'Lightning Bolt', quantity: 2 },
        { name: 'Counterspell', quantity: 1 }
      ]
    };
    const result = ReducedCardsBodySchema.parse(valid);
    expect(result.reducedCards).toHaveLength(2);
    expect(result.reducedCards[0].name).toBe('Lightning Bolt');
  });

  it('should reject reducedCards with empty name', () => {
    const invalid = {
      reducedCards: [{ name: '', quantity: 2 }]
    };
    expect(() => ReducedCardsBodySchema.parse(invalid)).toThrow(z.ZodError);
  });

  it('should reject reducedCards with negative quantity', () => {
    const invalid = {
      reducedCards: [{ name: 'Lightning Bolt', quantity: -1 }]
    };
    expect(() => ReducedCardsBodySchema.parse(invalid)).toThrow(z.ZodError);
  });

  it('should reject reducedCards with zero quantity', () => {
    const invalid = {
      reducedCards: [{ name: 'Lightning Bolt', quantity: 0 }]
    };
    expect(() => ReducedCardsBodySchema.parse(invalid)).toThrow(z.ZodError);
  });

  it('should accept empty reducedCards array', () => {
    const valid = { reducedCards: [] };
    const result = ReducedCardsBodySchema.parse(valid);
    expect(result.reducedCards).toHaveLength(0);
  });
});

describe('GenerateBodySchema', () => {
  it('should parse valid generate request', () => {
    const valid = {
      format: 'standard',
      tier: 1,
      count: 5
    };
    const result = GenerateBodySchema.parse(valid);
    expect(result.format).toBe('standard');
    expect(result.tier).toBe(1);
    expect(result.count).toBe(5);
  });

  it('should accept all valid formats', () => {
    const formats = ['standard', 'modern', 'pauper', 'legacy'];
    formats.forEach(format => {
      const valid = { format, tier: 1, count: 5 };
      const result = GenerateBodySchema.parse(valid);
      expect(result.format).toBe(format);
    });
  });

  it('should accept all valid tiers (1, 2, 3)', () => {
    const tiers = [1, 2, 3];
    tiers.forEach(tier => {
      const valid = { format: 'standard', tier, count: 5 };
      const result = GenerateBodySchema.parse(valid);
      expect(result.tier).toBe(tier);
    });
  });

  it('should reject invalid format', () => {
    const invalid = {
      format: 'vintage',
      tier: 1,
      count: 5
    };
    expect(() => GenerateBodySchema.parse(invalid)).toThrow(z.ZodError);
  });

  it('should reject tier 4', () => {
    const invalid = {
      format: 'standard',
      tier: 4,
      count: 5
    };
    expect(() => GenerateBodySchema.parse(invalid)).toThrow(z.ZodError);
  });

  it('should reject tier 0', () => {
    const invalid = {
      format: 'standard',
      tier: 0,
      count: 5
    };
    expect(() => GenerateBodySchema.parse(invalid)).toThrow(z.ZodError);
  });

  it('should reject count of 0', () => {
    const invalid = {
      format: 'standard',
      tier: 1,
      count: 0
    };
    expect(() => GenerateBodySchema.parse(invalid)).toThrow(z.ZodError);
  });

  it('should reject negative count', () => {
    const invalid = {
      format: 'standard',
      tier: 1,
      count: -5
    };
    expect(() => GenerateBodySchema.parse(invalid)).toThrow(z.ZodError);
  });

  it('should reject non-integer count', () => {
    const invalid = {
      format: 'standard',
      tier: 1,
      count: 5.5
    };
    expect(() => GenerateBodySchema.parse(invalid)).toThrow(z.ZodError);
  });
});

describe('PdfBodySchema', () => {
  it('should parse valid PDF request with version 40', () => {
    const valid = {
      deckIds: ['deck-1', 'deck-2'],
      version: '40'
    };
    const result = PdfBodySchema.parse(valid);
    expect(result.deckIds).toHaveLength(2);
    expect(result.version).toBe('40');
  });

  it('should parse valid PDF request with version 60', () => {
    const valid = {
      deckIds: ['deck-1'],
      version: '60'
    };
    const result = PdfBodySchema.parse(valid);
    expect(result.version).toBe('60');
  });

  it('should reject empty deckIds array', () => {
    const invalid = {
      deckIds: [],
      version: '40'
    };
    expect(() => PdfBodySchema.parse(invalid)).toThrow(z.ZodError);
  });

  it('should reject deckIds with empty string', () => {
    const invalid = {
      deckIds: ['deck-1', ''],
      version: '40'
    };
    expect(() => PdfBodySchema.parse(invalid)).toThrow(z.ZodError);
  });

  it('should reject invalid version', () => {
    const invalid = {
      deckIds: ['deck-1'],
      version: '50'
    };
    expect(() => PdfBodySchema.parse(invalid)).toThrow(z.ZodError);
  });
});

describe('ScrapeParamsSchema', () => {
  it('should parse valid scrape params with standard format', () => {
    const valid = { format: 'standard' };
    const result = ScrapeParamsSchema.parse(valid);
    expect(result.format).toBe('standard');
  });

  it('should accept all valid formats', () => {
    const formats = ['standard', 'modern', 'pauper', 'legacy'];
    formats.forEach(format => {
      const valid = { format };
      const result = ScrapeParamsSchema.parse(valid);
      expect(result.format).toBe(format);
    });
  });

  it('should reject vintage format', () => {
    const invalid = { format: 'vintage' };
    expect(() => ScrapeParamsSchema.parse(invalid)).toThrow(z.ZodError);
  });

  it('should reject commander format', () => {
    const invalid = { format: 'commander' };
    expect(() => ScrapeParamsSchema.parse(invalid)).toThrow(z.ZodError);
  });
});
