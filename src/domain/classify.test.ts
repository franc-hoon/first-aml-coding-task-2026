import { describe, expect, it } from 'vitest';
import { classify, PONY_MAX_HEIGHT_CM, typeLabel } from './classify';

describe('classify', () => {
  it.each([
    [147.99, 'pony'],
    [148, 'pony'],
    [148.01, 'horse'],
    [200, 'horse'],
    [120, 'pony'],
  ] as const)('classifies height %s cm as %s', (height, expected) => {
    expect(classify({ physical: { height } })).toBe(expected);
  });

  it('classifies missing or invalid height as unknown', () => {
    expect(PONY_MAX_HEIGHT_CM).toBe(148);
    expect(classify()).toBe('unknown');
    expect(classify(undefined)).toBe('unknown');
    expect(classify({})).toBe('unknown');
    expect(classify({ physical: {} })).toBe('unknown');
    expect(classify({ physical: { height: 0 } })).toBe('unknown');
    expect(classify({ physical: { height: -1 } })).toBe('unknown');
    expect(classify({ physical: { height: Number.NaN } })).toBe('unknown');
  });

  it('ignores weight when classifying', () => {
    expect(
      classify({ physical: { height: 120, weight: 450 } }),
    ).toBe('pony');
    expect(
      classify({ physical: { height: 160, weight: 300 } }),
    ).toBe('horse');
  });

  it('maps known types to display labels', () => {
    expect(typeLabel('horse')).toBe('Horse');
    expect(typeLabel('pony')).toBe('Pony');
    expect(typeLabel('unknown')).toBeUndefined();
  });
});
