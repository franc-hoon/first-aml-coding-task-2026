import { describe, expect, it } from 'vitest';
import { parseCreatedId, parseHorse, parseHorses } from './schemas';
import { ApiError } from './http';

describe('horse schemas', () => {
  it('normalises missing values and malformed optional fields', () => {
    expect(parseHorse({
      id: 'a', name: '  ', profile: null,
    })).toMatchObject({ id: 'a' });
    expect(parseHorse({
      id: 'a',
      profile: { favouriteFood: '', physical: { height: 'tall', weight: Number.NaN, extra: true } },
    })).toMatchObject({
      id: 'a',
      profile: { favouriteFood: undefined, physical: { extra: true } },
    });
  });

  it('preserves unknown keys and skips invalid items', () => {
    const result = parseHorses([
      { id: 'a', top: 1, profile: { extra: 2, physical: { extra: 3 } } },
      { name: 'missing id' },
    ]);
    expect(result.skipped).toBe(1);
    expect(result.horses[0]).toMatchObject({
      id: 'a',
      top: 1,
      profile: { extra: 2, physical: { extra: 3 } },
    });
    expect(() => parseHorses({})).toThrow(ApiError);
  });

  it('parses created ids defensively', () => {
    expect(parseCreatedId('"a')).not.toBe('');
    expect(parseCreatedId('guid')).toBe('guid');
    expect(parseCreatedId({ id: 'guid-2' })).toBe('guid-2');
    expect(() => parseCreatedId({})).toThrow(ApiError);
  });
});
