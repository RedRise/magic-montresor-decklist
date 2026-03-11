import { useEffect, useState, useMemo, useRef, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { fetchDecks, deleteDeck, reduceDeck, generateDecks, downloadPdf } from '../api/client';
import type { DeckSummary } from '../api/types';
import { CategoryBadge } from '../components/CategoryBadge';
import { ManaColorPips } from '../components/ManaSymbols';
import { ConfirmDialog } from '../components/ConfirmDialog';

type SortKey = 'name' | 'format' | 'metaShare';
type SortDir = 'asc' | 'desc';
type Tier = 1 | 2 | 3;

function useDebounce(value: string, ms: number) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return debounced;
}

export function DeckListPage() {
  const navigate = useNavigate();
  const [decks, setDecks] = useState<DeckSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('q') ?? '');

  const rawSort = searchParams.get('sort');
  const sortKey: SortKey = rawSort === 'format' || rawSort === 'metaShare' ? rawSort : 'name';
  const rawDir = searchParams.get('dir');
  const sortDir: SortDir = rawDir === 'desc' ? 'desc' : 'asc';
  const [dialog, setDialog] = useState<{
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);
  const loadingAction = useRef<string | null>(null);

  const [genFormat, setGenFormat] = useState('modern');
  const [genTier, setGenTier] = useState<Tier>(1);
  const [genCount, setGenCount] = useState(5);
  const [highlightedIds, setHighlightedIds] = useState<Set<string>>(new Set());
  const [generating, setGenerating] = useState(false);

  const formatFilter = searchParams.get('format') ?? '';
  const setFormatFilter = useCallback((v: string) => {
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      if (v) next.set('format', v); else next.delete('format');
      return next;
    }, { replace: true });
  }, [setSearchParams]);

  const [allFormats, setAllFormats] = useState<string[]>([]);

  const colorFilter = useMemo(() => {
    const raw = searchParams.get('colors');
    return raw ? new Set(raw.split(',')) : new Set<string>();
  }, [searchParams]);
  const setColorFilter = useCallback((v: Set<string> | ((prev: Set<string>) => Set<string>)) => {
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      const resolved = typeof v === 'function'
        ? v(prev.get('colors') ? new Set(prev.get('colors')!.split(',')) : new Set<string>())
        : v;
      if (resolved.size > 0) next.set('colors', [...resolved].join(','));
      else next.delete('colors');
      return next;
    }, { replace: true });
  }, [setSearchParams]);

  const [pdfMode, setPdfMode] = useState(false);
  const [pdfSelected, setPdfSelected] = useState<Set<string>>(new Set());
  const [pdfVersion, setPdfVersion] = useState<'40' | '60'>('60');
  const [exporting, setExporting] = useState(false);
  const [reducingAll, setReducingAll] = useState(false);
  const [reduceProgress, setReduceProgress] = useState<{ current: number; total: number } | null>(null);
  const reduceAllCancelled: React.MutableRefObject<boolean> = useRef(false);
  const [reduceAllError, setReduceAllError] = useState<string | null>(null);

  const debouncedSearch = useDebounce(search, 300);

  useEffect(() => {
    const current = searchParams.get('q') ?? '';
    if (current === debouncedSearch) return;
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      if (debouncedSearch) next.set('q', debouncedSearch); else next.delete('q');
      return next;
    }, { replace: true });
  }, [debouncedSearch, searchParams, setSearchParams]);

  useEffect(() => {
    const urlQ = searchParams.get('q') ?? '';
    if (urlQ !== search) setSearch(urlQ);
  }, [searchParams]); // eslint-disable-line react-hooks/exhaustive-deps

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const filters = formatFilter ? { format: formatFilter } : undefined;
      const data = await fetchDecks(filters);
      setDecks(data);
      if (!formatFilter) {
        setAllFormats([...new Set(data.map((d) => d.format))].sort());
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load decks');
    } finally {
      setLoading(false);
    }
  }, [formatFilter]);

  useEffect(() => { load(); }, [load]);

  // Populate format dropdown on remount with active filter (load() skips allFormats when filtered)
  useEffect(() => {
    if (formatFilter) {
      fetchDecks().then(data => {
        setAllFormats([...new Set(data.map(d => d.format))].sort());
      }).catch(() => {});
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const availableFormats = allFormats;

  function toggleColor(color: string) {
    setColorFilter((prev) => {
      const next = new Set(prev);
      if (next.has(color)) next.delete(color);
      else next.add(color);
      return next;
    });
  }

  const filtered = useMemo(() => {
    let list = decks;
    if (debouncedSearch) {
      const q = debouncedSearch.toLowerCase();
      list = list.filter((d) => d.name.toLowerCase().includes(q));
    }
    if (colorFilter.size > 0) {
      list = list.filter((d) =>
        d.colors.some((c) => colorFilter.has(c))
      );
    }
    list = [...list].sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'name') cmp = a.name.localeCompare(b.name);
      else if (sortKey === 'format') cmp = a.format.localeCompare(b.format);
      else cmp = (a.metaShare ?? 0) - (b.metaShare ?? 0);
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return list;
  }, [decks, debouncedSearch, colorFilter, sortKey, sortDir]);

  function toggleSort(key: SortKey) {
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      if (sortKey === key) {
        const newDir = sortDir === 'asc' ? 'desc' : 'asc';
        if (newDir !== 'asc') next.set('dir', newDir); else next.delete('dir');
      } else {
        if (key !== 'name') next.set('sort', key); else next.delete('sort');
        next.delete('dir');
      }
      return next;
    }, { replace: true });
  }

  function sortArrow(key: SortKey) {
    if (sortKey !== key) return '';
    return sortDir === 'asc' ? ' \u25B2' : ' \u25BC';
  }

  async function handleDelete(deck: DeckSummary) {
    setDialog({
      title: `Delete ${deck.name}?`,
      message: 'This action cannot be undone.',
      onConfirm: async () => {
        setDialog(null);
        loadingAction.current = deck.id;
        try {
          await deleteDeck(deck.id);
          setDecks((prev) => prev.filter((d) => d.id !== deck.id));
        } catch (e) {
          setError(e instanceof Error ? e.message : 'Delete failed');
        } finally {
          loadingAction.current = null;
        }
      },
    });
  }

  async function handleReduce(deck: DeckSummary) {
    const doReduce = async () => {
      setDialog(null);
      loadingAction.current = deck.id;
      try {
        await reduceDeck(deck.id, deck.hasReduced);
        setDecks((prev) =>
          prev.map((d) => (d.id === deck.id ? { ...d, hasReduced: true } : d))
        );
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Reduce failed');
      } finally {
        loadingAction.current = null;
      }
    };

    if (deck.hasReduced) {
      setDialog({
        title: `Re-reduce ${deck.name}?`,
        message: 'This will overwrite the existing 40-card version.',
        onConfirm: doReduce,
      });
    } else {
      await doReduce();
    }
  }

  async function handleReduceAll() {
    setReduceAllError(null);

    try {
      const allDecks = await fetchDecks();
      const unreducedDecks = allDecks.filter((deck) => !deck.hasReduced);

      setDialog({
        title: `Reduce ${unreducedDecks.length} unreduced deck${unreducedDecks.length !== 1 ? 's' : ''}?`,
        message: `Reduce ${unreducedDecks.length} unreduced deck${unreducedDecks.length !== 1 ? 's' : ''}? This may take a moment.`,
        onConfirm: async () => {
          setDialog(null);
          setReducingAll(true);
          setReduceProgress({ current: 0, total: unreducedDecks.length });
          reduceAllCancelled.current = false;

          let errors = 0;

          try {
            for (let i = 0; i < unreducedDecks.length; i += 1) {
              if (reduceAllCancelled.current) break;

              const deck = unreducedDecks[i];

              try {
                await reduceDeck(deck.id, false);
                setDecks((prev) =>
                  prev.map((item) => (item.id === deck.id ? { ...item, hasReduced: true } : item))
                );
              } catch (e) {
                errors += 1;
                console.error(`Failed to reduce deck ${deck.id}`, e);
              } finally {
                setReduceProgress({ current: i + 1, total: unreducedDecks.length });
              }
            }
          } finally {
            setReducingAll(false);
            setReduceProgress(null);
            reduceAllCancelled.current = false;
            await load();
          }

          if (errors > 0) {
            setReduceAllError(`Reduce All completed with ${errors} error${errors !== 1 ? 's' : ''}. Check the console for details.`);
          }
        },
      });
    } catch (e) {
      setReduceAllError(e instanceof Error ? e.message : 'Failed to prepare Reduce All');
    }
  }

  async function handleGenerate() {
    setGenerating(true);
    try {
      const result = await generateDecks(genFormat, genTier, genCount);
      setHighlightedIds(new Set(result.deckIds));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Generate failed');
    } finally {
      setGenerating(false);
    }
  }

  function togglePdfSelect(id: string) {
    setPdfSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function selectHighlighted() {
    setPdfSelected(new Set(highlightedIds));
    setPdfMode(true);
  }

  async function handleExportPdf() {
    if (pdfSelected.size === 0) return;
    setExporting(true);
    try {
      await downloadPdf([...pdfSelected], pdfVersion);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'PDF export failed');
    } finally {
      setExporting(false);
    }
  }

  if (loading) {
    return <p className="py-12 text-center text-gray-500 dark:text-gray-400">Loading decks...</p>;
  }

  if (error) {
    return (
      <div className="py-12 text-center">
        <p className="text-red-600 dark:text-red-400">{error}</p>
        <button onClick={load} className="mt-2 text-sm text-indigo-600 hover:underline dark:text-indigo-400">
          Retry
        </button>
      </div>
    );
  }

  if (decks.length === 0) {
    return (
      <div className="py-12 text-center">
        <p className="text-gray-500 dark:text-gray-400">No decks found. Scrape a format to get started.</p>
        <button onClick={() => navigate('/scrape')} className="mt-2 text-sm text-indigo-600 hover:underline dark:text-indigo-400">
          Go to Scrape
        </button>
      </div>
    );
  }

  const hasWarning40 = pdfVersion === '40' && [...pdfSelected].some((id) => {
    const d = decks.find((dk) => dk.id === id);
    return d && !d.hasReduced;
  });

  return (
    <div className={pdfSelected.size > 0 ? 'pb-20' : ''}>
      <div className="mb-4 flex flex-wrap items-center gap-3 rounded-lg border border-gray-200 bg-gray-50 p-3 dark:border-gray-700 dark:bg-gray-800/50">
        <span className="text-xs font-semibold uppercase text-gray-500 dark:text-gray-400">Generate</span>
        <select
          value={genFormat}
          onChange={(e) => setGenFormat(e.target.value)}
          className="rounded border border-gray-300 bg-white px-2 py-1 text-sm dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
        >
          {['standard', 'modern', 'pauper', 'legacy'].map((f) => (
            <option key={f} value={f}>{f.charAt(0).toUpperCase() + f.slice(1)}</option>
          ))}
        </select>
        <select
          value={genTier}
          onChange={(e) => setGenTier(Number(e.target.value) as Tier)}
          className="rounded border border-gray-300 bg-white px-2 py-1 text-sm dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
        >
          <option value={1}>Tier 1</option>
          <option value={2}>Tier 2</option>
          <option value={3}>Tier 3</option>
        </select>
        <input
          type="number"
          min={1}
          max={20}
          value={genCount}
          onChange={(e) => setGenCount(Math.max(1, Math.min(20, Number(e.target.value))))}
          className="w-16 rounded border border-gray-300 bg-white px-2 py-1 text-sm dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
        />
        <button
          onClick={handleGenerate}
          disabled={generating}
          className="rounded bg-indigo-600 px-3 py-1 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {generating ? 'Generating...' : 'Generate'}
        </button>
        {highlightedIds.size > 0 && (
          <>
            <span className="text-xs text-indigo-600 dark:text-indigo-400">
              {highlightedIds.size} selected from {genFormat} Tier {genTier}
            </span>
            <button
              onClick={selectHighlighted}
              className="rounded border border-indigo-300 px-2 py-0.5 text-xs text-indigo-600 hover:bg-indigo-50 dark:border-indigo-700 dark:text-indigo-400 dark:hover:bg-indigo-900/20"
            >
              Select for PDF
            </button>
            <button
              onClick={() => setHighlightedIds(new Set())}
              className="text-xs text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            >
              Clear
            </button>
          </>
        )}
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <input
          type="text"
          placeholder="Search decks..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-64 rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
        />
        <select
          value={formatFilter}
          onChange={(e) => setFormatFilter(e.target.value)}
          className="rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
        >
          <option value="">All Formats</option>
          {availableFormats.map((f) => (
            <option key={f} value={f}>{f.charAt(0).toUpperCase() + f.slice(1)}</option>
          ))}
        </select>
        <div className="flex items-center gap-1">
          {['W', 'U', 'B', 'R', 'G'].map((color) => (
            <button
              key={color}
              onClick={() => toggleColor(color)}
              className={`flex h-7 w-7 items-center justify-center rounded-full transition-all ${
                colorFilter.has(color)
                  ? 'ring-2 ring-indigo-500 ring-offset-1 dark:ring-offset-gray-900'
                  : 'opacity-50 hover:opacity-80'
              }`}
              title={color}
            >
              <i className={`ms ms-${color.toLowerCase()} ms-cost`} />
            </button>
          ))}
        </div>
        <span className="text-sm text-gray-500 dark:text-gray-400">
          Showing {filtered.length} of {decks.length} deck{decks.length !== 1 ? 's' : ''}
        </span>
        <button
          onClick={handleReduceAll}
          disabled={reducingAll}
          className={`rounded border px-3 py-1 text-xs font-medium ${
            reducingAll
              ? 'border-amber-300 text-amber-600'
              : 'border-gray-300 text-gray-600 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-400 dark:hover:bg-gray-700'
          } disabled:cursor-not-allowed disabled:opacity-70`}
        >
          Reduce All
        </button>
        {reducingAll && reduceProgress && (
          <>
            <span className="text-sm text-amber-600 dark:text-amber-400">
              Reducing... {reduceProgress.current}/{reduceProgress.total}
            </span>
            <button
              onClick={() => {
                reduceAllCancelled.current = true;
              }}
              className="rounded border border-gray-300 px-2 py-0.5 text-xs font-medium text-gray-600 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-400 dark:hover:bg-gray-700"
            >
              Cancel
            </button>
          </>
        )}
        <button
          onClick={() => { setPdfMode((p) => !p); if (pdfMode) { setPdfSelected(new Set()); } }}
          className={`ml-auto rounded px-3 py-1 text-xs font-medium ${
            pdfMode
              ? 'bg-indigo-600 text-white'
              : 'border border-gray-300 text-gray-600 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-400 dark:hover:bg-gray-700'
          }`}
        >
          {pdfMode ? 'Cancel PDF' : 'Select for PDF'}
        </button>
      </div>

      {reduceAllError && (
        <p className="mb-4 text-sm text-red-600 dark:text-red-400">{reduceAllError}</p>
      )}

      <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-700">
        <table className="w-full text-left text-sm">
          <thead className="sticky top-0 z-10 bg-gray-50 text-xs uppercase text-gray-500 dark:bg-gray-800 dark:text-gray-400">
            <tr>
              {pdfMode && <th className="w-8 px-2 py-2" />}
              <Th onClick={() => toggleSort('name')}>Name{sortArrow('name')}</Th>
              <Th onClick={() => toggleSort('format')}>Format{sortArrow('format')}</Th>
              <Th onClick={() => toggleSort('metaShare')}>Meta Share{sortArrow('metaShare')}</Th>
              <th className="px-4 py-2">Category</th>
              <th className="px-4 py-2">Colors</th>
              <th className="px-4 py-2 text-center" title="Has 40-card reduced version">40</th>
              <th className="px-4 py-2 text-center" title="Pedagogical/teaching deck">Ped.</th>
              <th className="px-4 py-2">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
            {filtered.map((deck) => {
              const isHighlighted = highlightedIds.has(deck.id);
              return (
                <tr
                  key={deck.id}
                  onClick={() => navigate(`/deck/${deck.id}`, { state: { from: `/${window.location.search}` } })}
                  className={`cursor-pointer ${
                    isHighlighted
                      ? 'border-l-4 border-blue-500 bg-blue-50 hover:bg-blue-100 dark:bg-blue-900/20 dark:hover:bg-blue-900/30'
                      : 'bg-white hover:bg-gray-50 dark:bg-gray-900 dark:hover:bg-gray-800/60'
                  }`}
                >
                  {pdfMode && (
                    <td className="px-2 py-2" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={pdfSelected.has(deck.id)}
                        onChange={() => togglePdfSelect(deck.id)}
                        className="rounded"
                      />
                    </td>
                  )}
                  <td className="px-4 py-2 font-medium text-gray-900 dark:text-gray-100">{deck.name}</td>
                  <td className="px-4 py-2 capitalize text-gray-600 dark:text-gray-400">{deck.format}</td>
                  <td className="px-4 py-2 text-gray-600 dark:text-gray-400">
                    {deck.metaShare != null ? `${(deck.metaShare * 100).toFixed(1)}%` : '\u2014'}
                  </td>
                  <td className="px-4 py-2"><CategoryBadge category={deck.category} /></td>
                  <td className="px-4 py-2"><ManaColorPips colors={deck.colors} /></td>
                  <td className="px-4 py-2 text-center">{deck.hasReduced ? '\u2713' : '\u2014'}</td>
                  <td className="px-4 py-2 text-center">{deck.pedagogical ? '\uD83D\uDCDA' : ''}</td>
                  <td className="px-4 py-2">
                    <span className="flex gap-2" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => handleReduce(deck)}
                        disabled={loadingAction.current === deck.id}
                        className="rounded px-2 py-0.5 text-xs font-medium text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-900/20"
                      >
                        {deck.hasReduced ? 'Re-reduce' : 'Reduce'}
                      </button>
                      <button
                        onClick={() => handleDelete(deck)}
                        disabled={loadingAction.current === deck.id}
                        className="rounded px-2 py-0.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20"
                      >
                        Delete
                      </button>
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {pdfSelected.size > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white px-6 py-3 shadow-lg dark:border-gray-700 dark:bg-gray-900">
          <div className="mx-auto flex max-w-7xl items-center justify-between">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
              {pdfSelected.size} deck{pdfSelected.size !== 1 ? 's' : ''} selected
            </span>
            <div className="flex items-center gap-4">
              {hasWarning40 && (
                <span className="text-xs text-amber-600 dark:text-amber-400">
                  Some decks lack a 40-card version and will be skipped
                </span>
              )}
              <label className="flex items-center gap-1.5 text-sm text-gray-600 dark:text-gray-400">
                <input
                  type="radio"
                  name="pdfVersion"
                  value="60"
                  checked={pdfVersion === '60'}
                  onChange={() => setPdfVersion('60')}
                />
                60 cards
              </label>
              <label className="flex items-center gap-1.5 text-sm text-gray-600 dark:text-gray-400">
                <input
                  type="radio"
                  name="pdfVersion"
                  value="40"
                  checked={pdfVersion === '40'}
                  onChange={() => setPdfVersion('40')}
                />
                40 cards
              </label>
              <button
                onClick={handleExportPdf}
                disabled={exporting}
                className="rounded bg-indigo-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {exporting ? 'Exporting...' : 'Export PDF'}
              </button>
              <button
                onClick={() => { setPdfSelected(new Set()); setPdfMode(false); }}
                className="text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={dialog !== null}
        title={dialog?.title ?? ''}
        message={dialog?.message ?? ''}
        onConfirm={() => dialog?.onConfirm()}
        onCancel={() => setDialog(null)}
      />
    </div>
  );
}

function Th({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <th
      onClick={onClick}
      className="cursor-pointer select-none px-4 py-2 hover:text-gray-900 dark:hover:text-gray-100"
    >
      {children}
    </th>
  );
}
