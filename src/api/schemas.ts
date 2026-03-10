import { z } from 'zod';
import { CardEntrySchema } from '../types/schemas.js';
import { SUPPORTED_FORMATS } from '../types/formats.js';

export const ReducedCardsBodySchema = z.object({
  reducedCards: z.array(CardEntrySchema)
});

export const GenerateBodySchema = z.object({
  format: z.enum(SUPPORTED_FORMATS),
  tier: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  count: z.number().int().positive()
});

export const PdfBodySchema = z.object({
  deckIds: z.array(z.string().min(1)).min(1),
  version: z.enum(['40', '60'])
});

export const ScrapeParamsSchema = z.object({
  format: z.enum(SUPPORTED_FORMATS)
});
