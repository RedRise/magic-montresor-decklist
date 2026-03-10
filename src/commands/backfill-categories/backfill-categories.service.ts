import type { DeckFile } from '../../types/index.js';
import type { CardData, CardLookup } from '../../scryfall/scryfall.service.js';
import { categorizeCard } from '../../utils/card-categories.js';

const NAME_OVERRIDES: { patterns: string[]; category: string }[] = [
  { patterns: ['aggro', 'burn', 'tokens', 'prowess', 'leyline aggro'], category: 'aggro' },
  { patterns: ['control'], category: 'control' },
  { patterns: ['combo', 'omniscience'], category: 'combo' },
];

export interface DeckMetrics {
  creatureRatio: number;
  avgCmc: number;
}

export function computeDeckMetrics(deck: DeckFile, cardLookup: CardLookup): DeckMetrics {
  let creatureCount = 0;
  let landCount = 0;
  let totalCount = 0;
  let cmcSum = 0;
  let nonLandCount = 0;

  for (const entry of deck.cards) {
    const cardData = cardLookup.get(entry.name);
    totalCount += entry.quantity;

    if (!cardData) {
      nonLandCount += entry.quantity;
      continue;
    }

    const cat = categorizeCard(cardData.typeLine);

    if (cat === 'land') {
      landCount += entry.quantity;
    } else {
      nonLandCount += entry.quantity;
      cmcSum += cardData.manaValue * entry.quantity;

      if (cat === 'creature-planeswalker') {
        creatureCount += entry.quantity;
      }
    }
  }

  const creatureRatio = nonLandCount > 0 ? creatureCount / nonLandCount : 0;
  const avgCmc = nonLandCount > 0 ? cmcSum / nonLandCount : 0;

  return { creatureRatio, avgCmc };
}

export function inferDeckCategory(deck: DeckFile, cardLookup: CardLookup): string | null {
  const totalCards = deck.cards.reduce((sum, c) => sum + c.quantity, 0);
  if (totalCards <= 5) return null;

  // Step 1: Name-based override
  const nameLower = deck.name.toLowerCase();
  for (const override of NAME_OVERRIDES) {
    for (const pattern of override.patterns) {
      if (nameLower.includes(pattern)) {
        return override.category;
      }
    }
  }

  // Step 2: Composition-based heuristic
  const { creatureRatio, avgCmc } = computeDeckMetrics(deck, cardLookup);

  if (creatureRatio >= 0.55 && avgCmc < 3.0) return 'aggro';
  if (avgCmc > 4.0 && creatureRatio < 0.30) return 'combo';
  if (creatureRatio < 0.35 && avgCmc >= 3.0) return 'control';

  return 'midrange';
}
