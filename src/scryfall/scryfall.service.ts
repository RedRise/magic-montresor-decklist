import axios from 'axios';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { chain } from 'stream-chain';
import { parser } from 'stream-json';
import { streamArray } from 'stream-json/streamers/StreamArray.js';
import { consola } from 'consola';

const CACHE_FILE_NAME = 'card-lookup.json';
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const SCRYFALL_BULK_DATA_URL = 'https://api.scryfall.com/bulk-data';

export interface CardData {
  name: string;
  manaValue: number;
  manaCost: string;
  typeLine: string;
  colorIdentity: string[];
  oracleText: string;
}

export type CardLookup = Map<string, CardData>;

let cachedLookup: CardLookup | null = null;

interface RawCardFace {
  name?: unknown;
  mana_value?: unknown;
  mana_cost?: unknown;
  oracle_text?: unknown;
}

interface RawCard {
  name?: unknown;
  cmc?: unknown;
  mana_cost?: unknown;
  mana_value?: unknown;
  type_line?: unknown;
  color_identity?: unknown;
  oracle_text?: unknown;
  card_faces?: unknown;
  layout?: unknown;
}

function isString(value: unknown): value is string {
  return typeof value === 'string';
}

function toNumber(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function toColorIdentity(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter(isString);
}

function toCardFaces(value: unknown): RawCardFace[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter(face => typeof face === 'object' && face !== null) as RawCardFace[];
}

function addCardToLookup(lookup: CardLookup, rawCard: unknown): void {
  if (typeof rawCard !== 'object' || rawCard === null) {
    return;
  }

  const card = rawCard as RawCard;

  // Skip non-playable card types: art_series ("Card // Card"), tokens, emblems
  const NON_PLAYABLE_LAYOUTS = new Set([
    'art_series', 'token', 'double_faced_token', 'emblem', 'planar', 'scheme', 'vanguard',
  ]);
  if (isString(card.layout) && NON_PLAYABLE_LAYOUTS.has(card.layout)) {
    return;
  }

  if (!isString(card.name) || !isString(card.type_line)) {
    return;
  }

  const faces = toCardFaces(card.card_faces);
  const firstFace = faces[0];
  const hasFaces = faces.length > 0;

  const cardData: CardData = {
    name: card.name,
    manaValue: toNumber(card.cmc),
    manaCost: hasFaces && isString(firstFace?.mana_cost)
      ? firstFace.mana_cost
      : (isString(card.mana_cost) ? card.mana_cost : ''),
    typeLine: card.type_line,
    colorIdentity: toColorIdentity(card.color_identity),
    oracleText: hasFaces && isString(firstFace?.oracle_text)
      ? firstFace.oracle_text
      : (isString(card.oracle_text) ? card.oracle_text : ''),
  };

  lookup.set(card.name, cardData);

  if (card.name.includes(' // ')) {
    for (const face of faces) {
      if (isString(face.name)) {
        lookup.set(face.name, cardData);
      }
    }
  }
}

export function buildCardLookup(cards: unknown[]): CardLookup {
  const lookup: CardLookup = new Map();

  for (const card of cards) {
    addCardToLookup(lookup, card);
  }

  return lookup;
}

async function readCache(cachePath: string): Promise<CardLookup> {
  const raw = await fs.readFile(cachePath, 'utf-8');
  return new Map(JSON.parse(raw) as [string, CardData][]);
}

async function cacheIsFresh(cachePath: string): Promise<boolean> {
  try {
    const stats = await fs.stat(cachePath);
    return Date.now() - stats.mtime.getTime() < CACHE_TTL_MS;
  } catch {
    return false;
  }
}

async function fetchOracleCardsDownloadUri(): Promise<string> {
  const response = await axios.get(SCRYFALL_BULK_DATA_URL);
  const bulkData = (response.data as { data?: Array<{ type?: string; download_uri?: string }> })?.data ?? [];
  const oracleCards = bulkData.find(item => item.type === 'oracle_cards' || item.type === 'oracle-cards');

  if (!oracleCards?.download_uri) {
    throw new Error('Unable to locate oracle-cards download URL from Scryfall bulk data endpoint.');
  }

  return oracleCards.download_uri;
}

async function downloadAndBuildLookup(): Promise<CardLookup> {
  const downloadUri = await fetchOracleCardsDownloadUri();

  consola.info('Downloading Scryfall card data...');
  const response = await axios.get(downloadUri, { responseType: 'stream' });

  consola.info('Processing cards...');
  const lookup: CardLookup = new Map();
  const pipeline = chain([
    response.data,
    parser(),
    streamArray(),
  ]);

  pipeline.on('data', (chunk: { value: unknown }) => {
    addCardToLookup(lookup, chunk.value);
  });

  await new Promise<void>((resolve, reject) => {
    pipeline.on('end', () => resolve());
    pipeline.on('error', reject);
  });

  return lookup;
}

export async function ensureCardLookup(dataDir: string): Promise<CardLookup> {
  await fs.mkdir(dataDir, { recursive: true });
  const cachePath = path.join(dataDir, CACHE_FILE_NAME);

  if (await cacheIsFresh(cachePath)) {
    return readCache(cachePath);
  }

  const lookup = await downloadAndBuildLookup();
  await fs.writeFile(cachePath, JSON.stringify([...lookup.entries()]), 'utf-8');

  return lookup;
}

export async function getCardLookup(dataDir = 'data'): Promise<CardLookup> {
  if (cachedLookup) {
    return cachedLookup;
  }

  cachedLookup = await ensureCardLookup(dataDir);
  return cachedLookup;
}
