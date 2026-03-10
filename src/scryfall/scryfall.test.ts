import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import path from 'node:path';
import os from 'node:os';
import { promises as fs } from 'node:fs';
import { Readable } from 'node:stream';
import axios from 'axios';
import { buildCardLookup, ensureCardLookup } from './scryfall.service.js';

vi.mock('axios', () => ({
  default: {
    get: vi.fn(),
  },
}));

async function loadFixtureCards(): Promise<unknown[]> {
  const fixturePath = path.resolve('src/test/fixtures/scryfall-cards-sample.json');
  const raw = await fs.readFile(fixturePath, 'utf-8');
  return JSON.parse(raw) as unknown[];
}

describe('buildCardLookup', () => {
  it('builds card lookup from fixture and indexes split cards by faces', async () => {
    const cards = await loadFixtureCards();
    const lookup = buildCardLookup(cards);

    expect(lookup.size).toBeGreaterThanOrEqual(21);

    expect(lookup.get('Lightning Bolt')).toEqual({
      name: 'Lightning Bolt',
      manaValue: 1,
      manaCost: '{R}',
      typeLine: 'Instant',
      colorIdentity: ['R'],
      oracleText: '{R}\nDeal 3 damage to any target.',
    });

    const splitCard = lookup.get('Fire // Ice');
    expect(splitCard).toEqual({
      name: 'Fire // Ice',
      manaValue: 4,
      manaCost: '{1}{R}',
      typeLine: 'Instant // Instant',
      colorIdentity: ['U', 'R'],
      oracleText: 'Fire deals 2 damage divided as you choose among one or two targets.',
    });

    expect(lookup.get('Fire')).toEqual(splitCard);
    expect(lookup.get('Ice')).toEqual(splitCard);
  });
});

describe('ensureCardLookup', () => {
  const mockedAxiosGet = vi.mocked(axios.get);
  let dataDir: string;

  beforeEach(async () => {
    dataDir = path.join(os.tmpdir(), `mtg-scryfall-${Date.now()}-${Math.random().toString(36).slice(2)}`);
    await fs.mkdir(dataDir, { recursive: true });
    mockedAxiosGet.mockReset();
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await fs.rm(dataDir, { recursive: true, force: true });
  });

  it('uses cached lookup when cache file is recent', async () => {
    const cachePath = path.join(dataDir, 'card-lookup.json');
    const entries = [
      ['Lightning Bolt', { name: 'Lightning Bolt', manaValue: 1, manaCost: '{R}', typeLine: 'Instant', colorIdentity: ['R'], oracleText: 'Deal 3 damage.' }],
    ];

    await fs.writeFile(cachePath, JSON.stringify(entries), 'utf-8');

    const recentTime = new Date(Date.now() - (60 * 60 * 1000));
    vi.spyOn(fs, 'stat').mockResolvedValue({ mtime: recentTime } as Awaited<ReturnType<typeof fs.stat>>);

    const lookup = await ensureCardLookup(dataDir);

    expect(mockedAxiosGet).not.toHaveBeenCalled();
    expect(lookup.get('Lightning Bolt')?.manaValue).toBe(1);
  });

  it('downloads and rebuilds lookup when cache file is stale', async () => {
    const cachePath = path.join(dataDir, 'card-lookup.json');
    await fs.writeFile(cachePath, JSON.stringify([]), 'utf-8');

    const staleTime = new Date(Date.now() - (25 * 60 * 60 * 1000));
    vi.spyOn(fs, 'stat').mockResolvedValue({ mtime: staleTime } as Awaited<ReturnType<typeof fs.stat>>);

    mockedAxiosGet
      .mockResolvedValueOnce({
        data: {
          data: [
            { type: 'oracle_cards', download_uri: 'https://data.scryfall.test/oracle-cards.json' },
          ],
        },
      })
      .mockResolvedValueOnce({
        data: Readable.from([
          JSON.stringify([
            {
              name: 'Lightning Bolt',
              cmc: 1,
              mana_cost: '{R}',
              type_line: 'Instant',
              color_identity: ['R'],
              oracle_text: 'Lightning Bolt deals 3 damage to any target.',
            },
            {
              name: 'Fire // Ice',
              cmc: 4,
              mana_cost: '{1}{R} // {1}{U}',
              type_line: 'Instant // Instant',
              color_identity: ['U', 'R'],
              oracle_text: '',
              card_faces: [
                {
                  name: 'Fire',
                  mana_value: 2,
                  mana_cost: '{1}{R}',
                  oracle_text: 'Fire text',
                },
                {
                  name: 'Ice',
                  mana_value: 2,
                  mana_cost: '{1}{U}',
                  oracle_text: 'Ice text',
                },
              ],
            },
          ]),
        ]),
      });

    const lookup = await ensureCardLookup(dataDir);

    expect(mockedAxiosGet).toHaveBeenCalledTimes(2);
    expect(mockedAxiosGet).toHaveBeenNthCalledWith(1, 'https://api.scryfall.com/bulk-data');
    expect(mockedAxiosGet).toHaveBeenNthCalledWith(2, 'https://data.scryfall.test/oracle-cards.json', {
      responseType: 'stream',
    });
    expect(lookup.get('Lightning Bolt')?.manaValue).toBe(1);
    expect(lookup.get('Fire // Ice')?.manaValue).toBe(4);
    expect(lookup.get('Fire')).toEqual(lookup.get('Fire // Ice'));
    expect(lookup.get('Ice')).toEqual(lookup.get('Fire // Ice'));

    const cacheRaw = await fs.readFile(cachePath, 'utf-8');
    const cacheEntries = JSON.parse(cacheRaw) as [string, unknown][];
    expect(cacheEntries.length).toBeGreaterThan(0);
  });
});
