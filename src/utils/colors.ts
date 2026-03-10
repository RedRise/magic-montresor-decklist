export const ARCHETYPE_COLOR_TOKENS: Array<{ pattern: RegExp; colors: string[] }> = [
  { pattern: /\bmono[-\s]?white\b/i, colors: ['W'] },
  { pattern: /\bmono[-\s]?blue\b/i, colors: ['U'] },
  { pattern: /\bmono[-\s]?black\b/i, colors: ['B'] },
  { pattern: /\bmono[-\s]?red\b/i, colors: ['R'] },
  { pattern: /\bmono[-\s]?green\b/i, colors: ['G'] },
  { pattern: /\bazorius\b/i, colors: ['W', 'U'] },
  { pattern: /\bdimir\b/i, colors: ['U', 'B'] },
  { pattern: /\brakdos\b/i, colors: ['B', 'R'] },
  { pattern: /\bgruul\b/i, colors: ['R', 'G'] },
  { pattern: /\bselesnya\b/i, colors: ['G', 'W'] },
  { pattern: /\borzhov\b/i, colors: ['W', 'B'] },
  { pattern: /\bizzet\b/i, colors: ['U', 'R'] },
  { pattern: /\bgolgari\b/i, colors: ['B', 'G'] },
  { pattern: /\bboros\b/i, colors: ['R', 'W'] },
  { pattern: /\bsimic\b/i, colors: ['G', 'U'] },
  { pattern: /\besper\b/i, colors: ['W', 'U', 'B'] },
  { pattern: /\bgrixis\b/i, colors: ['U', 'B', 'R'] },
  { pattern: /\bjund\b/i, colors: ['B', 'R', 'G'] },
  { pattern: /\bnaya\b/i, colors: ['R', 'G', 'W'] },
  { pattern: /\bbant\b/i, colors: ['G', 'W', 'U'] },
  { pattern: /\bjeskai\b/i, colors: ['U', 'R', 'W'] },
  { pattern: /\bsultai\b/i, colors: ['B', 'G', 'U'] },
  { pattern: /\bmardu\b/i, colors: ['R', 'W', 'B'] },
  { pattern: /\btemur\b/i, colors: ['G', 'U', 'R'] },
  { pattern: /\babzan\b/i, colors: ['W', 'B', 'G'] },
  { pattern: /\bfive[-\s]?color\b/i, colors: ['W', 'U', 'B', 'R', 'G'] },
  { pattern: /\b4c\b/i, colors: ['W', 'U', 'B', 'R', 'G'] }
];

export function inferColorsFromArchetype(archetype: string): string[] {
  for (const token of ARCHETYPE_COLOR_TOKENS) {
    if (token.pattern.test(archetype)) {
      return token.colors;
    }
  }

  return [];
}
