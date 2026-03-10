export type CardCategory = 'land' | 'creature-planeswalker' | 'other-permanent' | 'instant-sorcery';

export interface CardEntry {
  name: string;
  quantity: number;
  typeLine?: string;
  manaCost?: string;
  colorIdentity?: string[];
  category?: CardCategory;
}

export interface DeckSummary {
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
  [key: string]: number;
}

export interface DeckDetail {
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
  cards: CardEntry[];
  reducedCards?: CardEntry[];
  pedagogical?: boolean;
  teaches?: string[];
  manaCurve: ManaCurve;
  avgCmc: number;
  reducedManaCurve?: ManaCurve;
  reducedAvgCmc?: number;
  colors?: string[];
}

export interface FormatStatus {
  standard: boolean;
  modern: boolean;
  pauper: boolean;
  legacy: boolean;
}

export interface ScrapeJob {
  jobId: string;
}

export interface ScrapeStatus {
  status: 'running' | 'complete' | 'failed';
  result?: {
    format: string;
    archetypesFound: number;
    decksSaved: number;
    errors: string[];
  };
  error?: string;
}

export interface GenerateResult {
  deckIds: string[];
}

export interface DeckFilters {
  format?: string;
  category?: string;
  tier?: number;
  pedagogical?: boolean;
}
