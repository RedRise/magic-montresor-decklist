import { Hono } from 'hono';
import { getStorage } from '../context.js';
import { scrapeFormat, type ScrapeResult } from '../../commands/scrape/scrape.service.js';
import { HttpFetcher } from '../../scraper/fetcher/http-fetcher.js';
import { ScrapeParamsSchema } from '../schemas.js';
import { SUPPORTED_FORMATS, type SupportedFormat } from '../../types/index.js';

interface ScrapeJob {
  id: string;
  format: SupportedFormat;
  status: 'running' | 'complete' | 'failed';
  result?: ScrapeResult;
  error?: string;
}

const jobs = new Map<string, ScrapeJob>();
const activeFormats = new Set<string>();

const scrapeRoutes = new Hono();

scrapeRoutes.post('/api/scrape/:format', async (c) => {
  const parsed = ScrapeParamsSchema.safeParse(c.req.param());
  if (!parsed.success) {
    return c.json({ error: 'Validation error', details: parsed.error.errors }, 400);
  }

  const { format } = parsed.data;

  if (!SUPPORTED_FORMATS.includes(format)) {
    return c.json({ error: 'Invalid format' }, 400);
  }

  if (activeFormats.has(format)) {
    return c.json({ error: 'Already scraping this format' }, 409);
  }

  const jobId = crypto.randomUUID();
  const job: ScrapeJob = {
    id: jobId,
    format,
    status: 'running'
  };

  jobs.set(jobId, job);
  activeFormats.add(format);

  scrapeFormat(format, new HttpFetcher(), getStorage())
    .then((result) => {
      job.status = 'complete';
      job.result = result;
    })
    .catch((err) => {
      job.status = 'failed';
      job.error = err instanceof Error ? err.message : String(err);
    })
    .finally(() => {
      activeFormats.delete(format);
    });

  return c.json({ jobId }, 202);
});

scrapeRoutes.get('/api/scrape/status/:jobId', (c) => {
  const jobId = c.req.param('jobId');
  const job = jobs.get(jobId);

  if (!job) {
    return c.json({ error: 'Job not found' }, 404);
  }

  return c.json({
    status: job.status,
    result: job.result,
    error: job.error
  });
});

export function resetScrapeStateForTests() {
  jobs.clear();
  activeFormats.clear();
}

export { scrapeRoutes };
