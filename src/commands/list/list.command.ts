import { defineCommand } from 'citty';
import { consola } from 'consola';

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
  run({ args }) {
    consola.info('Not implemented yet');
  },
});
