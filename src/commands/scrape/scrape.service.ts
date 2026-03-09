import { consola } from 'consola';
import { parseDecklistPage } from '../../scraper/goldfish/decklist-parser.js';
import { parseMetagame } from '../../scraper/goldfish/metagame-parser.js';
import { parseCategories, type ArchetypeCategory } from '../../scraper/mtgtop8/category-parser.js';
import type { Fetcher } from '../../scraper/fetcher/fetcher.interface.js';
import type { DeckStorage } from '../../storage/storage.interface.js';
import {
  MTGGOLDFISH_FORMAT_SLUGS,
  MTGTOP8_FORMAT_CODES,
  type DeckFile,
  type MetagameEntry,
  type SupportedFormat
} from '../../types/index.js';

const ARCHETYPE_COLOR_TOKENS: Array<{ pattern: RegExp; colors: string[] }> = [
  { pattern: /\bmono[-\s]?white\b/i, colors: ['W'] },
  { pattern: /\bmono[-\s]?blue\b/i, colors: ['U'] },
  { pattern: /\bmono[-\s]?black\b/i, colors: ['B'] },
  { pattern: /\bmono[-\s]?red\b/i, colors: ['R'] },
  { pattern: /\bmono[-\s]?green\b/i, colors: ['G'] },
  { pattern: /\bazorius\b/i, colors: ['W', 'U'] },
  { pattern: /\bdimir\b/i, colors: ['U', 'B'] },
  { pattern: /\brakdos\b/i, colors: ['B', 'R'] },
  { pattern: /\bgruul\b/i, colors: ['R', 'G'] },
  { pattern: /\bselesnya\b/i, colors: ['G', 'W'] },
  { pattern: /\borzhov\b/i, colors: ['W', 'B'] },
  { pattern: /\bizzet\b/i, colors: ['U', 'R'] },
  { pattern: /\bgolgari\b/i, colors: ['B', 'G'] },
  { pattern: /\bboros\b/i, colors: ['R', 'W'] },
  { pattern: /\bsimic\b/i, colors: ['G', 'U'] },
  { pattern: /\besper\b/i, colors: ['W', 'U', 'B'] },
  { pattern: /\bgrixis\b/i, colors: ['U', 'B', 'R'] },
  { pattern: /\bjund\b/i, colors: ['B', 'R', 'G'] },
  { pattern: /\bnaya\b/i, colors: ['R', 'G', 'W'] },
  { pattern: /\bbant\b/i, colors: ['G', 'W', 'U'] },
  { pattern: /\bjeskai\b/i, colors: ['U', 'R', 'W'] },
  { pattern: /\bsultai\b/i, colors: ['B', 'G', 'U'] },
  { pattern: /\bmardu\b/i, colors: ['R', 'W', 'B'] },
  { pattern: /\btemur\b/i, colors: ['G', 'U', 'R'] },
  { pattern: /\babzan\b/i, colors: ['W', 'B', 'G'] },
  { pattern: /\bfive[-\s]?color\b/i, colors: ['W', 'U', 'B', 'R', 'G'] },
  { pattern: /\b4c\b/i, colors: ['W', 'U', 'B', 'R', 'G'] }
];

export interface ScrapeResult {
  format: SupportedFormat;
  archetypesFound: number;
  decksSaved: number;
  errors: string[];
}

export async function scrapeFormat(
  format: SupportedFormat,
  fetcher: Fetcher,
  storage: DeckStorage
): Promise<ScrapeResult> {
  const errors: string[] = [];
  const formatSlug = MTGGOLDFISH_FORMAT_SLUGS[format];
  const formatCode = MTGTOP8_FORMAT_CODES[format];

  consola.info(`Scraping ${format} metagame...`);
  const metagameResponse = await fetcher.fetch(`https://www.mtggoldfish.com/metagame/${formatSlug}/full#paper`);
  const entries = parseMetagame(metagameResponse.html, format);
  const categorizedEntries = await applyCategories(entries, format, fetcher, formatCode);

  consola.info(`Found ${categorizedEntries.length} archetypes`);

  let decksSaved = 0;
  for (const entry of categorizedEntries) {
    try {
      consola.info(`Downloading deck: ${entry.archetype}...`);
      const archetypeResponse = await fetcher.fetch(entry.sourceUrl);
      const cards = parseDecklistPage(archetypeResponse.html);
      const cardCount = cards.reduce((total, card) => total + card.quantity, 0);

      const deck: DeckFile = {
        id: `${format}-${entry.slug}`,
        name: entry.archetype,
        format: entry.format,
        source: 'mtggoldfish',
        sourceUrl: entry.sourceUrl,
        scrapedAt: new Date().toISOString(),
        metaShare: entry.metaShare,
        category: entry.category,
        cards,
        cardCount
      };

      await storage.save(deck);
      decksSaved += 1;
    } catch (error) {
      errors.push(`Failed to scrape ${entry.archetype}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  return {
    format,
    archetypesFound: categorizedEntries.length,
    decksSaved,
    errors
  };
}

async function applyCategories(
  entries: MetagameEntry[],
  format: SupportedFormat,
  fetcher: Fetcher,
  formatCode: string
): Promise<MetagameEntry[]> {
  const top8Response = await fetcher.fetch(`https://www.mtgtop8.com/format?f=${formatCode}`, { encoding: 'latin1' });
  const categories = parseCategories(top8Response.html, format);
  const bestByColors = bestCategoryByColors(categories);

  return entries.map((entry) => {
    const colorKey = toColorKey(entry.colors);
    const matched = bestByColors.get(colorKey);
    return matched ? { ...entry, category: matched.category } : entry;
  });
}

function bestCategoryByColors(categories: ArchetypeCategory[]): Map<string, ArchetypeCategory> {
  const byColors = new Map<string, ArchetypeCategory>();

  for (const category of categories) {
    const colors = inferColorsFromArchetype(category.archetype);
    if (colors.length === 0) {
      continue;
    }

    const colorKey = toColorKey(colors);
    const existing = byColors.get(colorKey);
    if (!existing || category.metaShare > existing.metaShare) {
      byColors.set(colorKey, category);
    }
  }

  return byColors;
}

function inferColorsFromArchetype(archetype: string): string[] {
  for (const token of ARCHETYPE_COLOR_TOKENS) {
    if (token.pattern.test(archetype)) {
      return token.colors;
    }
  }

  return [];
}

function toColorKey(colors: string[]): string {
  return [...colors].sort().join(',');
}
