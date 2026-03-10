import { Hono } from 'hono';
import { ZodError } from 'zod';
import { getStorage } from '../context.js';
import { selectDecks } from '../../commands/generate/generate.service.js';
import { GenerateBodySchema } from '../schemas.js';

const generateRoutes = new Hono();

generateRoutes.post('/api/generate', async (c) => {
  try {
    const body = await c.req.json();
    const parsed = GenerateBodySchema.parse(body);

    const selected = await selectDecks({
      format: parsed.format,
      tier: parsed.tier,
      count: parsed.count,
      storage: getStorage()
    });

    return c.json({ deckIds: selected.map((d) => d.id) });
  } catch (error) {
    if (error instanceof ZodError) {
      return c.json({ error: 'Validation error', details: error.errors }, 400);
    }
    throw error;
  }
});

export { generateRoutes };
