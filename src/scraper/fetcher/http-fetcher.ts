import axios from 'axios';
import iconv from 'iconv-lite';
import type { Fetcher, FetchOptions, FetchResult } from './fetcher.interface.js';

const USER_AGENT = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36';
const DEFAULT_DELAY = 1500;

export class HttpFetcher implements Fetcher {
  async fetch(url: string, options: FetchOptions = {}): Promise<FetchResult> {
    const delay = options.delay ?? DEFAULT_DELAY;
    const encoding = options.encoding ?? 'utf-8';
    
    if (delay > 0) {
      await new Promise(resolve => setTimeout(resolve, delay));
    }
    
    const response = await axios.get(url, {
      responseType: 'arraybuffer',
      headers: {
        'User-Agent': USER_AGENT,
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
      },
    });
    
    const html = iconv.decode(Buffer.from(response.data), encoding);
    
    return {
      html,
      statusCode: response.status,
      url,
    };
  }
}
