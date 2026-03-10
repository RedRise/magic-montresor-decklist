import { defineCommand, runMain } from 'citty';
import { scrapeCommand } from './commands/scrape/scrape.command.js';
import { generateCommand } from './commands/generate/generate.command.js';
import { reduceCommand } from './commands/reduce/reduce.command.js';
import { pedagogicalCommand } from './commands/pedagogical/pedagogical.command.js';
import { listCommand } from './commands/list/list.command.js';
import { backfillCategoriesCommand } from './commands/backfill-categories/backfill-categories.command.js';

const main = defineCommand({
  meta: {
    name: 'mtg',
    description: 'MTG Deck Generator & Storage — Montresor',
  },
  subCommands: {
    scrape: scrapeCommand,
    generate: generateCommand,
    reduce: reduceCommand,
    pedagogical: pedagogicalCommand,
    list: listCommand,
    'backfill-categories': backfillCategoriesCommand,
  },
});

runMain(main);
