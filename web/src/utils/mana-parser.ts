export function parseManaSymbols(manaCost: string): string[] {
  if (!manaCost) return [];
  return manaCost.match(/\{[^}]+\}/g) ?? [];
}

export function symbolToManaClass(symbol: string): string {
  const inner = symbol.slice(1, -1).toLowerCase();

  if (inner.includes('/')) {
    const parts = inner.split('/');
    if (parts[1] === 'p') {
      return `ms-${parts[0]}p`;
    }
    if (/^\d$/.test(parts[0])) {
      return `ms-${parts[0]}${parts[1]} ms-split`;
    }
    return `ms-${parts.join('')} ms-split`;
  }

  return `ms-${inner}`;
}
