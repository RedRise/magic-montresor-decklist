const COLOR_STYLES: Record<string, string> = {
  W: 'bg-amber-100 border border-amber-400',
  U: 'bg-blue-500',
  B: 'bg-gray-900 dark:bg-gray-200',
  R: 'bg-red-600',
  G: 'bg-green-600',
};

export function ColorPips({ colors }: { colors: string[] }) {
  if (colors.length === 0) return null;
  return (
    <span className="inline-flex gap-1">
      {colors.map((c) => (
        <span
          key={c}
          className={`inline-block h-3 w-3 rounded-full ${COLOR_STYLES[c] ?? 'bg-gray-400'}`}
          title={c}
        />
      ))}
    </span>
  );
}
