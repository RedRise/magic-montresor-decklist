import * as cheerio from 'cheerio';
import type { SupportedFormat } from '../../types/formats.js';

export interface ArchetypeCategory {
  archetype: string;
  category: 'aggro' | 'control' | 'combo';
  metaShare: number;
  format: SupportedFormat;
}

const CATEGORY_MAP = {
  AGGRO: 'aggro',
  CONTROL: 'control',
  COMBO: 'combo'
} as const satisfies Record<string, ArchetypeCategory['category']>;

const NO_SECTIONS_ERROR =
  'No category sections found — MTGTop8 page structure may have changed. Check selector: td.meta_arch';

function parsePercent(text: string): number {
  return Number.parseFloat(text.replace('%', '').trim()) / 100;
}

export function parseCategories(html: string, format: SupportedFormat): ArchetypeCategory[] {
  const $ = cheerio.load(html);
  const sections = $('td.meta_arch');

  if (sections.length === 0) {
    throw new Error(NO_SECTIONS_ERROR);
  }

  const categories: ArchetypeCategory[] = [];

  sections.each((_, section) => {
    const sectionElement = $(section);
    const rawCategory = sectionElement.find('td.cat').first().text().trim().toUpperCase();
    const category = CATEGORY_MAP[rawCategory as keyof typeof CATEGORY_MAP];

    if (!category) {
      return;
    }

    sectionElement.find('tr').slice(1).each((__, row) => {
      const rowElement = $(row);
      const archetype = rowElement.find('a').first().text().trim();
      const metaShareText = rowElement.find('td.prc2').first().text().trim();

      if (!archetype || !metaShareText) {
        return;
      }

      categories.push({
        archetype,
        category,
        metaShare: parsePercent(metaShareText),
        format
      });
    });
  });

  return categories;
}
