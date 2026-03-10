const CATEGORY_STYLES: Record<string, string> = {
  aggro: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
  control: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  combo: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300',
  midrange: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
};

const DEFAULT_STYLE = 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300';

export function CategoryBadge({ category }: { category?: string }) {
  if (!category) return <span className="text-gray-400 dark:text-gray-600">—</span>;
  const style = CATEGORY_STYLES[category.toLowerCase()] ?? DEFAULT_STYLE;
  return (
    <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${style}`}>
      {category.charAt(0).toUpperCase() + category.slice(1)}
    </span>
  );
}
