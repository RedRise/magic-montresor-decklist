import { z } from 'zod';

export const CardEntrySchema = z.object({
  name: z.string().min(1),
  quantity: z.number().int().positive()
});

export const DeckFileSchema = z.object({
  id: z.string(),
  name: z.string(),
  format: z.string(),
  source: z.string(),
  sourceUrl: z.string().optional(),
  tier: z.number().optional(),
  metaShare: z.number().optional(),
  category: z.string().optional(),
  scrapedAt: z.string(),
  cardCount: z.number(),
  cards: z.array(CardEntrySchema),
  reducedCards: z.array(CardEntrySchema).optional(),
  pedagogical: z.boolean().optional(),
  teaches: z.array(z.string()).optional()
});

export const MetagameEntrySchema = z.object({
  archetype: z.string(),
  slug: z.string(),
  metaShare: z.number(),
  deckCount: z.number(),
  category: z.string().optional(),
  colors: z.array(z.string()),
  format: z.string(),
  sourceUrl: z.string()
});
