import { consola } from 'consola';
import type { CardLookup } from '../../scryfall/scryfall.service.js';
import type { CardEntry, DeckFile } from '../../types/index.js';

function sumCards(cards: CardEntry[]): number {
  return cards.reduce((total, card) => total + card.quantity, 0);
}

function isLand(cardName: string, cardLookup: CardLookup): boolean {
  const typeLine = cardLookup.get(cardName)?.typeLine ?? '';
  return /land/i.test(typeLine);
}

function isBasicLand(cardName: string, cardLookup: CardLookup): boolean {
  const typeLine = cardLookup.get(cardName)?.typeLine ?? '';
  return /basic\s+land/i.test(typeLine);
}

function cardScore(card: CardEntry, cardLookup: CardLookup): number {
  const manaValue = cardLookup.get(card.name)?.manaValue ?? 0;
  const manaEfficiency = 1 / (manaValue + 1);
  const cmcPenalty = Math.max(0, manaValue - 3) * 0.5;
  const quantityBonus = card.quantity * 0.3;

  return manaEfficiency + quantityBonus - cmcPenalty;
}

function buildWinConditionSet(nonLands: CardEntry[], cardLookup: CardLookup): Set<string> {
  let highestCmcCard: CardEntry | undefined;

  for (const card of nonLands) {
    const manaValue = cardLookup.get(card.name)?.manaValue ?? 0;
    const currentHighestManaValue = highestCmcCard ? (cardLookup.get(highestCmcCard.name)?.manaValue ?? 0) : -1;
    if (!highestCmcCard || manaValue > currentHighestManaValue) {
      highestCmcCard = card;
    }
  }

  const keywordWinCondition = nonLands.find((card) => {
    const oracleText = cardLookup.get(card.name)?.oracleText ?? '';
    return /damage|deals/i.test(oracleText);
  });

  const winConditions = new Set<string>();
  if (highestCmcCard) {
    winConditions.add(highestCmcCard.name);
  }
  if (keywordWinCondition) {
    winConditions.add(keywordWinCondition.name);
  }

  return winConditions;
}

function reduceBasicLandsProportionally(cards: CardEntry[], currentLands: number, targetLands: number, cardLookup: CardLookup): void {
  const toCut = currentLands - targetLands;
  if (toCut <= 0) {
    return;
  }

  const basicLandCards = cards.filter((card) => card.quantity > 0 && isBasicLand(card.name, cardLookup));
  const totalBasicLands = sumCards(basicLandCards);

  if (basicLandCards.length === 0 || totalBasicLands === 0) {
    return;
  }

  const plannedCuts = basicLandCards.map((card) => {
    const exactCut = (card.quantity / totalBasicLands) * toCut;
    const floorCut = Math.floor(exactCut);

    return {
      card,
      cut: Math.min(floorCut, card.quantity),
      fractionalPart: exactCut - floorCut,
    };
  });

  let assignedCuts = plannedCuts.reduce((total, plan) => total + plan.cut, 0);
  if (assignedCuts < toCut) {
    plannedCuts.sort((left, right) => right.fractionalPart - left.fractionalPart);
    let index = 0;

    while (assignedCuts < toCut) {
      const plan = plannedCuts[index % plannedCuts.length];
      if (plan.card.quantity - plan.cut > 0) {
        plan.cut += 1;
        assignedCuts += 1;
      }
      index += 1;

      if (index > plannedCuts.length * 20) {
        break;
      }
    }
  }

  for (const plan of plannedCuts) {
    plan.card.quantity -= plan.cut;
  }
}

export function reduceDeck(deck: DeckFile, cardLookup: CardLookup): DeckFile {
  const originalTotal = sumCards(deck.cards);

  if (originalTotal !== 60) {
    consola.warn(`Expected 60-card deck, received ${originalTotal} cards for ${deck.name}`);
  }

  if (originalTotal <= 40) {
    return deck;
  }

  const reducedCards = deck.cards.map((card) => ({ ...card }));
  const originalCoreCards = new Set(deck.cards.filter((card) => card.quantity >= 4).map((card) => card.name));

  const currentLands = reducedCards
    .filter((card) => isLand(card.name, cardLookup))
    .reduce((total, card) => total + card.quantity, 0);

  const targetLands = Math.min(18, Math.max(15, Math.round(40 * (currentLands / originalTotal))));
  reduceBasicLandsProportionally(reducedCards, currentLands, targetLands, cardLookup);

  let updatedLandCount = reducedCards
    .filter((card) => isLand(card.name, cardLookup))
    .reduce((total, card) => total + card.quantity, 0);

  if (updatedLandCount > targetLands) {
    const nonBasicLands = reducedCards.filter((card) => card.quantity > 0 && isLand(card.name, cardLookup) && !isBasicLand(card.name, cardLookup));
    nonBasicLands.sort((left, right) => right.quantity - left.quantity);

    for (const land of nonBasicLands) {
      while (land.quantity > 0 && updatedLandCount > targetLands) {
        land.quantity -= 1;
        updatedLandCount -= 1;
      }

      if (updatedLandCount <= targetLands) {
        break;
      }
    }
  }

  const nonLands = reducedCards.filter((card) => !isLand(card.name, cardLookup));
  const winConditions = buildWinConditionSet(nonLands, cardLookup);

  while (sumCards(reducedCards) > 40) {
    const sortedNonLands = reducedCards
      .filter((card) => card.quantity > 0 && !isLand(card.name, cardLookup))
      .sort((left, right) => cardScore(left, cardLookup) - cardScore(right, cardLookup));

    let cutAny = false;

    for (const card of sortedNonLands) {
      let minCopies = 0;
      if (originalCoreCards.has(card.name)) {
        minCopies = 2;
      }
      if (winConditions.has(card.name)) {
        minCopies = Math.max(minCopies, 1);
      }
      if (card.quantity <= minCopies) {
        continue;
      }

      card.quantity -= 1;
      cutAny = true;
      break;
    }

    if (!cutAny) {
      const extraLands = reducedCards
        .filter((card) => card.quantity > 0 && isLand(card.name, cardLookup))
        .sort((left, right) => right.quantity - left.quantity);

      for (const land of extraLands) {
        const minCopies = originalCoreCards.has(land.name) ? 2 : 0;
        if (land.quantity > minCopies) {
          land.quantity -= 1;
          cutAny = true;
          break;
        }
      }
    }

    if (!cutAny) {
      break;
    }
  }

  deck.reducedCards = reducedCards.filter((card) => card.quantity > 0);
  return deck;
}
