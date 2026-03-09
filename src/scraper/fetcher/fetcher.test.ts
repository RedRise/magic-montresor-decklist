import { describe, it, expect, vi } from 'vitest';
import { MockFetcher } from './mock-fetcher.js';
import { HttpFetcher } from './http-fetcher.js';

describe('MockFetcher', () => {
  it('returns fixture for registered URL', async () => {
    const fetcher = new MockFetcher();
    fetcher.register('mtggoldfish.com/metagame', '<html>fixture</html>');
    
    const result = await fetcher.fetch('https://www.mtggoldfish.com/metagame/standard');
    expect(result.html).toBe('<html>fixture</html>');
    expect(result.statusCode).toBe(200);
  });
  
  it('throws for unregistered URL', async () => {
    const fetcher = new MockFetcher();
    await expect(fetcher.fetch('https://unknown.com')).rejects.toThrow('No fixture registered');
  });
  
  it('matches by URL substring', async () => {
    const fetcher = new MockFetcher();
    fetcher.register('metagame/standard', '<html>standard</html>');
    
    const result = await fetcher.fetch('https://www.mtggoldfish.com/metagame/standard/full#paper');
    expect(result.html).toBe('<html>standard</html>');
  });

  it('supports method chaining for register', async () => {
    const fetcher = new MockFetcher();
    fetcher
      .register('url1', '<html>1</html>')
      .register('url2', '<html>2</html>');
    
    const result1 = await fetcher.fetch('https://example.com/url1');
    const result2 = await fetcher.fetch('https://example.com/url2');
    
    expect(result1.html).toBe('<html>1</html>');
    expect(result2.html).toBe('<html>2</html>');
  });
});

describe('HttpFetcher', () => {
  it('instantiates successfully', () => {
    const fetcher = new HttpFetcher();
    expect(fetcher).toBeDefined();
  });

  it('has fetch method', () => {
    const fetcher = new HttpFetcher();
    expect(typeof fetcher.fetch).toBe('function');
  });
});
