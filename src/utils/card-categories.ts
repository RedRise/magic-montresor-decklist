export type CardCategory = 'land' | 'creature-planeswalker' | 'other-permanent' | 'instant-sorcery';

export const SECTION_ORDER: CardCategory[] = [
  'land',
  'creature-planeswalker',
  'other-permanent',
  'instant-sorcery',
];

export const SECTION_LABELS: Record<CardCategory, string> = {
  'land': 'Lands',
  'creature-planeswalker': 'Creatures & Planeswalkers',
  'other-permanent': 'Other Permanents',
  'instant-sorcery': 'Instants & Sorceries',
};

export function categorizeCard(typeLine: string): CardCategory {
  const frontFace = typeLine.split(' // ')[0].trim();

  if (/Land/i.test(frontFace)) return 'land';
  if (/Creature/i.test(frontFace)) return 'creature-planeswalker';
  if (/Planeswalker/i.test(frontFace)) return 'creature-planeswalker';
  if (/Artifact/i.test(frontFace)) return 'other-permanent';
  if (/Enchantment/i.test(frontFace)) return 'other-permanent';
  if (/Battle/i.test(frontFace)) return 'other-permanent';
  if (/Instant/i.test(frontFace)) return 'instant-sorcery';
  if (/Sorcery/i.test(frontFace)) return 'instant-sorcery';

  return 'instant-sorcery';
}

export function groupCardsByCategory<T>(
  cards: T[],
  getTypeLine: (card: T) => string,
): Record<CardCategory, T[]> {
  const groups: Record<CardCategory, T[]> = {
    'land': [],
    'creature-planeswalker': [],
    'other-permanent': [],
    'instant-sorcery': [],
  };

  for (const card of cards) {
    const category = categorizeCard(getTypeLine(card));
    groups[category].push(card);
  }

  return groups;
}
