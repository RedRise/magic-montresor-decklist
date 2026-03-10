import { defineCommand } from 'citty';
import { consola } from 'consola';
import { JsonStorage } from '../../storage/json-storage.js';
import { ensureCardLookup } from '../../scryfall/scryfall.service.js';
import { inferDeckCategory, computeDeckMetrics } from './backfill-categories.service.js';

export const backfillCategoriesCommand = defineCommand({
  meta: {
    name: 'backfill-categories',
    description: 'Classify uncategorized decks using a heuristic based on card composition',
  },
  args: {
    write: {
      type: 'boolean',
      description: 'Persist inferred categories to deck JSON files (default: dry-run)',
      default: false,
    },
  },
  async run({ args }) {
    const storage = new JsonStorage('decks');
    const cardLookup = await ensureCardLookup('data');
    const allDecks = await storage.list();

    const uncategorized = allDecks.filter((d) => !d.category);

    if (uncategorized.length === 0) {
      consola.info('All decks already have categories.');
      return;
    }

    const counts: Record<string, number> = { aggro: 0, control: 0, combo: 0, midrange: 0 };
    let classified = 0;

    for (const deck of uncategorized) {
      const inferred = inferDeckCategory(deck, cardLookup);

      if (!inferred) {
        consola.warn(`Skipped ${deck.name} (too few cards)`);
        continue;
      }

      const metrics = computeDeckMetrics(deck, cardLookup);
      const prefix = args.write ? '[WRITE]' : '[DRY RUN]';
      consola.log(
        `${prefix} ${deck.name}: ${inferred} (creatures: ${metrics.creatureRatio.toFixed(2)}, avgCmc: ${metrics.avgCmc.toFixed(1)})`,
      );

      if (args.write) {
        deck.category = inferred;
        await storage.save(deck);
      }

      counts[inferred] = (counts[inferred] || 0) + 1;
      classified++;
    }

    const distStr = Object.entries(counts)
      .filter(([, v]) => v > 0)
      .map(([k, v]) => `${k}: ${v}`)
      .join(', ');

    consola.info(`Classified ${classified}/${uncategorized.length} uncategorized decks. Categories: {${distStr}}`);
  },
});
