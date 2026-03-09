import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import axios from 'axios';
import { consola } from 'consola';
import { HttpFetcher } from './http-fetcher.js';
import { NetworkError } from '../../utils/errors.js';

vi.mock('axios', () => ({
  default: {
    get: vi.fn(),
  },
}));

function createAxiosError(message: string, options: { status?: number; code?: string } = {}): Error {
  return Object.assign(new Error(message), {
    response: options.status === undefined ? undefined : { status: options.status },
    code: options.code,
  });
}

describe('HttpFetcher retry logic', () => {
  const mockedAxiosGet = vi.mocked(axios.get);

  beforeEach(() => {
    mockedAxiosGet.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('retries twice on HTTP 429 before succeeding', async () => {
    vi.useFakeTimers();
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const setTimeoutSpy = vi.spyOn(globalThis, 'setTimeout');
    const warnSpy = vi.spyOn(consola, 'warn').mockImplementation(() => undefined);

    mockedAxiosGet
      .mockRejectedValueOnce(createAxiosError('Too Many Requests', { status: 429 }))
      .mockRejectedValueOnce(createAxiosError('Too Many Requests', { status: 429 }))
      .mockResolvedValueOnce({
        data: Buffer.from('<html>ok</html>'),
        status: 200,
      });

    const fetchPromise = new HttpFetcher().fetch('https://example.com', { delay: 0 });

    await vi.runAllTimersAsync();

    const result = await fetchPromise;

    expect(result.html).toBe('<html>ok</html>');
    expect(result.statusCode).toBe(200);
    expect(mockedAxiosGet).toHaveBeenCalledTimes(3);
    expect(warnSpy).toHaveBeenCalledTimes(2);
    expect(setTimeoutSpy.mock.calls.map(([, delay]) => delay)).toEqual([2000, 4000]);
  });

  it('does not retry on HTTP 403 and logs a warning', async () => {
    const warnSpy = vi.spyOn(consola, 'warn').mockImplementation(() => undefined);

    mockedAxiosGet.mockRejectedValueOnce(createAxiosError('Forbidden', { status: 403 }));

    await expect(new HttpFetcher().fetch('https://example.com', { delay: 0 })).rejects.toMatchObject({
      name: 'NetworkError',
      statusCode: 403,
      message: 'Request failed with HTTP 403',
    });

    expect(mockedAxiosGet).toHaveBeenCalledTimes(1);
    expect(warnSpy).toHaveBeenCalledWith('Possible Cloudflare block');
  });

  it('throws NetworkError after exhausting retries on HTTP 503', async () => {
    vi.useFakeTimers();
    vi.spyOn(Math, 'random').mockReturnValue(0);
    vi.spyOn(consola, 'warn').mockImplementation(() => undefined);

    mockedAxiosGet.mockRejectedValue(createAxiosError('Service Unavailable', { status: 503 }));

    const fetchPromise = new HttpFetcher().fetch('https://example.com', { delay: 0 });
    const errorPromise = fetchPromise.catch((error: unknown) => error);

    await vi.runAllTimersAsync();

    const error = await errorPromise;

    expect(error).toBeInstanceOf(NetworkError);
    expect(error).toMatchObject({
      statusCode: 503,
      message: 'Request failed after 3 retries (HTTP 503)',
    });
    expect(mockedAxiosGet).toHaveBeenCalledTimes(4);
  });
});
