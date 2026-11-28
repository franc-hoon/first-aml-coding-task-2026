import { describe, expect, it } from 'vitest';
import { toPayload } from './payload';

describe('toPayload', () => {
  it('strips id, preserves unknown keys, and trims/clears values', () => {
    const payload = toPayload({
      id: 'a',
      top: 'keep',
      profile: {
        profileExtra: 'keep',
        favouriteFood: 'Old',
        physical: { physicalExtra: 'keep', height: 180, weight: 400 },
      },
    }, { name: '  Poppy  ', favouriteFood: '   ', height: undefined, weight: 450 });

    expect(payload).not.toHaveProperty('id');
    expect(payload).toMatchObject({
      top: 'keep',
      name: 'Poppy',
      profile: {
        profileExtra: 'keep',
        favouriteFood: undefined,
        physical: { physicalExtra: 'keep', height: undefined, weight: 450 },
      },
    });
    expect(JSON.stringify(payload)).not.toContain('Old');
    expect(JSON.stringify(payload)).not.toContain('height');
  });

  it('works without existing data', () => {
    expect(toPayload(undefined, { name: '  New  ' })).toEqual({
      name: 'New',
      profile: { favouriteFood: undefined, physical: { height: undefined, weight: undefined } },
    });
  });
});
