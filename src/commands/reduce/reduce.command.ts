import { defineCommand } from 'citty';
import { consola } from 'consola';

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
  run({ args }) {
    consola.info('Not implemented yet');
  },
});
