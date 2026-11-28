import { describe, expect, it } from 'vitest';
import type { Horse } from '../api/schemas';
import {
  buildFoodOptions,
  foodKey,
  normaliseFood,
  resolveFood,
} from './foods';

describe('foods', () => {
  it('normalises whitespace and compares by locale lower case', () => {
    expect(normaliseFood('  fish   &   chips  ')).toBe('fish & chips');
    expect(foodKey('  HOT   CHIPS ')).toBe('hot chips');
  });

  it('builds unique, canonical, sorted food options', () => {
    const horses: Horse[] = [
      { id: '1', profile: { favouriteFood: 'Hot   Chips' } },
      { id: '2', profile: { favouriteFood: '  hot chips ' } },
      { id: '3', profile: { favouriteFood: '   ' } },
      { id: '4', profile: { favouriteFood: 'Apples' } },
    ];

    expect(buildFoodOptions(horses)).toEqual(['Apples', 'Hot Chips']);
  });

  it('resolves exact matches, blanks, and new foods', () => {
    expect(resolveFood(' hot CHIPS ', ['Hot Chips'])).toBe('Hot Chips');
    expect(resolveFood('   ', ['Hot Chips'])).toBeUndefined();
    expect(resolveFood('  fish   & chips ', ['Hot Chips']))
      .toBe('fish & chips');
  });
});
