import type { DeckFile } from '../types/index.js';

export interface StorageFilters {
  format?: string;
  tier?: number;
  category?: string;
  pedagogical?: boolean;
}

export interface DeckStorage {
  save(deck: DeckFile): Promise<void>;
  load(id: string): Promise<DeckFile>;
  list(filters?: StorageFilters): Promise<DeckFile[]>;
  exists(id: string): Promise<boolean>;
  delete(id: string): Promise<void>;
}
