import type {
  DeckSummary,
  DeckDetail,
  DeckFilters,
  FormatStatus,
  ScrapeJob,
  ScrapeStatus,
  GenerateResult,
  CardEntry,
} from './types';

const BASE = '/api';

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, init);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError(
      body.error ?? `Request failed: ${res.status}`,
      res.status,
      body.details,
    );
  }
  return res.json() as Promise<T>;
}

// --- Decks ---

export async function fetchDecks(filters?: DeckFilters): Promise<DeckSummary[]> {
  const params = new URLSearchParams();
  if (filters?.format) params.set('format', filters.format);
  if (filters?.category) params.set('category', filters.category);
  if (filters?.tier != null) params.set('tier', String(filters.tier));
  if (filters?.pedagogical != null) params.set('pedagogical', String(filters.pedagogical));
  const qs = params.toString();
  return request<DeckSummary[]>(`/decks${qs ? `?${qs}` : ''}`);
}

export async function fetchDeck(id: string): Promise<DeckDetail> {
  return request<DeckDetail>(`/decks/${encodeURIComponent(id)}`);
}

export async function deleteDeck(id: string): Promise<void> {
  const res = await fetch(`${BASE}/decks/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError(body.error ?? 'Delete failed', res.status, body.details);
  }
}

export async function saveReducedCards(
  id: string,
  reducedCards: CardEntry[],
): Promise<DeckDetail> {
  return request<DeckDetail>(`/decks/${encodeURIComponent(id)}/reduced-cards`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reducedCards }),
  });
}

export async function reduceDeck(
  id: string,
  overwrite = false,
): Promise<DeckDetail> {
  const qs = overwrite ? '?overwrite=true' : '';
  return request<DeckDetail>(`/decks/${encodeURIComponent(id)}/reduce${qs}`, {
    method: 'POST',
  });
}

// --- Formats ---

export async function fetchFormatsStatus(): Promise<FormatStatus> {
  return request<FormatStatus>('/formats/status');
}

// --- Generate ---

export async function generateDecks(
  format: string,
  tier: 1 | 2 | 3,
  count: number,
): Promise<GenerateResult> {
  return request<GenerateResult>('/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ format, tier, count }),
  });
}

// --- Scrape ---

export async function startScrape(format: string): Promise<ScrapeJob> {
  return request<ScrapeJob>(`/scrape/${encodeURIComponent(format)}`, {
    method: 'POST',
  });
}

export async function getScrapeStatus(jobId: string): Promise<ScrapeStatus> {
  return request<ScrapeStatus>(`/scrape/status/${encodeURIComponent(jobId)}`);
}

// --- PDF ---

export async function downloadPdf(
  deckIds: string[],
  version: '40' | '60',
): Promise<void> {
  const res = await fetch(`${BASE}/pdf`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ deckIds, version }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError(body.error ?? 'PDF generation failed', res.status, body.details);
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'decks-report.pdf';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
