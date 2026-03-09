import { beforeAll, beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { consola } from 'consola';
import type { FetchOptions, FetchResult, Fetcher } from '../../scraper/fetcher/fetcher.interface.js';
import { MockFetcher } from '../../scraper/fetcher/mock-fetcher.js';
import { JsonStorage } from '../../storage/json-storage.js';
import { scrapeFormat } from './scrape.service.js';

class RecordingFetcher implements Fetcher {
  calls: Array<{ url: string; options?: FetchOptions }> = [];

  constructor(private readonly delegate: Fetcher) {}

  async fetch(url: string, options?: FetchOptions): Promise<FetchResult> {
    this.calls.push({ url, options });
    return this.delegate.fetch(url, options);
  }
}

describe('scrapeFormat', () => {
  let metagameFixture = '';
  let archetypeFixture = '';
  let mtgtop8Fixture = '';
  let tmpDir = '';

  beforeAll(async () => {
    metagameFixture = await fs.readFile(path.join(process.cwd(), 'src/test/fixtures/mtggoldfish-metagame-standard.html'), 'utf8');
    archetypeFixture = await fs.readFile(path.join(process.cwd(), 'src/test/fixtures/mtggoldfish-archetype-page.html'), 'utf8');
    mtgtop8Fixture = await fs.readFile(path.join(process.cwd(), 'src/test/fixtures/mtgtop8-format-standard.html'), 'utf8');
  });

  beforeEach(async () => {
    tmpDir = path.join(os.tmpdir(), `mtg-scrape-test-${Date.now()}-${Math.random().toString(36).slice(2)}`);
    vi.spyOn(consola, 'info').mockImplementation(() => undefined);
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it('scrapes metagame, matches categories, saves deck files, and returns summary', async () => {
    const fetcher = new RecordingFetcher(
      new MockFetcher()
        .register('metagame/standard', metagameFixture)
        .register('mtgtop8.com/format', mtgtop8Fixture)
        .register('archetype/', archetypeFixture)
    );
    const storage = new JsonStorage(tmpDir);

    const result = await scrapeFormat('standard', fetcher, storage);
    const decks = await storage.list();
    const monoRed = decks.find((deck) => deck.id === 'standard-standard-mono-red-aggro-one');
    const azorius = decks.find((deck) => deck.id === 'standard-standard-azorius-control-mom');
    const izzet = decks.find((deck) => deck.id === 'standard-standard-izzet-lessons-mom');

    expect(result).toEqual({
      format: 'standard',
      archetypesFound: 6,
      decksSaved: 6,
      errors: []
    });

    expect(fetcher.calls[0].url).toContain('/metagame/standard/full#paper');
    expect(fetcher.calls[1].url).toContain('mtgtop8.com/format?f=ST');
    expect(fetcher.calls[1].options).toEqual({ encoding: 'latin1' });

    expect(decks).toHaveLength(6);
    expect(monoRed?.category).toBe('aggro');
    expect(azorius?.category).toBe('control');
    expect(izzet?.category).toBeUndefined();

    expect(monoRed).toMatchObject({
      name: 'Mono-Red Aggro',
      format: 'standard',
      source: 'mtggoldfish',
      metaShare: 0.085,
      cardCount: 60
    });
    expect(monoRed?.cards).toHaveLength(12);
    expect(new Date(monoRed?.scrapedAt ?? '').toISOString()).toBe(monoRed?.scrapedAt);

    expect(consola.info).toHaveBeenCalledWith('Scraping standard metagame...');
    expect(consola.info).toHaveBeenCalledWith('Found 6 archetypes');
    expect(consola.info).toHaveBeenCalledWith('Downloading deck: Izzet Lessons...');
  });

  it('uses highest-meta category when multiple MTGTop8 archetypes map to the same colors', async () => {
    const mtgtop8WithDuplicateColors = `
      <table>
        <tr>
          <td class="meta_arch">
            <table>
              <tr><td class="cat">CONTROL</td></tr>
              <tr>
                <td></td><td><a href="#">Izzet Control</a></td><td class="prc2">8%</td>
              </tr>
            </table>
          </td>
          <td class="meta_arch">
            <table>
              <tr><td class="cat">COMBO</td></tr>
              <tr>
                <td></td><td><a href="#">Izzet Creativity</a></td><td class="prc2">11%</td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    `;

    const fetcher = new MockFetcher()
      .register('metagame/standard', metagameFixture)
      .register('mtgtop8.com/format', mtgtop8WithDuplicateColors)
      .register('archetype/', archetypeFixture);
    const storage = new JsonStorage(tmpDir);

    await scrapeFormat('standard', fetcher, storage);
    const izzet = await storage.load('standard-standard-izzet-lessons-mom');

    expect(izzet.category).toBe('combo');
  });

  it('collects per-deck errors and continues saving remaining decks', async () => {
    const fetcher = new MockFetcher()
      .register('metagame/standard', metagameFixture)
      .register('mtgtop8.com/format', mtgtop8Fixture)
      .register('archetype/standard-izzet-lessons-mom', archetypeFixture)
      .register('archetype/standard-mono-red-aggro-one', archetypeFixture)
      .register('archetype/standard-esper-midrange-mom', archetypeFixture)
      .register('archetype/standard-temur-ramp-one', archetypeFixture)
      .register('archetype/standard-gruul-aggro-one', archetypeFixture);
    const storage = new JsonStorage(tmpDir);

    const result = await scrapeFormat('standard', fetcher, storage);
    const decks = await storage.list();

    expect(result.archetypesFound).toBe(6);
    expect(result.decksSaved).toBe(5);
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]).toContain('Azorius Control');
    expect(decks).toHaveLength(5);
  });
});
