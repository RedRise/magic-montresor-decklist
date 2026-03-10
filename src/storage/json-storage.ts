import { promises as fs } from 'fs';
import path from 'path';
import { DeckFileSchema } from '../types/index.js';
import type { DeckFile } from '../types/index.js';
import type { DeckStorage, StorageFilters } from './storage.interface.js';

export class JsonStorage implements DeckStorage {
  private decksDir: string;

  constructor(decksDir: string) {
    this.decksDir = decksDir;
  }

  private deckPath(id: string): string {
    return path.join(this.decksDir, `${id}.json`);
  }

  async save(deck: DeckFile): Promise<void> {
    // Validate with Zod before saving — throws ZodError on invalid data
    DeckFileSchema.parse(deck);
    await fs.mkdir(this.decksDir, { recursive: true });
    await fs.writeFile(this.deckPath(deck.id), JSON.stringify(deck, null, 2), 'utf-8');
  }

  async load(id: string): Promise<DeckFile> {
    const filePath = this.deckPath(id);
    const content = await fs.readFile(filePath, 'utf-8');
    const data = JSON.parse(content);
    return DeckFileSchema.parse(data);
  }

  async list(filters?: StorageFilters): Promise<DeckFile[]> {
    await fs.mkdir(this.decksDir, { recursive: true });
    const files = await fs.readdir(this.decksDir);
    const jsonFiles = files.filter(f => f.endsWith('.json'));

    const decks: DeckFile[] = [];
    for (const file of jsonFiles) {
      const filePath = path.join(this.decksDir, file);
      try {
        const content = await fs.readFile(filePath, 'utf-8');
        const data = JSON.parse(content);
        const deck = DeckFileSchema.parse(data);
        decks.push(deck);
      } catch (error) {
        const message = error instanceof Error ? error.message : 'unknown error';
        console.warn(`Skipping invalid deck file ${filePath}: ${message}`);
      }
    }

    if (!filters) return decks;

    return decks.filter(deck => {
      if (filters.format !== undefined && deck.format !== filters.format) return false;
      if (filters.tier !== undefined && deck.tier !== filters.tier) return false;
      if (filters.category !== undefined && deck.category !== filters.category) return false;
      if (filters.pedagogical !== undefined && deck.pedagogical !== filters.pedagogical) return false;
      return true;
    });
  }

  async exists(id: string): Promise<boolean> {
    try {
      await fs.access(this.deckPath(id));
      return true;
    } catch {
      return false;
    }
  }

  async delete(id: string): Promise<void> {
    await fs.unlink(this.deckPath(id));
  }
}
