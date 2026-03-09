import { defineCommand } from 'citty';
import { consola } from 'consola';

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
  run({ args }) {
    consola.info('Not implemented yet');
  },
});
