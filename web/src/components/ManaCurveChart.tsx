import type { ManaCurve } from '../api/types';

const BUCKETS = ['0', '1', '2', '3', '4', '5+'];

export function ManaCurveChart({ manaCurve }: { manaCurve: ManaCurve }) {
  const values = BUCKETS.map((b) => manaCurve[b] ?? 0);
  const max = Math.max(...values, 1);
  const MAX_BAR_HEIGHT = 80;

  if (values.every((v) => v === 0)) {
    return <p className="text-sm text-gray-500 dark:text-gray-400">No mana data</p>;
  }

  return (
    <div className="flex items-end gap-2" style={{ height: 120 }}>
      {BUCKETS.map((bucket, i) => {
        const count = values[i];
        const barHeightPx = Math.round((count / max) * MAX_BAR_HEIGHT);
        return (
          <div key={bucket} className="flex flex-1 flex-col items-center gap-1">
            <span className="text-xs font-medium text-gray-700 dark:text-gray-300">{count || ''}</span>
            <div className="w-full flex items-end justify-center">
              <div
                className="w-full rounded-t bg-indigo-500 dark:bg-indigo-400 transition-all"
                style={{ height: barHeightPx, minHeight: count > 0 ? 4 : 0 }}
              />
            </div>
            <span className="text-xs text-gray-500 dark:text-gray-400">{bucket}</span>
          </div>
        );
      })}
    </div>
  );
}
