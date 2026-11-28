import { describe, expect, it } from 'vitest';
import { display, formatNumber, isBlank } from './format';

describe('format helpers', () => {
  it('detects blanks but not zero', () => {
    for (const value of [null, undefined, '', '  ', Number.NaN, Infinity]) {
      expect(isBlank(value)).toBe(true);
    }
    expect(isBlank(0)).toBe(false);
  });

  it('displays and formats numbers', () => {
    expect(display(null)).toBe('-');
    expect(display('Poppy')).toBe('Poppy');
    expect(formatNumber(198.99)).toBe('198.99');
    expect(formatNumber(450)).toBe('450');
    expect(formatNumber(1000)).toBe('1,000');
  });
});
