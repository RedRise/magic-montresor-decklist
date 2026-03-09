import { defineCommand } from 'citty';
import { consola } from 'consola';
import { JsonStorage } from '../../storage/json-storage.js';
import { SUPPORTED_FORMATS, type SupportedFormat } from '../../types/formats.js';
import { selectDecks } from './generate.service.js';

export const generateCommand = defineCommand({
  meta: {
    name: 'generate',
    description: 'Generate deck variations from scraped metagame data',
  },
  args: {
    format: {
      type: 'string',
      description: 'MTG format (standard, modern, pauper, legacy)',
      required: true,
    },
    tier: {
      type: 'string',
      description: 'Deck tier (1, 2, 3)',
      required: true,
    },
    count: {
      type: 'string',
      description: 'Number of variations to generate',
      required: true,
    },
  },
  async run({ args }) {
    if (!SUPPORTED_FORMATS.includes(args.format as SupportedFormat)) {
      throw new Error(`Unsupported format: ${args.format}`);
    }

    const tier = Number.parseInt(args.tier, 10);
    const count = Number.parseInt(args.count, 10);

    if (![1, 2, 3].includes(tier)) {
      throw new Error(`Invalid tier: ${args.tier}`);
    }

    if (!Number.isInteger(count) || count <= 0) {
      throw new Error(`Invalid count: ${args.count}`);
    }

    const decks = await selectDecks({
      format: args.format as SupportedFormat,
      tier: tier as 1 | 2 | 3,
      count,
      storage: new JsonStorage('decks')
    });

    consola.info(`Selected ${decks.length} deck(s) for generation`);
    for (const deck of decks) {
      consola.info(`- ${deck.name}`);
    }
  },
});
