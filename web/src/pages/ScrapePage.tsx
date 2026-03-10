import { useEffect, useState, useRef, useCallback } from 'react';
import { fetchFormatsStatus, startScrape, getScrapeStatus, ApiError } from '../api/client';
import type { FormatStatus, ScrapeStatus } from '../api/types';

const FORMATS = ['standard', 'modern', 'pauper', 'legacy'] as const;

interface JobState {
  jobId: string;
  format: string;
  status: ScrapeStatus['status'];
  result?: ScrapeStatus['result'];
  error?: string;
}

export function ScrapePage() {
  const [formatStatus, setFormatStatus] = useState<FormatStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [jobs, setJobs] = useState<Map<string, JobState>>(new Map());
  const [confirming, setConfirming] = useState<string | null>(null);
  const intervals = useRef<Map<string, ReturnType<typeof setInterval>>>(new Map());

  const loadStatus = useCallback(async () => {
    try {
      setLoading(true);
      const status = await fetchFormatsStatus();
      setFormatStatus(status);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load format status');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStatus();
    return () => {
      for (const id of intervals.current.values()) clearInterval(id);
    };
  }, [loadStatus]);

  function pollJob(jobId: string, format: string) {
    const id = setInterval(async () => {
      try {
        const status = await getScrapeStatus(jobId);
        setJobs((prev) => {
          const next = new Map(prev);
          next.set(format, { jobId, format, ...status });
          return next;
        });
        if (status.status === 'complete' || status.status === 'failed') {
          clearInterval(id);
          intervals.current.delete(format);
          if (status.status === 'complete') loadStatus();
        }
      } catch {
        clearInterval(id);
        intervals.current.delete(format);
      }
    }, 2000);
    intervals.current.set(format, id);
  }

  async function handleScrape(format: string) {
    setConfirming(null);
    try {
      const { jobId } = await startScrape(format);
      setJobs((prev) => {
        const next = new Map(prev);
        next.set(format, { jobId, format, status: 'running' });
        return next;
      });
      pollJob(jobId, format);
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) {
        setJobs((prev) => {
          const next = new Map(prev);
          next.set(format, { jobId: '', format, status: 'failed', error: 'Already scraping this format' });
          return next;
        });
      } else {
        setError(e instanceof Error ? e.message : 'Scrape failed');
      }
    }
  }

  function handleClick(format: string) {
    const isScraped = formatStatus?.[format as keyof FormatStatus];
    if (isScraped) {
      setConfirming(format);
    } else {
      handleScrape(format);
    }
  }

  if (loading && !formatStatus) {
    return <p className="py-12 text-center text-gray-500 dark:text-gray-400">Loading formats...</p>;
  }

  return (
    <div>
      <h1 className="mb-2 text-2xl font-bold text-gray-900 dark:text-gray-100">Scrape Formats</h1>
      <p className="mb-6 text-sm text-gray-500 dark:text-gray-400">
        Scrape MTG metagame data from external sources. Greyed formats already have decks.
      </p>

      {error && (
        <p className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700 dark:bg-red-900/20 dark:text-red-300">
          {error}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {FORMATS.map((format) => {
          const isScraped = formatStatus?.[format] ?? false;
          const job = jobs.get(format);
          const isRunning = job?.status === 'running';

          return (
            <div
              key={format}
              className={`rounded-lg border p-4 ${
                isScraped
                  ? 'border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800/50'
                  : 'border-indigo-200 bg-indigo-50 dark:border-indigo-800 dark:bg-indigo-900/20'
              }`}
            >
              <h3 className={`text-lg font-semibold capitalize ${
                isScraped ? 'text-gray-500 dark:text-gray-400' : 'text-indigo-700 dark:text-indigo-300'
              }`}>
                {format}
              </h3>
              <p className={`mt-1 text-xs ${isScraped ? 'text-gray-400 dark:text-gray-500' : 'text-indigo-500 dark:text-indigo-400'}`}>
                {isScraped ? 'Already scraped' : 'Not scraped'}
              </p>

              {confirming === format ? (
                <div className="mt-3 space-y-2">
                  <p className="text-xs text-gray-600 dark:text-gray-400">
                    Re-scraping will update existing decks and add new ones.
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleScrape(format)}
                      className="rounded bg-indigo-600 px-2 py-1 text-xs font-medium text-white hover:bg-indigo-700"
                    >
                      Confirm
                    </button>
                    <button
                      onClick={() => setConfirming(null)}
                      className="rounded px-2 py-1 text-xs font-medium text-gray-600 hover:bg-gray-200 dark:text-gray-400 dark:hover:bg-gray-700"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : job?.status === 'running' ? (
                <div className="mt-3">
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 animate-pulse rounded-full bg-indigo-500" />
                    <span className="text-xs text-gray-600 dark:text-gray-400">Scraping...</span>
                  </div>
                </div>
              ) : job?.status === 'complete' && job.result ? (
                <div className="mt-3 rounded bg-green-50 p-2 text-xs text-green-700 dark:bg-green-900/20 dark:text-green-300">
                  Done! {job.result.archetypesFound} archetypes, {job.result.decksSaved} decks saved
                </div>
              ) : job?.status === 'failed' ? (
                <div className="mt-3 rounded bg-red-50 p-2 text-xs text-red-700 dark:bg-red-900/20 dark:text-red-300">
                  {job.error ?? 'Scrape failed'}
                </div>
              ) : (
                <button
                  onClick={() => handleClick(format)}
                  disabled={isRunning}
                  className={`mt-3 rounded px-3 py-1.5 text-xs font-medium ${
                    isScraped
                      ? 'text-gray-500 hover:bg-gray-200 dark:text-gray-400 dark:hover:bg-gray-700'
                      : 'bg-indigo-600 text-white hover:bg-indigo-700'
                  }`}
                >
                  {isScraped ? 'Re-scrape' : 'Scrape'}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
