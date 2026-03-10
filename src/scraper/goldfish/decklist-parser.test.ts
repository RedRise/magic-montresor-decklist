import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { consola } from 'consola';
import { CardEntrySchema } from '../../types/schemas.js';
import { parseDecklistPage, parseMtgoDecklist } from './decklist-parser.js';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('parseMtgoDecklist', () => {
  it('parses mainboard and sideboard around the first blank line', () => {
    const result = parseMtgoDecklist(
      '58 Mountain\n2 Lightning Bolt\n\n2 Path to Exile\n \n1 Wear // Tear\n'
    );

    expect(result.mainboard).toEqual([
      { name: 'Mountain', quantity: 58 },
      { name: 'Lightning Bolt', quantity: 2 }
    ]);
    expect(result.sideboard).toEqual([
      { name: 'Path to Exile', quantity: 2 },
      { name: 'Wear // Tear', quantity: 1 }
    ]);
    expect(CardEntrySchema.array().parse(result.mainboard)).toEqual(result.mainboard);
    expect(CardEntrySchema.array().parse(result.sideboard)).toEqual(result.sideboard);
  });

  it('warns when the mainboard total is not 60 cards', () => {
    const warnSpy = vi.spyOn(consola, 'warn').mockImplementation(() => undefined);

    const result = parseMtgoDecklist('59 Mountain\n\n1 Tormod\'s Crypt\n');

    expect(result.mainboard).toEqual([{ name: 'Mountain', quantity: 59 }]);
    expect(warnSpy).toHaveBeenCalledTimes(1);
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('60'));
  });

  it('supports sideboard marker line without blank separator', () => {
    const result = parseMtgoDecklist('60 Mountain\nSideboard\n2 Tormod\'s Crypt\n');

    expect(result.mainboard).toEqual([{ name: 'Mountain', quantity: 60 }]);
    expect(result.sideboard).toEqual([{ name: "Tormod's Crypt", quantity: 2 }]);
  });
});

describe('parseDecklistPage', () => {
  it('extracts the MTGO decklist from the deck input and returns only mainboard cards', async () => {
    const fixturePath = path.join(process.cwd(), 'src/test/fixtures/mtggoldfish-archetype-page.html');
    const html = await readFile(fixturePath, 'utf8');

    const result = parseDecklistPage(html);

    expect(result).toHaveLength(12);
    expect(result[0]).toEqual({ name: 'Lightning Bolt', quantity: 4 });
    expect(result.at(-1)).toEqual({ name: 'Sacred Foundry', quantity: 2 });
    expect(result.some((card) => card.name === 'Smash to Smithereens')).toBe(false);
    expect(CardEntrySchema.array().parse(result)).toEqual(result);
  });

  it('throws a helpful error when the deck input element is missing', () => {
    expect(() => parseDecklistPage('<html><body><p>missing</p></body></html>')).toThrow(
      'Deck input element not found — MTGGoldfish page structure may have changed. Check selector: #deck_input_deck'
    );
  });
});
