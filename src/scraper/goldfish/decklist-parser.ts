import * as cheerio from 'cheerio';
import { consola } from 'consola';
import type { CardEntry } from '../../types/deck.js';
import { CardEntrySchema } from '../../types/schemas.js';

const DECK_INPUT_SELECTOR = 'input#deck_input_deck';
const MISSING_DECK_INPUT_ERROR = 'Deck input element not found — MTGGoldfish page structure may have changed. Check selector: #deck_input_deck';

export function parseDecklistPage(html: string): CardEntry[] {
  const $ = cheerio.load(html);
  const deckText = $(DECK_INPUT_SELECTOR).attr('value');

  if (deckText === undefined) {
    throw new Error(MISSING_DECK_INPUT_ERROR);
  }

  return parseMtgoDecklist(deckText).mainboard;
}

export function parseMtgoDecklist(text: string): { mainboard: CardEntry[]; sideboard: CardEntry[] } {
  const mainboard: CardEntry[] = [];
  const sideboard: CardEntry[] = [];
  let inSideboard = false;

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();

    if (line === '') {
      if (!inSideboard && mainboard.length > 0) {
        inSideboard = true;
      }

      continue;
    }

    if (/^sideboard$/i.test(line)) {
      inSideboard = true;
      continue;
    }

    const match = line.match(/^(\d+)\s+(.+)$/);

    if (!match) {
      throw new Error(`Invalid MTGO decklist line: ${rawLine}`);
    }

    const card = CardEntrySchema.parse({
      quantity: Number.parseInt(match[1], 10),
      name: match[2]
    }) as CardEntry;

    if (inSideboard) {
      sideboard.push(card);
    } else {
      mainboard.push(card);
    }
  }

  const mainboardCount = mainboard.reduce((total, card) => total + card.quantity, 0);

  if (mainboardCount !== 60) {
    consola.warn(`Expected 60 mainboard cards but found ${mainboardCount}`);
  }

  return { mainboard, sideboard };
}
