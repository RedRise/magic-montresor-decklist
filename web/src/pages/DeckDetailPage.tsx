import { useEffect, useState, useMemo } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { fetchDeck, saveReducedCards, reduceDeck } from '../api/client';
import type { DeckDetail, CardEntry, CardCategory } from '../api/types';
import { CategoryBadge } from '../components/CategoryBadge';
import { ManaColorPips } from '../components/ManaSymbols';
import { ManaCurveChart } from '../components/ManaCurveChart';
import { ScryfallTooltip } from '../components/ScryfallTooltip';
import { ConfirmDialog } from '../components/ConfirmDialog';

const SECTION_ORDER: CardCategory[] = ['land', 'creature-planeswalker', 'other-permanent', 'instant-sorcery'];
const SECTION_LABELS: Record<CardCategory, string> = {
  'land': 'Lands',
  'creature-planeswalker': 'Creatures & Planeswalkers',
  'other-permanent': 'Other Permanents',
  'instant-sorcery': 'Instants & Sorceries',
};

interface EditEntry {
  name: string;
  maxQty: number;
  included: boolean;
  qty: number;
}

export function DeckDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const backTo = (location.state as { from?: string } | null)?.from ?? '/';
  const [deck, setDeck] = useState<DeckDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showOverlay, setShowOverlay] = useState(true);
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editEntries, setEditEntries] = useState<EditEntry[]>([]);
  const [saving, setSaving] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [reducing, setReducing] = useState(false);
  const [reduceDialog, setReduceDialog] = useState<{
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchQuery), 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    fetchDeck(id)
      .then(setDeck)
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed to load deck'))
      .finally(() => setLoading(false));
  }, [id]);

  const hasReduced = deck?.reducedCards && deck.reducedCards.length > 0;

  const displayedManaCurve = useMemo(() => {
    if (!deck) return {};
    if (showOverlay && hasReduced && deck.reducedManaCurve) return deck.reducedManaCurve;
    return deck.manaCurve;
  }, [deck, showOverlay, hasReduced]);

  const displayedAvgCmc = useMemo(() => {
    if (!deck) return 0;
    if (showOverlay && hasReduced && deck.reducedAvgCmc != null) return deck.reducedAvgCmc;
    return deck.avgCmc;
  }, [deck, showOverlay, hasReduced]);

  const reducedMap = useMemo(() => {
    if (!deck?.reducedCards) return new Map<string, number>();
    return new Map(deck.reducedCards.map((c) => [c.name, c.quantity]));
  }, [deck?.reducedCards]);

  const sectionedCards = useMemo(() => {
    if (!deck) return [];

    const filtered = debouncedSearch
      ? deck.cards.filter((c) => c.name.toLowerCase().includes(debouncedSearch.toLowerCase()))
      : deck.cards;

    return SECTION_ORDER.map((cat) => {
      const cards = filtered
        .filter((c) => (c.category ?? 'instant-sorcery') === cat)
        .sort((a, b) => a.name.localeCompare(b.name));
      const totalQty = cards.reduce((sum, c) => sum + c.quantity, 0);
      return { category: cat, label: SECTION_LABELS[cat], cards, totalQty };
    }).filter((s) => s.cards.length > 0);
  }, [deck, debouncedSearch]);

  function getCardStatus(card: CardEntry): 'excluded' | 'reduced' | 'included' | 'none' {
    if (!showOverlay || !hasReduced) return 'none';
    const rQty = reducedMap.get(card.name);
    if (rQty == null) return 'excluded';
    if (rQty < card.quantity) return 'reduced';
    return 'included';
  }

  async function handleCopy() {
    if (!deck) return;
    const cards = showOverlay && hasReduced ? deck.reducedCards! : deck.cards;

    // Build category map from enriched deck.cards
    const categoryMap = new Map<string, CardCategory>();
    for (const c of deck.cards) {
      if (c.category) categoryMap.set(c.name, c.category);
    }

    const sections = SECTION_ORDER.map((cat) => {
      const sectionCards = cards
        .filter((c) => (categoryMap.get(c.name) ?? 'instant-sorcery') === cat)
        .sort((a, b) => a.name.localeCompare(b.name));
      if (sectionCards.length === 0) return null;
      const totalQty = sectionCards.reduce((sum, c) => sum + c.quantity, 0);
      const header = `// ${SECTION_LABELS[cat]} (${totalQty})`;
      const lines = sectionCards.map((c) => `${c.quantity} ${c.name}`);
      return [header, ...lines].join('\n');
    }).filter(Boolean);

    await navigator.clipboard.writeText(sections.join('\n\n'));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const editTotal = useMemo(
    () => editEntries.filter((e) => e.included).reduce((sum, e) => sum + e.qty, 0),
    [editEntries],
  );

  const deckStats = useMemo(() => {
    if (!deck) return null;
    const cards = showOverlay && hasReduced ? deck.reducedCards! : deck.cards;
    
    const creatureCount = cards.reduce((sum, c) => {
      const card = deck.cards.find(dc => dc.name === c.name);
      return sum + (card?.category === 'creature-planeswalker' ? c.quantity : 0);
    }, 0);
    
    const spellCount = cards.reduce((sum, c) => {
      const card = deck.cards.find(dc => dc.name === c.name);
      return sum + (card?.category === 'instant-sorcery' ? c.quantity : 0);
    }, 0);
    
    const otherCount = cards.reduce((sum, c) => {
      const card = deck.cards.find(dc => dc.name === c.name);
      return sum + (card?.category === 'other-permanent' ? c.quantity : 0);
    }, 0);
    
    const landCount = cards.reduce((sum, c) => {
      const card = deck.cards.find(dc => dc.name === c.name);
      return sum + (card?.category === 'land' ? c.quantity : 0);
    }, 0);
    
    const total = creatureCount + spellCount + otherCount + landCount;
    
    // Color distribution (non-land cards only)
    const nonLandCards = cards.filter(c => {
      const card = deck.cards.find(dc => dc.name === c.name);
      return card?.category !== 'land';
    });
    
    const colorCounts: Record<string, number> = {};
    nonLandCards.forEach(c => {
      const card = deck.cards.find(dc => dc.name === c.name);
      if (card?.colorIdentity) {
        card.colorIdentity.forEach(color => {
          colorCounts[color] = (colorCounts[color] || 0) + c.quantity;
        });
      }
    });
    
    const totalColorPips = Object.values(colorCounts).reduce((sum, count) => sum + count, 0);
    const colorDistribution = Object.entries(colorCounts)
      .map(([color, count]) => ({
        color,
        count,
        percentage: totalColorPips > 0 ? (count / totalColorPips) * 100 : 0,
      }))
      .sort((a, b) => b.count - a.count);
    
    return { creatureCount, spellCount, otherCount, landCount, total, colorDistribution };
  }, [deck, showOverlay, hasReduced]);

  function startEditing() {
    if (!deck) return;
    const entries: EditEntry[] = [...deck.cards]
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((card) => {
        const rQty = reducedMap.get(card.name);
        return {
          name: card.name,
          maxQty: card.quantity,
          included: rQty != null,
          qty: rQty ?? card.quantity,
        };
      });
    setEditEntries(entries);
    setEditing(true);
  }

  function cancelEditing() {
    setEditing(false);
    setEditEntries([]);
  }

  function toggleCard(idx: number) {
    setEditEntries((prev) =>
      prev.map((e, i) =>
        i === idx ? { ...e, included: !e.included, qty: e.included ? 0 : e.maxQty } : e,
      ),
    );
  }

  function setCardQty(idx: number, qty: number) {
    setEditEntries((prev) =>
      prev.map((e, i) =>
        i === idx ? { ...e, qty: Math.max(1, Math.min(qty, e.maxQty)) } : e,
      ),
    );
  }

  async function handleSave() {
    if (!id || editTotal !== 40) return;
    setSaving(true);
    try {
      const reducedCards: CardEntry[] = editEntries
        .filter((e) => e.included)
        .map((e) => ({ name: e.name, quantity: e.qty }));
      const updated = await saveReducedCards(id, reducedCards);
      setDeck(updated);
      setEditing(false);
      setEditEntries([]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  async function handleResetToAuto() {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await reduceDeck(id, true);
      setDeck(updated);
      setEditing(false);
      setEditEntries([]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Reset failed');
    } finally {
      setSaving(false);
    }
  }

  async function handleReduceDeck() {
    if (!id || !deck) return;
    const doReduce = async (overwrite: boolean) => {
      setReduceDialog(null);
      setReducing(true);
      try {
        const updated = await reduceDeck(id, overwrite);
        setDeck(updated);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Reduce failed');
      } finally {
        setReducing(false);
      }
    };

    if (hasReduced) {
      setReduceDialog({
        title: `Re-reduce ${deck.name}?`,
        message: 'This will overwrite the existing 40-card version.',
        onConfirm: () => doReduce(true),
      });
    } else {
      await doReduce(false);
    }
  }

  if (loading) return <p className="py-12 text-center text-gray-500 dark:text-gray-400">Loading deck...</p>;
  if (error || !deck) {
    return (
      <div className="py-12 text-center">
        <p className="text-red-600 dark:text-red-400">{error ?? 'Deck not found'}</p>
        <button type="button" onClick={() => navigate(backTo)} className="mt-2 inline-block text-sm text-indigo-600 hover:underline dark:text-indigo-400">
          Back to decks
        </button>
      </div>
    );
  }

  return (
    <div>
      <button type="button" onClick={() => navigate(backTo)} className="mb-4 inline-block text-sm text-indigo-600 hover:underline dark:text-indigo-400">
        &larr; Back to decks
      </button>

      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">{deck.name}</h1>
        <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-gray-600 dark:text-gray-400">
          <span className="capitalize">{deck.format}</span>
          <CategoryBadge category={deck.category} />
          <ManaColorPips colors={deck.colors ?? []} />
          {deck.metaShare != null && (
            <span>Meta: {(deck.metaShare * 100).toFixed(1)}%</span>
          )}
          {deck.sourceUrl && (
            <a href={deck.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:underline dark:text-indigo-400">
              Source
            </a>
          )}
          <span>{deck.cardCount} cards</span>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Cards</h2>
              {!editing && (
                <div className="flex rounded-md border border-gray-300 dark:border-gray-600">
                  <button
                    onClick={() => setViewMode('list')}
                    className={`px-2 py-0.5 text-xs font-medium ${
                      viewMode === 'list'
                        ? 'bg-indigo-600 text-white'
                        : 'text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700'
                    } rounded-l-md`}
                  >
                    List
                  </button>
                  <button
                    onClick={() => setViewMode('grid')}
                    className={`px-2 py-0.5 text-xs font-medium ${
                      viewMode === 'grid'
                        ? 'bg-indigo-600 text-white'
                        : 'text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700'
                    } rounded-r-md`}
                  >
                    Grid
                  </button>
                </div>
              )}
              {!editing && hasReduced && (
                <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                  <input
                    type="checkbox"
                    checked={showOverlay}
                    onChange={(e) => setShowOverlay(e.target.checked)}
                    className="rounded"
                  />
                  Show 40-card overlay
                </label>
              )}
              {editing && (
                <span className={`rounded px-2 py-0.5 text-xs font-bold ${
                  editTotal === 40
                    ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                    : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
                }`}>
                  {editTotal}/40 cards
                </span>
              )}
            </div>
            <div className="flex gap-2">
              {editing ? (
                <>
                  <button
                    onClick={handleSave}
                    disabled={saving || editTotal !== 40}
                    className="rounded-md bg-indigo-600 px-3 py-1 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
                  >
                    {saving ? 'Saving...' : 'Save'}
                  </button>
                  <button
                    onClick={handleResetToAuto}
                    disabled={saving}
                    className="rounded-md border border-gray-300 px-3 py-1 text-sm text-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
                  >
                    Reset to auto
                  </button>
                  <button
                    onClick={cancelEditing}
                    disabled={saving}
                    className="rounded-md px-3 py-1 text-sm text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700"
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={startEditing}
                    className="rounded-md border border-indigo-300 px-3 py-1 text-sm font-medium text-indigo-600 hover:bg-indigo-50 dark:border-indigo-700 dark:text-indigo-400 dark:hover:bg-indigo-900/20"
                  >
                    Edit 40-card
                  </button>
                  <button
                    onClick={handleCopy}
                    className="rounded-md border border-gray-300 px-3 py-1 text-sm text-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
                  >
                    {copied ? 'Copied!' : 'Copy decklist'}
                  </button>
                  <button
                    onClick={handleReduceDeck}
                    disabled={reducing}
                    className="rounded-md border border-gray-300 px-3 py-1 text-sm text-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700 disabled:opacity-50"
                  >
                    {reducing ? 'Reducing...' : hasReduced ? 'Re-reduce' : 'Reduce'}
                  </button>
                </>
              )}
            </div>
          </div>

          {editing ? (
            <ul className="space-y-0.5">
              {editEntries.map((entry, idx) => (
                <li
                  key={entry.name}
                  className={`flex items-center gap-2 rounded px-2 py-1 text-sm ${
                    entry.included
                      ? 'text-gray-900 dark:text-gray-100'
                      : 'text-gray-400 opacity-50 dark:text-gray-600'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={entry.included}
                    onChange={() => toggleCard(idx)}
                    className="rounded"
                  />
                  {entry.included && (
                    <span className="flex items-center gap-1">
                      <button
                        onClick={() => setCardQty(idx, entry.qty - 1)}
                        disabled={entry.qty <= 1}
                        className="h-5 w-5 rounded border border-gray-300 text-xs leading-none hover:bg-gray-100 disabled:opacity-30 dark:border-gray-600 dark:hover:bg-gray-700"
                      >
                        -
                      </button>
                      <span className="w-6 text-center font-mono text-xs">{entry.qty}</span>
                      <button
                        onClick={() => setCardQty(idx, entry.qty + 1)}
                        disabled={entry.qty >= entry.maxQty}
                        className="h-5 w-5 rounded border border-gray-300 text-xs leading-none hover:bg-gray-100 disabled:opacity-30 dark:border-gray-600 dark:hover:bg-gray-700"
                      >
                        +
                      </button>
                      <span className="text-xs text-gray-400">/{entry.maxQty}</span>
                    </span>
                  )}
                  {!entry.included && (
                    <span className="w-[88px]" />
                  )}
                  <ScryfallTooltip cardName={entry.name}>
                    <span className={entry.included ? 'hover:text-indigo-600 dark:hover:text-indigo-400' : 'line-through'}>
                      {entry.name}
                    </span>
                  </ScryfallTooltip>
                </li>
              ))}
            </ul>
          ) : (
            <div>
              <div className="relative mb-3">
                <input
                  type="text"
                  placeholder="Search cards..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-md border border-gray-300 bg-white px-3 py-1.5 pr-8 text-sm focus:border-indigo-500 focus:outline-none dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                  >
                    ✕
                  </button>
                )}
              </div>
              {sectionedCards.length === 0 && debouncedSearch && (
                <p className="py-4 text-center text-sm text-gray-500 dark:text-gray-400">No matching cards</p>
              )}
              {viewMode === 'list' ? (
                <>
                  {sectionedCards.map((section) => (
                    <div key={section.category} className="mb-4">
                      <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                        {section.label} ({section.totalQty})
                      </h3>
                      <ul className="space-y-0.5">
                        {section.cards.map((card) => {
                          const status = getCardStatus(card);
                          const rQty = reducedMap.get(card.name);
                          return (
                            <li
                              key={card.name}
                              className={`flex items-center gap-2 rounded px-2 py-1 text-sm ${
                                status === 'excluded'
                                  ? 'text-gray-400 line-through opacity-40 dark:text-gray-600'
                                  : status === 'included'
                                    ? 'border-l-2 border-green-500 text-gray-900 dark:text-gray-100'
                                    : status === 'reduced'
                                      ? 'border-l-2 border-amber-500 text-gray-900 dark:text-gray-100'
                                      : 'text-gray-900 dark:text-gray-100'
                              }`}
                            >
                              <span className="w-10 text-right font-mono text-xs text-gray-500 dark:text-gray-400">
                                {status === 'reduced' ? (
                                  <><span className="text-amber-600 dark:text-amber-400">{rQty}</span>/{card.quantity}</>
                                ) : (
                                  `${card.quantity}x`
                                )}
                              </span>
                               <ScryfallTooltip cardName={card.name}>
                                 <a
                                   href={`https://scryfall.com/search?q=!%22${encodeURIComponent(card.name)}%22`}
                                   target="_blank"
                                   rel="noopener noreferrer"
                                   onClick={(e) => e.stopPropagation()}
                                   className="hover:text-indigo-600 hover:underline dark:hover:text-indigo-400"
                                 >
                                   {card.name}
                                 </a>
                               </ScryfallTooltip>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))}
                </>
              ) : (
                <>
                  {sectionedCards.map((section) => (
                    <div key={section.category} className="mb-6">
                      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                        {section.label} ({section.totalQty})
                      </h3>
                      <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))' }}>
                        {section.cards.map((card) => {
                          const status = getCardStatus(card);
                          const imageUrl = `https://api.scryfall.com/cards/named?exact=${encodeURIComponent(card.name)}&format=image&version=normal`;
                          return (
                            <ScryfallTooltip key={card.name} cardName={card.name}>
                              <div
                                className={`relative rounded-lg overflow-hidden ${
                                  status === 'excluded'
                                    ? 'opacity-30 grayscale'
                                    : status === 'included'
                                      ? 'ring-2 ring-green-500'
                                      : status === 'reduced'
                                        ? 'ring-2 ring-amber-500'
                                        : ''
                                }`}
                              >
                                <img
                                  src={imageUrl}
                                  alt={card.name}
                                  loading="lazy"
                                  className="w-full rounded-lg"
                                />
                                {card.quantity > 1 && (
                                  <span className="absolute right-1 top-1 rounded bg-black/70 px-1.5 py-0.5 text-xs font-bold text-white">
                                    ×{card.quantity}
                                  </span>
                                )}
                              </div>
                            </ScryfallTooltip>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </>
              )}
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div>
            <div className="mb-2 flex items-baseline justify-between">
              <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Mana Curve</h3>
              <span className="text-xs text-gray-500 dark:text-gray-400">
                Avg CMC: <span className="font-semibold text-gray-700 dark:text-gray-300">{displayedAvgCmc.toFixed(2)}</span>
              </span>
            </div>
            <ManaCurveChart manaCurve={displayedManaCurve} />
          </div>

          {deckStats && (
            <div>
              <h3 className="mb-3 text-sm font-semibold text-gray-700 dark:text-gray-300">Deck Composition</h3>
              <div className="space-y-2">
                {[
                  { label: 'Creatures', count: deckStats.creatureCount, color: 'bg-green-500' },
                  { label: 'Spells', count: deckStats.spellCount, color: 'bg-blue-500' },
                  { label: 'Other Permanents', count: deckStats.otherCount, color: 'bg-amber-500' },
                  { label: 'Lands', count: deckStats.landCount, color: 'bg-slate-500' },
                ].map((stat) => {
                  const percentage = deckStats.total > 0 ? (stat.count / deckStats.total) * 100 : 0;
                  return (
                    <div key={stat.label}>
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="text-gray-600 dark:text-gray-400">{stat.label}</span>
                        <span className="font-mono text-gray-700 dark:text-gray-300">{stat.count}</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-gray-200 dark:bg-gray-700">
                        <div
                          className={`h-full rounded-full ${stat.color}`}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {deckStats.colorDistribution.length > 0 && (
                <div className="mt-4 pt-3 border-t border-gray-200 dark:border-gray-700">
                  <p className="mb-2 text-xs font-semibold text-gray-600 dark:text-gray-400">Color Distribution</p>
                  <div className="flex flex-wrap gap-2">
                    {deckStats.colorDistribution.map((cd) => {
                      const colorMap: Record<string, string> = {
                        'W': 'bg-yellow-300',
                        'U': 'bg-blue-400',
                        'B': 'bg-gray-800',
                        'R': 'bg-red-500',
                        'G': 'bg-green-600',
                      };
                      return (
                        <div key={cd.color} className="flex items-center gap-1">
                          <div className={`h-3 w-3 rounded-full ${colorMap[cd.color] || 'bg-gray-400'}`} />
                          <span className="text-xs text-gray-600 dark:text-gray-400">
                            {cd.percentage.toFixed(0)}%
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={reduceDialog !== null}
        title={reduceDialog?.title ?? ''}
        message={reduceDialog?.message ?? ''}
        onConfirm={() => reduceDialog?.onConfirm()}
        onCancel={() => setReduceDialog(null)}
      />
    </div>
  );
}
