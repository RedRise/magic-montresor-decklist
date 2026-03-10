import { JsonStorage } from '../storage/index.js';
import { ensureCardLookup, type CardLookup } from '../scryfall/index.js';

const storage = new JsonStorage('decks');
let cardLookup: CardLookup = new Map();

export function getStorage() {
  return storage;
}

export function getCardLookup() {
  return cardLookup;
}

export async function warmCardLookup(dataDir = 'data'): Promise<void> {
  try {
    cardLookup = await ensureCardLookup(dataDir);
    console.log(`Card lookup loaded: ${cardLookup.size} cards`);
  } catch (err) {
    console.warn('Failed to pre-warm card lookup:', err);
  }
}
