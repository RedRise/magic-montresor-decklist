export interface FetchOptions {
  encoding?: string;   // default 'utf-8', use 'latin1' for MTGTop8
  delay?: number;      // ms to wait before making request
}

export interface FetchResult {
  html: string;
  statusCode: number;
  url: string;
}

export interface Fetcher {
  fetch(url: string, options?: FetchOptions): Promise<FetchResult>;
}
