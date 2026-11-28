import { describe, expect, it } from 'vitest';
import { clampPage, lastPageIndex } from './pagination';

describe('horse pagination helpers', () => {
  it('calculates the last page index', () => {
    expect(lastPageIndex(0, 10)).toBe(0);
    expect(lastPageIndex(10, 10)).toBe(0);
    expect(lastPageIndex(11, 10)).toBe(1);
    expect(lastPageIndex(25, 10)).toBe(2);
  });

  it('returns an in-range page unchanged', () => {
    expect(clampPage(1, 25, 10)).toBe(1);
  });

  it('clamps an above-range page', () => {
    expect(clampPage(5, 25, 10)).toBe(2);
  });

  it('clamps an empty list to page zero', () => {
    expect(clampPage(3, 0, 10)).toBe(0);
  });
});
