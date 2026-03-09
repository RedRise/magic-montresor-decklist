import { readFile } from 'node:fs/promises';
import { beforeAll, describe, expect, it } from 'vitest';
import { parseCategories } from './category-parser.js';

describe('parseCategories', () => {
  let html = '';

  beforeAll(async () => {
    html = await readFile(
      new URL('../../test/fixtures/mtgtop8-format-standard.html', import.meta.url),
      'utf8'
    );
  });

  it('parses AGGRO, CONTROL, and COMBO archetypes with overall meta share', () => {
    expect(parseCategories(html, 'standard')).toEqual([
      {
        archetype: 'Mono-Red Aggro',
        category: 'aggro',
        metaShare: 0.45,
        format: 'standard'
      },
      {
        archetype: 'Gruul Aggro',
        category: 'aggro',
        metaShare: 0.15,
        format: 'standard'
      },
      {
        archetype: 'Azorius Control',
        category: 'control',
        metaShare: 0.18,
        format: 'standard'
      },
      {
        archetype: 'Esper Control',
        category: 'control',
        metaShare: 0.1,
        format: 'standard'
      },
      {
        archetype: 'Indomitable Creativity',
        category: 'combo',
        metaShare: 0.08,
        format: 'standard'
      },
      {
        archetype: 'Aetherflux Reservoir',
        category: 'combo',
        metaShare: 0.05,
        format: 'standard'
      }
    ]);
  });

  it('throws when MTGTop8 category sections are missing', () => {
    expect(() => parseCategories('<table class="meta"></table>', 'modern')).toThrow(
      'No category sections found — MTGTop8 page structure may have changed. Check selector: td.meta_arch'
    );
  });
});
