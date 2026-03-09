import { defineCommand } from 'citty';
import { consola } from 'consola';
import { JsonStorage } from '../../storage/json-storage.js';
import { listDecks } from './list.service.js';

export const listCommand = defineCommand({
  meta: {
    name: 'list',
    description: 'List stored decks with optional filtering',
  },
  args: {
    format: {
      type: 'string',
      description: 'Filter by MTG format',
      required: false,
    },
    tier: {
      type: 'string',
      description: 'Filter by deck tier',
      required: false,
    },
    category: {
      type: 'string',
      description: 'Filter by category',
      required: false,
    },
  },
  async run({ args }) {
    const storage = new JsonStorage('decks');
    const tierNum = args.tier ? (parseInt(args.tier, 10) as 1 | 2 | 3) : undefined;

    const decks = await listDecks(storage, {
      format: args.format,
      tier: tierNum,
      category: args.category
    });

    if (decks.length === 0) {
      consola.info('No decks found. Run `mtg scrape --format <format>` first.');
      return;
    }

    for (const deck of decks) {
      const tierStr = deck.tier ? `Tier ${deck.tier}` : 'Tier ?';
      const categoryStr = deck.category ?? 'uncategorized';
      const reducedStr = deck.hasReduced ? '✓ reduced' : '';
      consola.log(`${deck.name} | ${deck.format} | ${tierStr} | ${categoryStr} | ${deck.cardCount} cards ${reducedStr}`);
    }
  },
});
