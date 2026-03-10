import type { CardEntry } from '../types/deck.js';
import type { CardCategory } from '../utils/card-categories.js';

export interface EnrichedCardEntry extends CardEntry {
  typeLine: string;
  manaCost: string;
  colorIdentity: string[];
  category: CardCategory;
}

export interface ApiDeckSummary {
  id: string;
  name: string;
  format: string;
  tier?: 1 | 2 | 3;
  category?: string;
  cardCount: number;
  hasReduced: boolean;
  pedagogical: boolean;
  teaches?: string[];
  metaShare?: number;
  colors: string[];
}

export interface ManaCurve {
  [key: string]: number;  // "0", "1", "2", "3", "4", "5+"
}

export interface ApiDeckDetail {
  id: string;
  name: string;
  format: string;
  source: string;
  sourceUrl?: string;
  tier?: number;
  metaShare?: number;
  category?: string;
  scrapedAt: string;
  cardCount: number;
  cards: EnrichedCardEntry[];
  reducedCards?: CardEntry[];
  pedagogical?: boolean;
  teaches?: string[];
  manaCurve: ManaCurve;
  avgCmc: number;
  reducedManaCurve?: ManaCurve;
  reducedAvgCmc?: number;
  colors: string[];
}

export interface ApiFormatStatus {
  standard: boolean;
  modern: boolean;
  pauper: boolean;
  legacy: boolean;
}

export interface ApiScrapeJob {
  jobId: string;
}

export interface ApiScrapeStatus {
  status: 'running' | 'complete' | 'failed';
  result?: {
    format: string;
    archetypesFound: number;
    decksSaved: number;
    errors: string[];
  };
  error?: string;
}

export interface ApiGenerateResult {
  deckIds: string[];
}
