import type { CardData } from '../../scryfall/scryfall.service.js';
import type { DeckFile } from '../../types/index.js';
import { categorizeCard } from '../../utils/card-categories.js';

export type InferredCategory = 'aggro' | 'control' | 'combo' | 'midrange';

export interface DeckCategoryMetrics {
  inferredCategory: InferredCategory | null;
  creatureRatio: number;
  avgCmc: number;
  creatureCount: number;
  nonLandCount: number;
}

const AGGRO_NAME_PATTERNS = ['aggro', 'burn', 'tokens', 'prowess', 'leyline aggro'];
const CONTROL_NAME_PATTERNS = ['control'];
const COMBO_NAME_PATTERNS = ['combo', 'omniscience'];

function inferFromName(deckName: string): InferredCategory | null {
  if (AGGRO_NAME_PATTERNS.some(pattern => deckName.includes(pattern))) {
    return 'aggro';
  }

  if (CONTROL_NAME_PATTERNS.some(pattern => deckName.includes(pattern))) {
    return 'control';
  }

  if (COMBO_NAME_PATTERNS.some(pattern => deckName.includes(pattern))) {
    return 'combo';
  }

  return null;
}

export function computeDeckCategoryMetrics(deck: DeckFile, cardLookup: Map<string, CardData>): DeckCategoryMetrics {
  const totalCards = deck.cards.reduce((total, card) => total + card.quantity, 0);
  if (totalCards <= 5) {
    return {
      inferredCategory: null,
      creatureRatio: 0,
      avgCmc: 0,
      creatureCount: 0,
      nonLandCount: 0,
    };
  }

  const nameCategory = inferFromName(deck.name.toLowerCase());
  if (nameCategory) {
    return {
      inferredCategory: nameCategory,
      creatureRatio: 0,
      avgCmc: 0,
      creatureCount: 0,
      nonLandCount: 0,
    };
  }

  let landCount = 0;
  let creatureCount = 0;
  let nonLandCmcTotal = 0;

  for (const card of deck.cards) {
    const cardData = cardLookup.get(card.name);
    const category = categorizeCard(cardData?.typeLine ?? '');

    if (category === 'land') {
      landCount += card.quantity;
      continue;
    }

    if (category === 'creature-planeswalker') {
      creatureCount += card.quantity;
    }

    nonLandCmcTotal += (cardData?.manaValue ?? 0) * card.quantity;
  }

  const nonLandCount = totalCards - landCount;
  if (nonLandCount <= 0) {
    return {
      inferredCategory: null,
      creatureRatio: 0,
      avgCmc: 0,
      creatureCount,
      nonLandCount,
    };
  }

  const creatureRatio = creatureCount / nonLandCount;
  const avgCmc = nonLandCmcTotal / nonLandCount;

  let inferredCategory: InferredCategory;
  if (creatureRatio >= 0.55 && avgCmc < 3.0) {
    inferredCategory = 'aggro';
  } else if (avgCmc > 4.0 && creatureRatio < 0.3) {
    inferredCategory = 'combo';
  } else if (creatureRatio < 0.35 && avgCmc >= 3.0) {
    inferredCategory = 'control';
  } else {
    inferredCategory = 'midrange';
  }

  return {
    inferredCategory,
    creatureRatio,
    avgCmc,
    creatureCount,
    nonLandCount,
  };
}

export function inferDeckCategory(deck: DeckFile, cardLookup: Map<string, CardData>): string | null {
  return computeDeckCategoryMetrics(deck, cardLookup).inferredCategory;
}
