import { Hono } from 'hono';
import { serveStatic } from 'hono/bun';
import { warmCardLookup } from './api/context.js';
import { errorHandler } from './api/middleware/error-handler.js';
import { deckRoutes } from './api/routes/decks.js';
import { generateRoutes } from './api/routes/generate.js';
import { scrapeRoutes } from './api/routes/scrape.js';
import { pdfRoutes } from './api/routes/pdf.js';

const app = new Hono();

warmCardLookup('data');

app.use('/api/*', errorHandler);

app.get('/api/health', (c) => c.json({ status: 'ok' }));

app.route('', deckRoutes);
app.route('', generateRoutes);
app.route('', scrapeRoutes);
app.route('', pdfRoutes);

app.use('/*', serveStatic({ root: './web/dist' }));
app.get('*', serveStatic({ path: './web/dist/index.html' }));

export { app };

const port = parseInt(process.env.PORT ?? '3000', 10);
export default {
  port,
  fetch: app.fetch,
};
