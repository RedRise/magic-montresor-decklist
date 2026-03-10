import type { Context, Next } from 'hono';
import { ZodError } from 'zod';

export async function errorHandler(c: Context, next: Next) {
  try {
    await next();
  } catch (error) {
    if (error instanceof ZodError) {
      return c.json({ error: 'Validation error', details: error.errors }, 400);
    }

    if (error instanceof Error) {
      // File not found
      if ('code' in error && (error as NodeJS.ErrnoException).code === 'ENOENT') {
        return c.json({ error: 'Not found' }, 404);
      }
      return c.json({ error: error.message }, 500);
    }

    return c.json({ error: 'Internal server error' }, 500);
  }
}
