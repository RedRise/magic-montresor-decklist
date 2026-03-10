export type CardCategory = 'land' | 'creature-planeswalker' | 'other-permanent' | 'instant-sorcery';

export function categorizeCard(typeLine: string): CardCategory {
  const normalizedTypeLine = typeLine.toLowerCase();

  if (normalizedTypeLine.includes('land')) {
    return 'land';
  }

  if (normalizedTypeLine.includes('creature') || normalizedTypeLine.includes('planeswalker')) {
    return 'creature-planeswalker';
  }

  if (normalizedTypeLine.includes('instant') || normalizedTypeLine.includes('sorcery')) {
    return 'instant-sorcery';
  }

  return 'other-permanent';
}
