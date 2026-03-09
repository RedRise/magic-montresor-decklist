import type { Fetcher, FetchOptions, FetchResult } from './fetcher.interface.js';

type FixtureMap = Map<string, string>;

export class MockFetcher implements Fetcher {
  private fixtures: FixtureMap = new Map();
  
  register(urlPattern: string, html: string): this {
    this.fixtures.set(urlPattern, html);
    return this;
  }
  
  async fetch(url: string, _options?: FetchOptions): Promise<FetchResult> {
    for (const [pattern, html] of this.fixtures) {
      if (url.includes(pattern)) {
        return { html, statusCode: 200, url };
      }
    }
    throw new Error(`MockFetcher: No fixture registered for URL: ${url}`);
  }
}
