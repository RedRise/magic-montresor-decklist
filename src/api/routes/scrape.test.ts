import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Hono } from 'hono';
import { scrapeRoutes, resetScrapeStateForTests } from './scrape.js';
import { errorHandler } from '../middleware/error-handler.js';

vi.mock('../context.js', () => ({
  getStorage: () => ({
    list: vi.fn().mockResolvedValue([]),
    load: vi.fn(),
    save: vi.fn(),
    exists: vi.fn(),
    delete: vi.fn()
  }),
  getCardLookup: () => new Map()
}));

vi.mock('../../commands/scrape/scrape.service.js', () => ({
  scrapeFormat: vi.fn()
}));

vi.mock('../../scraper/fetcher/http-fetcher.js', () => ({
  HttpFetcher: vi.fn()
}));

import { scrapeFormat } from '../../commands/scrape/scrape.service.js';

describe('scrape routes', () => {
  let testApp: Hono;

  beforeEach(() => {
    testApp = new Hono();
    testApp.use('/api/*', errorHandler);
    testApp.route('', scrapeRoutes);
    vi.clearAllMocks();
    resetScrapeStateForTests();
  });

  it('POST /api/scrape/modern returns 202 with jobId', async () => {
    const mockScrapeFormat = vi.mocked(scrapeFormat);
    mockScrapeFormat.mockResolvedValue({
      format: 'modern',
      archetypesFound: 10,
      decksSaved: 8,
      errors: []
    });

    const res = await testApp.request(new Request('http://localhost/api/scrape/modern', { method: 'POST' }));

    expect(res.status).toBe(202);
    const data = await res.json();
    expect(data).toHaveProperty('jobId');
    expect(typeof data.jobId).toBe('string');
  });

  it('POST /api/scrape/modern again returns 409 while running', async () => {
    const mockScrapeFormat = vi.mocked(scrapeFormat);
    mockScrapeFormat.mockImplementation(() => new Promise(() => undefined));

    const first = await testApp.request(new Request('http://localhost/api/scrape/modern', { method: 'POST' }));
    expect(first.status).toBe(202);

    const second = await testApp.request(new Request('http://localhost/api/scrape/modern', { method: 'POST' }));
    expect(second.status).toBe(409);
    const data = await second.json();
    expect(data).toEqual({ error: 'Already scraping this format' });
  });

  it('GET /api/scrape/status/:jobId returns running status', async () => {
    const mockScrapeFormat = vi.mocked(scrapeFormat);
    mockScrapeFormat.mockImplementation(() => new Promise(() => undefined));

    const createRes = await testApp.request(new Request('http://localhost/api/scrape/pauper', { method: 'POST' }));
    const { jobId } = await createRes.json();

    const statusRes = await testApp.request(new Request(`http://localhost/api/scrape/status/${jobId}`));

    expect(statusRes.status).toBe(200);
    const data = await statusRes.json();
    expect(data).toEqual({
      status: 'running'
    });
  });

  it('GET /api/scrape/status/nonexistent returns 404', async () => {
    const res = await testApp.request(new Request('http://localhost/api/scrape/status/nonexistent'));

    expect(res.status).toBe(404);
    const data = await res.json();
    expect(data).toEqual({ error: 'Job not found' });
  });

  it('POST /api/scrape/invalid returns 400', async () => {
    const res = await testApp.request(new Request('http://localhost/api/scrape/invalid', { method: 'POST' }));

    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data).toHaveProperty('error');
  });

  it('completed scrape updates job status with result', async () => {
    const mockScrapeFormat = vi.mocked(scrapeFormat);
    mockScrapeFormat.mockResolvedValue({
      format: 'legacy',
      archetypesFound: 6,
      decksSaved: 5,
      errors: []
    });

    const createRes = await testApp.request(new Request('http://localhost/api/scrape/legacy', { method: 'POST' }));
    const { jobId } = await createRes.json();

    await new Promise((resolve) => setTimeout(resolve, 50));

    const statusRes = await testApp.request(new Request(`http://localhost/api/scrape/status/${jobId}`));
    const data = await statusRes.json();

    expect(data).toEqual({
      status: 'complete',
      result: {
        format: 'legacy',
        archetypesFound: 6,
        decksSaved: 5,
        errors: []
      }
    });
  });

  it('failed scrape updates job status with error', async () => {
    const mockScrapeFormat = vi.mocked(scrapeFormat);
    mockScrapeFormat.mockRejectedValue(new Error('scrape failed'));

    const createRes = await testApp.request(new Request('http://localhost/api/scrape/standard', { method: 'POST' }));
    const { jobId } = await createRes.json();

    await new Promise((resolve) => setTimeout(resolve, 50));

    const statusRes = await testApp.request(new Request(`http://localhost/api/scrape/status/${jobId}`));
    const data = await statusRes.json();

    expect(data).toEqual({
      status: 'failed',
      error: 'scrape failed'
    });
  });
});
