import * as cheerio from 'cheerio';
import { MetagameEntrySchema, type MetagameEntry, type SupportedFormat } from '../../types/index.js';

const MTGGOLDFISH_BASE_URL = 'https://www.mtggoldfish.com';
const ARCHETYPE_TILE_SELECTOR = 'div.archetype-tile';

export function parseMetagame(html: string, format: SupportedFormat): MetagameEntry[] {
  const $ = cheerio.load(html);
  const tiles = $(ARCHETYPE_TILE_SELECTOR);

  if (tiles.length === 0) {
    throw new Error(
      'No archetype tiles found — MTGGoldfish page structure may have changed. Check selector: div.archetype-tile'
    );
  }

  const entries = tiles
    .map((_, tile): MetagameEntry => {
      const tileElement = $(tile);
      const anchor = tileElement.find('span.deck-price-paper > a').first();
      const href = anchor.attr('href') ?? '';
      const slug = extractSlug(href);
      const statsValue = tileElement.find('div.archetype-tile-statistic-value').first();
      const metaShareText = statsValue.clone().find('span').remove().end().text().trim();
      const deckCountText =
        tileElement.find('span.archetype-deck-count').first().text().trim() ||
        tileElement.find('span.archetype-tile-statistic-value-extra-data').first().text().trim() ||
        statsValue.find('span').first().text().trim();

      const entry = {
        archetype: anchor.text().trim(),
        slug,
        metaShare: parsePercentage(metaShareText),
        deckCount: parseDeckCount(deckCountText),
        colors: extractColors($, tileElement),
        format,
        sourceUrl: buildSourceUrl(href)
      };

      return MetagameEntrySchema.parse(entry) as MetagameEntry;
    })
    .get();

  return entries.sort((left, right) => right.metaShare - left.metaShare);
}

function extractSlug(href: string): string {
  const match = href.match(/\/archetype\/([^/?#]+)/);
  return match?.[1] ?? '';
}

function parsePercentage(value: string): number {
  return Number.parseFloat((Number.parseFloat(value.replace('%', '')) / 100).toFixed(4));
}

function parseDeckCount(value: string): number {
  return Number.parseInt(value.replace(/[()\s,]/g, ''), 10);
}

function extractColors($: cheerio.CheerioAPI, tile: cheerio.Cheerio<any>): string[] {
  return tile
    .find('span.manacost > i')
    .map((_, icon) => {
      const classes = ($(icon).attr('class') ?? '').split(/\s+/);
      const colorClass = classes.find((className) => /^ms-[wubrg]$/i.test(className));
      return colorClass?.slice(3).toUpperCase() ?? null;
    })
    .get()
    .filter((color): color is string => color !== null);
}

function buildSourceUrl(href: string): string {
  return new URL(href, MTGGOLDFISH_BASE_URL).toString();
}
