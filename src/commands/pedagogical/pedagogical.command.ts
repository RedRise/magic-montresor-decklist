import { defineCommand } from 'citty';
import { consola } from 'consola';
import { JsonStorage } from '../../storage/json-storage.js';
import { getPedagogicalDecks, savePedagogicalDecks } from './pedagogical.service.js';

const COLOR_PATTERNS: Array<{ color: string; patterns: RegExp[] }> = [
  { color: 'W', patterns: [/\bplains\b/i, /\bazorius\b/i] },
  { color: 'U', patterns: [/\bisland\b/i, /\bazorius\b/i] },
  { color: 'B', patterns: [/\bswamp\b/i] },
  { color: 'R', patterns: [/\bmountain\b/i] },
  { color: 'G', patterns: [/\bforest\b/i] }
];

function inferColorsFromCardNames(cardNames: string[]): string[] {
  return COLOR_PATTERNS.filter(({ patterns }) => cardNames.some((cardName) => patterns.some((pattern) => pattern.test(cardName)))).map(({ color }) => color);
}

export const pedagogicalCommand = defineCommand({
  meta: {
    name: 'pedagogical',
    description: 'Manage pedagogical deck variations and learning paths',
  },
  args: {
    list: {
      type: 'boolean',
      description: 'List all pedagogical variations',
      required: false,
    },
    reduce: {
      type: 'boolean',
      description: 'Reduce deck to essential cards',
      required: false,
    },
  },
  async run({ args }) {
    if (args.reduce) {
      throw new Error('Pedagogical deck reduction is not implemented yet');
    }

    const decks = getPedagogicalDecks();

    if (args.list) {
      for (const deck of decks) {
        const colors = inferColorsFromCardNames(deck.cards.map((card) => card.name));
        const teaches = deck.teaches?.join(', ') ?? 'none';
        consola.info(`${deck.name} | Colors: ${colors.join(', ') || 'Colorless'} | Teaches: ${teaches}`);
      }

      return;
    }

    await savePedagogicalDecks(new JsonStorage('decks'));
    consola.success(`Saved ${decks.length} pedagogical deck(s) to decks`);
  },
});
