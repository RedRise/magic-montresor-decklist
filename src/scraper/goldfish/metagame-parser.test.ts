import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseMetagame } from './metagame-parser.js';

const fixtureHtml = readFileSync(
  new URL('../../test/fixtures/mtggoldfish-metagame-standard.html', import.meta.url),
  'utf8'
);

describe('parseMetagame', () => {
  it('parses MTGGoldfish archetype tiles into validated metagame entries', () => {
    const entries = parseMetagame(fixtureHtml, 'standard');

    expect(entries).toHaveLength(6);
    expect(entries).toEqual([
      {
        archetype: 'Izzet Lessons',
        slug: 'standard-izzet-lessons-mom',
        metaShare: 0.12,
        deckCount: 554,
        colors: ['U', 'R'],
        format: 'standard',
        sourceUrl: 'https://www.mtggoldfish.com/archetype/standard-izzet-lessons-mom'
      },
      {
        archetype: 'Mono-Red Aggro',
        slug: 'standard-mono-red-aggro-one',
        metaShare: 0.085,
        deckCount: 391,
        colors: ['R'],
        format: 'standard',
        sourceUrl: 'https://www.mtggoldfish.com/archetype/standard-mono-red-aggro-one'
      },
      {
        archetype: 'Esper Midrange',
        slug: 'standard-esper-midrange-mom',
        metaShare: 0.042,
        deckCount: 193,
        colors: ['W', 'U', 'B'],
        format: 'standard',
        sourceUrl: 'https://www.mtggoldfish.com/archetype/standard-esper-midrange-mom'
      },
      {
        archetype: 'Azorius Control',
        slug: 'standard-azorius-control-mom',
        metaShare: 0.031,
        deckCount: 143,
        colors: ['W', 'U'],
        format: 'standard',
        sourceUrl: 'https://www.mtggoldfish.com/archetype/standard-azorius-control-mom'
      },
      {
        archetype: 'Temur Ramp',
        slug: 'standard-temur-ramp-one',
        metaShare: 0.018,
        deckCount: 83,
        colors: ['U', 'R', 'G'],
        format: 'standard',
        sourceUrl: 'https://www.mtggoldfish.com/archetype/standard-temur-ramp-one'
      },
      {
        archetype: 'Gruul Aggro',
        slug: 'standard-gruul-aggro-one',
        metaShare: 0.012,
        deckCount: 55,
        colors: ['R', 'G'],
        format: 'standard',
        sourceUrl: 'https://www.mtggoldfish.com/archetype/standard-gruul-aggro-one'
      }
    ]);
  });

  it('sorts entries by descending metagame share', () => {
    const html = `
      <div class="archetype-tile">
        <span class="deck-price-paper"><a href="/archetype/standard-second">Second</a></span>
        <span class="manacost"><i class="ms ms-cost ms-u"></i></span>
        <div class="archetype-tile-statistic-value">1.0%</div>
        <span class="archetype-deck-count">(10)</span>
      </div>
      <div class="archetype-tile">
        <span class="deck-price-paper"><a href="/archetype/standard-first">First</a></span>
        <span class="manacost"><i class="ms ms-cost ms-r"></i></span>
        <div class="archetype-tile-statistic-value">9.0%</div>
        <span class="archetype-deck-count">(90)</span>
      </div>
    `;

    const entries = parseMetagame(html, 'standard');

    expect(entries.map((entry) => entry.slug)).toEqual(['standard-first', 'standard-second']);
  });

  it('throws a descriptive error when no archetype tiles are found', () => {
    expect(() => parseMetagame('<div>empty</div>', 'standard')).toThrow(
      'No archetype tiles found — MTGGoldfish page structure may have changed. Check selector: div.archetype-tile'
    );
  });

  it('fails loudly when extracted values do not satisfy the schema', () => {
    const html = `
      <div class="archetype-tile">
        <span class="deck-price-paper"><a href="/archetype/standard-bad-data">Bad Data</a></span>
        <span class="manacost"><i class="ms ms-cost ms-g"></i></span>
        <div class="archetype-tile-statistic-value">not-a-percent</div>
        <span class="archetype-deck-count">(12)</span>
      </div>
    `;

    expect(() => parseMetagame(html, 'standard')).toThrow();
  });
});
