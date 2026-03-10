import { describe, expect, it } from 'vitest';
import { categorizeCard, groupCardsByCategory, SECTION_ORDER, SECTION_LABELS } from './card-categories.js';

describe('categorizeCard', () => {
  it('categorizes basic land', () => {
    expect(categorizeCard('Land')).toBe('land');
  });

  it('categorizes basic land with subtype', () => {
    expect(categorizeCard('Basic Land — Mountain')).toBe('land');
  });

  it('categorizes land with multiple types', () => {
    expect(categorizeCard('Land — Mountain Plains')).toBe('land');
  });

  it('categorizes creature', () => {
    expect(categorizeCard('Creature — Human')).toBe('creature-planeswalker');
  });

  it('categorizes legendary creature', () => {
    expect(categorizeCard('Legendary Creature — Dwarf Noble')).toBe('creature-planeswalker');
  });

  it('categorizes planeswalker', () => {
    expect(categorizeCard('Planeswalker — Chandra')).toBe('creature-planeswalker');
  });

  it('categorizes legendary planeswalker', () => {
    expect(categorizeCard('Legendary Planeswalker — Chandra')).toBe('creature-planeswalker');
  });

  it('categorizes instant', () => {
    expect(categorizeCard('Instant')).toBe('instant-sorcery');
  });

  it('categorizes sorcery', () => {
    expect(categorizeCard('Sorcery')).toBe('instant-sorcery');
  });

  it('categorizes sorcery with subtype', () => {
    expect(categorizeCard('Sorcery — Arcane')).toBe('instant-sorcery');
  });

  it('categorizes artifact', () => {
    expect(categorizeCard('Artifact')).toBe('other-permanent');
  });

  it('categorizes artifact equipment', () => {
    expect(categorizeCard('Artifact — Equipment')).toBe('other-permanent');
  });

  it('categorizes enchantment', () => {
    expect(categorizeCard('Enchantment')).toBe('other-permanent');
  });

  it('categorizes enchantment aura', () => {
    expect(categorizeCard('Enchantment — Aura')).toBe('other-permanent');
  });

  // Multi-type cards
  it('categorizes artifact creature as creature (creature priority)', () => {
    expect(categorizeCard('Artifact Creature — Construct')).toBe('creature-planeswalker');
  });

  it('categorizes enchantment creature as creature (creature priority)', () => {
    expect(categorizeCard('Enchantment Creature — God')).toBe('creature-planeswalker');
  });

  it('categorizes enchantment land as land (land priority)', () => {
    expect(categorizeCard('Enchantment Land')).toBe('land');
  });

  // DFC cards
  it('categorizes DFC by first face (creature // land → creature)', () => {
    expect(categorizeCard('Creature — Human // Land')).toBe('creature-planeswalker');
  });

  it('categorizes DFC by first face (land // creature → land)', () => {
    expect(categorizeCard('Land // Creature')).toBe('land');
  });

  // Edge cases
  it('categorizes tribal instant as instant', () => {
    expect(categorizeCard('Tribal Instant — Goblin')).toBe('instant-sorcery');
  });

  it('returns instant-sorcery for empty string', () => {
    expect(categorizeCard('')).toBe('instant-sorcery');
  });

  it('returns instant-sorcery for unknown type', () => {
    expect(categorizeCard('Conspiracy')).toBe('instant-sorcery');
  });

  it('categorizes battle as other-permanent', () => {
    expect(categorizeCard('Battle — Siege')).toBe('other-permanent');
  });
});

describe('SECTION_ORDER', () => {
  it('has lands first', () => {
    expect(SECTION_ORDER[0]).toBe('land');
  });

  it('has 4 categories', () => {
    expect(SECTION_ORDER).toHaveLength(4);
  });
});

describe('SECTION_LABELS', () => {
  it('has label for each category', () => {
    expect(SECTION_LABELS['land']).toBe('Lands');
    expect(SECTION_LABELS['creature-planeswalker']).toBe('Creatures & Planeswalkers');
    expect(SECTION_LABELS['other-permanent']).toBe('Other Permanents');
    expect(SECTION_LABELS['instant-sorcery']).toBe('Instants & Sorceries');
  });
});

describe('groupCardsByCategory', () => {
  it('groups mixed cards into correct sections', () => {
    const cards = [
      { name: 'Lightning Bolt', type: 'Instant' },
      { name: 'Mountain', type: 'Basic Land — Mountain' },
      { name: 'Goblin Guide', type: 'Creature — Goblin Scout' },
      { name: 'Sol Ring', type: 'Artifact' },
      { name: 'Counterspell', type: 'Instant' },
      { name: 'Rancor', type: 'Enchantment — Aura' },
      { name: 'Chandra', type: 'Planeswalker — Chandra' },
    ];

    const groups = groupCardsByCategory(cards, (c) => c.type);

    expect(groups['land']).toHaveLength(1);
    expect(groups['land'][0].name).toBe('Mountain');

    expect(groups['creature-planeswalker']).toHaveLength(2);
    expect(groups['creature-planeswalker'].map(c => c.name)).toEqual(['Goblin Guide', 'Chandra']);

    expect(groups['other-permanent']).toHaveLength(2);
    expect(groups['other-permanent'].map(c => c.name)).toEqual(['Sol Ring', 'Rancor']);

    expect(groups['instant-sorcery']).toHaveLength(2);
    expect(groups['instant-sorcery'].map(c => c.name)).toEqual(['Lightning Bolt', 'Counterspell']);
  });

  it('returns empty arrays for categories with no cards', () => {
    const groups = groupCardsByCategory([], (c: { type: string }) => c.type);

    expect(groups['land']).toEqual([]);
    expect(groups['creature-planeswalker']).toEqual([]);
    expect(groups['other-permanent']).toEqual([]);
    expect(groups['instant-sorcery']).toEqual([]);
  });
});
