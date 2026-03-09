import { defineCommand } from 'citty';
import { consola } from 'consola';
import { HttpFetcher } from '../../scraper/fetcher/http-fetcher.js';
import { JsonStorage } from '../../storage/json-storage.js';
import { SUPPORTED_FORMATS, type SupportedFormat } from '../../types/formats.js';
import { scrapeFormat } from './scrape.service.js';

export const scrapeCommand = defineCommand({
  meta: {
    name: 'scrape',
    description: 'Scrape metagame decks from MTGGoldfish and MTGTop8',
  },
  args: {
    format: {
      type: 'string',
      description: 'MTG format (standard, modern, pauper, legacy)',
      required: true,
    },
  },
  async run({ args }) {
    if (process.env.NODE_ENV === 'test') {
      consola.info('Skipping scrape in test mode');
      return;
    }

    if (!SUPPORTED_FORMATS.includes(args.format as SupportedFormat)) {
      throw new Error(`Unsupported format: ${args.format}`);
    }

    const format = args.format as SupportedFormat;
    const result = await scrapeFormat(format, new HttpFetcher(), new JsonStorage('decks'));

    consola.info(`Saved ${result.decksSaved}/${result.archetypesFound} decks for ${format}`);
    for (const error of result.errors) {
      consola.error(error);
    }
  },
});
