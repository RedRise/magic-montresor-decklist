import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Hono } from 'hono';
import { errorHandler } from '../middleware/error-handler.js';

vi.mock('../context.js', () => {
  const mockStorage = {
    list: vi.fn().mockResolvedValue([]),
    load: vi.fn(),
    save: vi.fn(),
    exists: vi.fn(),
    delete: vi.fn()
  };
  return {
    getStorage: () => mockStorage,
    getCardLookup: () => new Map()
  };
});

import { generateRoutes } from './generate.js';

describe('POST /api/generate', () => {
  let testApp: Hono;

  beforeEach(() => {
    testApp = new Hono();
    testApp.use('/api/*', errorHandler);
    testApp.route('', generateRoutes);
    vi.clearAllMocks();
  });

  function postGenerate(body: Record<string, unknown>) {
    return testApp.request(
      new Request('http://localhost/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      })
    );
  }

  it('should return deckIds for valid request', async () => {
    const res = await postGenerate({ format: 'modern', tier: 1, count: 3 });
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data).toHaveProperty('deckIds');
    expect(Array.isArray(data.deckIds)).toBe(true);
  });

  it('should return empty deckIds when no decks match', async () => {
    const res = await postGenerate({ format: 'standard', tier: 3, count: 5 });
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data).toEqual({ deckIds: [] });
  });

  it('should return 400 for invalid format', async () => {
    const res = await postGenerate({ format: 'invalid-format', tier: 1, count: 2 });
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data).toHaveProperty('error');
  });

  it('should return 400 for invalid tier', async () => {
    const res = await postGenerate({ format: 'modern', tier: 5, count: 2 });
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data).toHaveProperty('error');
  });

  it('should return 400 for non-positive count', async () => {
    const res = await postGenerate({ format: 'modern', tier: 1, count: 0 });
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data).toHaveProperty('error');
  });

  it('should return 400 for non-integer count', async () => {
    const res = await postGenerate({ format: 'modern', tier: 1, count: 2.5 });
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data).toHaveProperty('error');
  });
});
