import { Hono } from 'hono';
import { listDecks } from '../../commands/list/list.service.js';
import { reduceDeck } from '../../commands/reduce/reduce.service.js';
import { getCardLookup, getStorage } from '../context.js';
import { SUPPORTED_FORMATS, type DeckFile } from '../../types/index.js';
import { computeAvgCmc, computeManaCurve } from '../../utils/mana-curve.js';
import { categorizeCard } from '../../utils/card-categories.js';
import { ReducedCardsBodySchema } from '../schemas.js';

const WUBRG = ['W', 'U', 'B', 'R', 'G'];

const deckRoutes = new Hono();

function toDeckDetailResponse(deck: DeckFile) {
  const lookup = getCardLookup();

  const enrichedCards = deck.cards.map((card) => {
    const data = lookup.get(card.name);
    return {
      ...card,
      typeLine: data?.typeLine ?? 'Unknown',
      manaCost: data?.manaCost ?? '',
      colorIdentity: data?.colorIdentity ?? [],
      category: categorizeCard(data?.typeLine ?? ''),
    };
  });

  const colorSet = new Set<string>();
  for (const card of enrichedCards) {
    for (const color of card.colorIdentity) {
      colorSet.add(color);
    }
  }
  const colors = WUBRG.filter((c) => colorSet.has(c));

  const manaCurve = computeManaCurve(deck.cards, lookup);
  const avgCmc = computeAvgCmc(deck.cards, lookup);
  const reducedManaCurve = deck.reducedCards
    ? computeManaCurve(deck.reducedCards, lookup)
    : undefined;
  const reducedAvgCmc = deck.reducedCards
    ? computeAvgCmc(deck.reducedCards, lookup)
    : undefined;

  return {
    ...deck,
    cards: enrichedCards,
    manaCurve,
    avgCmc,
    reducedManaCurve,
    reducedAvgCmc,
    colors,
  };
}

deckRoutes.get('/api/decks', async (c) => {
  const format = c.req.query('format');
  const category = c.req.query('category');
  const pedagogicalQuery = c.req.query('pedagogical');
  const tierQuery = c.req.query('tier');

  const tier = tierQuery !== undefined ? Number.parseInt(tierQuery, 10) : undefined;

  const decks = await listDecks(getStorage(), {
    format,
    category,
    tier: Number.isNaN(tier) ? undefined : (tier as 1 | 2 | 3),
    pedagogical: pedagogicalQuery === 'true' ? true : undefined
  }, getCardLookup());

  return c.json(decks);
});

deckRoutes.get('/api/formats/status', async (c) => {
  const storage = getStorage();
  const statuses = await Promise.all(
    SUPPORTED_FORMATS.map(async (format) => {
      const decks = await storage.list({ format });
      return [format, decks.length > 0] as const;
    })
  );

  return c.json(Object.fromEntries(statuses));
});

deckRoutes.get('/api/decks/:id', async (c) => {
  const id = c.req.param('id');
  const storage = getStorage();

  if (!(await storage.exists(id))) {
    return c.json({ error: 'Not found' }, 404);
  }

  const deck = await storage.load(id);
  return c.json(toDeckDetailResponse(deck));
});

deckRoutes.delete('/api/decks/:id', async (c) => {
  const id = c.req.param('id');
  const storage = getStorage();

  if (!(await storage.exists(id))) {
    return c.json({ error: 'Not found' }, 404);
  }

  await storage.delete(id);
  return c.body(null, 204);
});

deckRoutes.put('/api/decks/:id/reduced-cards', async (c) => {
  const id = c.req.param('id');
  const storage = getStorage();

  if (!(await storage.exists(id))) {
    return c.json({ error: 'Not found' }, 404);
  }

  const body = ReducedCardsBodySchema.parse(await c.req.json());
  const deck = await storage.load(id);

  const cardNames = body.reducedCards.map((card) => card.name);
  if (new Set(cardNames).size !== cardNames.length) {
    return c.json({ error: 'Duplicate card names in reduced cards.' }, 400);
  }

  const totalQuantity = body.reducedCards.reduce((sum, card) => sum + card.quantity, 0);
  if (totalQuantity !== 40) {
    return c.json({ error: 'Reduced cards must total exactly 40.' }, 400);
  }

  const deckCards = new Map(deck.cards.map((card) => [card.name, card.quantity]));

  for (const reducedCard of body.reducedCards) {
    const originalQuantity = deckCards.get(reducedCard.name);
    if (originalQuantity === undefined) {
      return c.json({ error: `Card not found in deck: ${reducedCard.name}` }, 400);
    }

    if (reducedCard.quantity > originalQuantity) {
      return c.json({ error: `Quantity exceeds original for card: ${reducedCard.name}` }, 400);
    }
  }

  deck.reducedCards = body.reducedCards;
  await storage.save(deck);

  return c.json(toDeckDetailResponse(deck));
});

deckRoutes.post('/api/decks/:id/reduce', async (c) => {
  const id = c.req.param('id');
  const storage = getStorage();

  if (!(await storage.exists(id))) {
    return c.json({ error: 'Not found' }, 404);
  }

  const deck = await storage.load(id);
  const overwrite = c.req.query('overwrite') === 'true';

  if ((deck.reducedCards?.length ?? 0) > 0 && !overwrite) {
    return c.json({ error: 'Deck already has a 40-card version. Use ?overwrite=true to replace.' }, 409);
  }

  const deckClone = JSON.parse(JSON.stringify(deck)) as DeckFile;
  reduceDeck(deckClone, getCardLookup());
  await storage.save(deckClone);

  return c.json(toDeckDetailResponse(deckClone));
});

export { deckRoutes };
