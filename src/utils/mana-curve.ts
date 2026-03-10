import type { CardLookup } from '../scryfall/scryfall.service.js';
import type { CardEntry } from '../types/deck.js';

export interface ManaCurve {
  [key: string]: number;
}

export function computeManaCurve(cards: CardEntry[], cardLookup: CardLookup): ManaCurve {
  const curve: ManaCurve = { '0': 0, '1': 0, '2': 0, '3': 0, '4': 0, '5+': 0 };

  for (const card of cards) {
    const cardData = cardLookup.get(card.name);
    const manaValue = cardData?.manaValue ?? 0;

    if (cardData?.typeLine && /land/i.test(cardData.typeLine)) {
      continue;
    }

    const key = manaValue >= 5 ? '5+' : String(manaValue);
    curve[key] = (curve[key] ?? 0) + card.quantity;
  }

  return curve;
}
