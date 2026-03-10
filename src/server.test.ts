import { describe, it, expect, vi } from 'vitest';

vi.mock('hono/bun', () => ({
  serveStatic: () => async (_c: unknown, next: () => Promise<void>) => next(),
}));

vi.mock('./api/context.js', () => ({
  warmCardLookup: vi.fn(),
}));

const { app } = await import('./server.js');

describe('server', () => {
  it('GET /api/health returns 200 with status ok', async () => {
    const res = await app.request('/api/health');
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toEqual({ status: 'ok' });
  });
});
