import { defineCommand } from 'citty';
import { consola } from 'consola';
import { getCardLookup } from '../../scryfall/scryfall.service.js';
import { JsonStorage } from '../../storage/json-storage.js';
import {
  computeDeckCategoryMetrics,
  type InferredCategory,
} from './backfill-categories.service.js';

interface ClassificationResult {
  deckId: string;
  deckName: string;
  inferredCategory: InferredCategory;
  creatureRatio: number;
  avgCmc: number;
}

export const backfillCategoriesCommand = defineCommand({
  meta: {
    name: 'backfill-categories',
    description: 'Infer missing deck categories from deck name and card composition',
  },
  args: {
    write: {
      type: 'boolean',
      description: 'Persist inferred categories to deck JSON files',
      default: false,
    },
  },
  async run({ args }) {
    const cardLookup = await getCardLookup();
    const storage = new JsonStorage('decks');
    const decks = await storage.list();
    const uncategorizedDecks = decks.filter(deck => deck.category === undefined || deck.category === null);

    const classifications: ClassificationResult[] = [];

    for (const listedDeck of uncategorizedDecks) {
      const deck = await storage.load(listedDeck.id);
      const metrics = computeDeckCategoryMetrics(deck, cardLookup);
      if (!metrics.inferredCategory) {
        continue;
      }

      classifications.push({
        deckId: deck.id,
        deckName: deck.name,
        inferredCategory: metrics.inferredCategory,
        creatureRatio: metrics.creatureRatio,
        avgCmc: metrics.avgCmc,
      });

      consola.log(
        `[DRY RUN] ${deck.name}: ${metrics.inferredCategory} (creatures: ${metrics.creatureRatio.toFixed(2)}, avgCmc: ${metrics.avgCmc.toFixed(1)})`
      );
    }

    if (args.write) {
      for (const classification of classifications) {
        const deck = await storage.load(classification.deckId);
        if (deck.category !== undefined && deck.category !== null) {
          continue;
        }

        deck.category = classification.inferredCategory;
        await storage.save(deck);
        consola.log(`[WRITE] ${classification.deckName}: ${classification.inferredCategory}`);
      }
    }

    const categoryCounts: Record<InferredCategory, number> = {
      aggro: 0,
      control: 0,
      combo: 0,
      midrange: 0,
    };

    for (const classification of classifications) {
      categoryCounts[classification.inferredCategory] += 1;
    }

    consola.info(
      `Classified ${classifications.length}/${uncategorizedDecks.length} uncategorized decks. Categories: ${JSON.stringify(categoryCounts)}`
    );
  },
});
