import { describe, expect, it } from 'vitest';
import type { CardLookup } from '../scryfall/scryfall.service.js';
import { computeManaCurve } from './mana-curve.js';

function createLookup(): CardLookup {
  return new Map([
    ['Ornithopter', { name: 'Ornithopter', manaValue: 0, manaCost: '{0}', typeLine: 'Artifact Creature', colorIdentity: [], oracleText: '' }],
    ['Lightning Bolt', { name: 'Lightning Bolt', manaValue: 1, manaCost: '{R}', typeLine: 'Instant', colorIdentity: ['R'], oracleText: '' }],
    ['Counterspell', { name: 'Counterspell', manaValue: 2, manaCost: '{U}{U}', typeLine: 'Instant', colorIdentity: ['U'], oracleText: '' }],
    ['Serra Angel', { name: 'Serra Angel', manaValue: 5, manaCost: '{3}{W}{W}', typeLine: 'Creature', colorIdentity: ['W'], oracleText: '' }],
    ['Shivan Dragon', { name: 'Shivan Dragon', manaValue: 6, manaCost: '{4}{R}{R}', typeLine: 'Creature', colorIdentity: ['R'], oracleText: '' }],
    ['Mountain', { name: 'Mountain', manaValue: 0, manaCost: '', typeLine: 'Basic Land - Mountain', colorIdentity: ['R'], oracleText: '' }]
  ]);
}

describe('computeManaCurve', () => {
  it('computes curve from known cards', () => {
    const lookup = createLookup();
    const curve = computeManaCurve(
      [
        { name: 'Ornithopter', quantity: 2 },
        { name: 'Lightning Bolt', quantity: 4 },
        { name: 'Counterspell', quantity: 3 }
      ],
      lookup
    );

    expect(curve).toEqual({ '0': 2, '1': 4, '2': 3, '3': 0, '4': 0, '5+': 0 });
  });

  it('returns all zero buckets for empty cards', () => {
    const curve = computeManaCurve([], createLookup());

    expect(curve).toEqual({ '0': 0, '1': 0, '2': 0, '3': 0, '4': 0, '5+': 0 });
  });

  it('excludes lands from curve buckets', () => {
    const lookup = createLookup();
    const curve = computeManaCurve(
      [
        { name: 'Mountain', quantity: 12 },
        { name: 'Lightning Bolt', quantity: 4 }
      ],
      lookup
    );

    expect(curve).toEqual({ '0': 0, '1': 4, '2': 0, '3': 0, '4': 0, '5+': 0 });
  });

  it('uses 5+ bucket for mana value five and above', () => {
    const lookup = createLookup();
    const curve = computeManaCurve(
      [
        { name: 'Serra Angel', quantity: 2 },
        { name: 'Shivan Dragon', quantity: 1 }
      ],
      lookup
    );

    expect(curve).toEqual({ '0': 0, '1': 0, '2': 0, '3': 0, '4': 0, '5+': 3 });
  });
});
