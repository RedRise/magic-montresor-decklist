import { describe, expect, it } from 'vitest';
import { inferColorsFromArchetype } from './colors.js';

describe('inferColorsFromArchetype', () => {
  it('infers colors for Boros', () => {
    expect(inferColorsFromArchetype('Boros')).toEqual(['R', 'W']);
  });

  it('infers colors for Grixis', () => {
    expect(inferColorsFromArchetype('Grixis')).toEqual(['U', 'B', 'R']);
  });

  it('infers colors for Mono-Red', () => {
    expect(inferColorsFromArchetype('Mono-Red')).toEqual(['R']);
  });

  it('infers colors for Azorius Control', () => {
    expect(inferColorsFromArchetype('Azorius Control')).toEqual(['W', 'U']);
  });

  it('returns empty array for unknown archetype', () => {
    expect(inferColorsFromArchetype('Unknown Archetype')).toEqual([]);
  });

  it('infers colors for Izzet Lessons', () => {
    expect(inferColorsFromArchetype('Izzet Lessons')).toEqual(['U', 'R']);
  });

  it('infers colors for Five Color', () => {
    expect(inferColorsFromArchetype('Five Color')).toEqual(['W', 'U', 'B', 'R', 'G']);
  });

  it('infers colors for 4c', () => {
    expect(inferColorsFromArchetype('4c')).toEqual(['W', 'U', 'B', 'R', 'G']);
  });

  it('is case insensitive', () => {
    expect(inferColorsFromArchetype('BOROS')).toEqual(['R', 'W']);
    expect(inferColorsFromArchetype('boros')).toEqual(['R', 'W']);
    expect(inferColorsFromArchetype('BoRoS')).toEqual(['R', 'W']);
  });

  it('matches guild names with spaces and hyphens', () => {
    expect(inferColorsFromArchetype('Mono White')).toEqual(['W']);
    expect(inferColorsFromArchetype('Mono-White')).toEqual(['W']);
    expect(inferColorsFromArchetype('mono white')).toEqual(['W']);
    expect(inferColorsFromArchetype('mono-white')).toEqual(['W']);
  });

  it('returns first matching color pattern', () => {
    expect(inferColorsFromArchetype('Boros Aggro')).toEqual(['R', 'W']);
  });
});
