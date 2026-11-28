import { describe, expect, it } from 'vitest';
import { makeHorse, mockApi } from './mockApi';
import { updateHorse } from '../api/horses';

describe('mock API', () => {
  it('replaces name-only updates with a null profile', async () => {
    const horse = makeHorse();
    mockApi([horse]);

    const updated = await updateHorse(horse.id, { name: 'Probe' });

    expect(updated.profile).toBeUndefined();
  });

  it('returns 400 for a non-GUID get and records calls', async () => {
    const api = mockApi([makeHorse()]);
    const response = await fetch('http://localhost:3016/horse/not-a-guid');
    expect(response.status).toBe(400);
    expect(await response.json()).toHaveProperty('errors.id');
    expect(api.calls).toContainEqual({
      method: 'GET',
      path: '/horse/not-a-guid',
      body: undefined,
    });
  });
});
