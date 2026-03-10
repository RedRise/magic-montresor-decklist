import { useState, useRef, type ReactNode } from 'react';

interface ScryfallTooltipProps {
  cardName: string;
  children: ReactNode;
}

export function ScryfallTooltip({ cardName, children }: ScryfallTooltipProps) {
  const [visible, setVisible] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [errored, setErrored] = useState(false);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLSpanElement>(null);

  const imageUrl = `https://api.scryfall.com/cards/named?exact=${encodeURIComponent(cardName)}&format=image&version=normal`;

  function handleMouseEnter(e: React.MouseEvent) {
    setVisible(true);
    setLoaded(false);
    setErrored(false);
    updatePosition(e);
  }

  function handleMouseMove(e: React.MouseEvent) {
    updatePosition(e);
  }

  function updatePosition(e: React.MouseEvent) {
    const x = e.clientX + 16;
    const y = e.clientY - 100;
    setPos({
      x: Math.min(x, window.innerWidth - 270),
      y: Math.max(8, Math.min(y, window.innerHeight - 380)),
    });
  }

  return (
    <span
      ref={containerRef}
      onMouseEnter={handleMouseEnter}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setVisible(false)}
      className="cursor-pointer"
    >
      {children}
      {visible && !errored && (
        <span
          className="pointer-events-none fixed z-50"
          style={{ left: pos.x, top: pos.y }}
        >
          {!loaded && (
            <span className="block w-[250px] rounded-lg bg-gray-200 p-8 text-center text-xs text-gray-500 dark:bg-gray-700 dark:text-gray-400">
              Loading...
            </span>
          )}
          <img
            src={imageUrl}
            alt={cardName}
            width={250}
            className={`rounded-lg shadow-xl ${loaded ? 'block' : 'hidden'}`}
            onLoad={() => setLoaded(true)}
            onError={() => setErrored(true)}
          />
        </span>
      )}
    </span>
  );
}
