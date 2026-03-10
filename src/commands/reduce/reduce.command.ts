import { defineCommand } from 'citty';
import { consola } from 'consola';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { buildCardLookup } from '../../scryfall/scryfall.service.js';
import type { DeckFile } from '../../types/index.js';
import { reduceDeck } from './reduce.service.js';

export const reduceCommand = defineCommand({
  meta: {
    name: 'reduce',
    description: 'Reduce deck to essential cards for pedagogical purposes',
  },
  args: {
    deck: {
      type: 'string',
      description: 'Path to deck file',
      required: true,
    },
    output: {
      type: 'string',
      description: 'Path to output reduced deck file',
      required: false,
    },
  },
  async run({ args }) {
    const deckPath = path.resolve(args.deck);
    const outputPath = path.resolve(args.output ?? args.deck);

    let rawDeck: string;
    try {
      rawDeck = await readFile(deckPath, 'utf-8');
    } catch {
      consola.error(`Deck file not found: ${deckPath}`);
      consola.info('Tip: Run `mtg scrape --format <format>` or `mtg pedagogical` to generate deck files first.');
      process.exit(1);
    }
    const deck = JSON.parse(rawDeck) as DeckFile;

    let cardLookup = buildCardLookup([]);
    const fixturePath = path.join(process.cwd(), 'src', 'test', 'fixtures', 'scryfall-cards-sample.json');
    try {
      const rawFixture = await readFile(fixturePath, 'utf-8');
      cardLookup = buildCardLookup(JSON.parse(rawFixture) as unknown[]);
    } catch {
      cardLookup = buildCardLookup([]);
    }

    const reducedDeck = reduceDeck(deck, cardLookup);
    await writeFile(outputPath, `${JSON.stringify(reducedDeck, null, 2)}\n`, 'utf-8');

    consola.info(`Reduced deck saved to ${outputPath}`);
  },
});
