import { parseManaSymbols, symbolToManaClass } from '../utils/mana-parser';

export function ManaSymbols({ manaCost }: { manaCost: string }) {
  const symbols = parseManaSymbols(manaCost);
  if (symbols.length === 0) return null;

  return (
    <span className="inline-flex items-center gap-0.5">
      {symbols.map((symbol, i) => (
        <i
          key={i}
          className={`ms ${symbolToManaClass(symbol)} ms-cost`}
          title={symbol}
        />
      ))}
    </span>
  );
}

export function ManaColorPips({ colors }: { colors: string[] }) {
  if (colors.length === 0) return null;

  return (
    <span className="inline-flex items-center gap-0.5">
      {colors.map((color) => (
        <i
          key={color}
          className={`ms ms-${color.toLowerCase()} ms-cost`}
          title={color}
        />
      ))}
    </span>
  );
}
