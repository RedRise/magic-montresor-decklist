import axios from 'axios';
import { consola } from 'consola';
import iconv from 'iconv-lite';
import type { Fetcher, FetchOptions, FetchResult } from './fetcher.interface.js';
import { NetworkError } from '../../utils/errors.js';

const USER_AGENT = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36';
const DEFAULT_DELAY = 1500;
const RETRYABLE_STATUS_CODES = new Set([429, 503]);
const RETRYABLE_NETWORK_CODES = new Set(['ECONNRESET', 'ETIMEDOUT', 'ENOTFOUND']);

export interface RetryOptions {
  maxRetries: number;
  baseDelay: number;
  maxDelay: number;
}

const DEFAULT_RETRY_OPTIONS: RetryOptions = {
  maxRetries: 3,
  baseDelay: 2000,
  maxDelay: 30000,
};

interface FetchError extends Error {
  response?: {
    status?: number;
  };
  code?: string;
}

function wait(delay: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, delay));
}

export class HttpFetcher implements Fetcher {
  async fetch(url: string, options: FetchOptions = {}): Promise<FetchResult> {
    const delay = options.delay ?? DEFAULT_DELAY;
    
    if (delay > 0) {
      await wait(delay);
    }

    return this.fetchWithRetry(url, options);
  }

  private async fetchWithRetry(url: string, options: FetchOptions = {}, attempt = 0): Promise<FetchResult> {
    const encoding = options.encoding ?? 'utf-8';
    
    try {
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
    } catch (error) {
      const fetchError = error as FetchError;
      const status = fetchError.response?.status;

      if (status === 403) {
        consola.warn('Possible Cloudflare block');
      }

      if (this.shouldRetry(fetchError, attempt)) {
        const retryAttempt = attempt + 1;
        const delay = this.getRetryDelay(attempt);
        const errorLabel = status ?? fetchError.code ?? 'network';

        consola.warn(`Retry ${retryAttempt}/${DEFAULT_RETRY_OPTIONS.maxRetries} after ${delay}ms (HTTP ${errorLabel})...`);

        await wait(delay);
        return this.fetchWithRetry(url, options, retryAttempt);
      }

      throw this.toNetworkError(fetchError, attempt);
    }
  }

  private shouldRetry(error: FetchError, attempt: number): boolean {
    if (attempt >= DEFAULT_RETRY_OPTIONS.maxRetries) {
      return false;
    }

    const status = error.response?.status;

    if (status === 403 || status === 404) {
      return false;
    }

    if (status !== undefined) {
      return RETRYABLE_STATUS_CODES.has(status);
    }

    return error.code !== undefined && RETRYABLE_NETWORK_CODES.has(error.code);
  }

  private getRetryDelay(attempt: number): number {
    const { baseDelay, maxDelay } = DEFAULT_RETRY_OPTIONS;
    return Math.min(baseDelay * Math.pow(2, attempt) + Math.random() * 1000, maxDelay);
  }

  private toNetworkError(error: FetchError, attempt: number): NetworkError {
    const status = error.response?.status;

    if (status !== undefined) {
      if (RETRYABLE_STATUS_CODES.has(status) && attempt >= DEFAULT_RETRY_OPTIONS.maxRetries) {
        return new NetworkError(`Request failed after ${DEFAULT_RETRY_OPTIONS.maxRetries} retries (HTTP ${status})`, status);
      }

      return new NetworkError(`Request failed with HTTP ${status}`, status);
    }

    if (error.code !== undefined) {
      if (RETRYABLE_NETWORK_CODES.has(error.code) && attempt >= DEFAULT_RETRY_OPTIONS.maxRetries) {
        return new NetworkError(`Request failed after ${DEFAULT_RETRY_OPTIONS.maxRetries} retries (${error.code})`);
      }

      return new NetworkError(`Request failed with network error ${error.code}`);
    }

    return new NetworkError(error.message || 'Request failed');
  }
}
