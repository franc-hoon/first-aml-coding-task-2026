import { describe, expect, it } from 'vitest';
import { createHorse, fetchHorses, updateHorse } from './horses';
import { makeHorses, mockApi } from '../test/mockApi';

describe('horse API functions', () => {
  it('fetches and normalises the list', async () => {
    const api = mockApi(makeHorses(2));
    const result = await fetchHorses();
    expect(result.horses).toHaveLength(2);
    expect(result.skipped).toBe(0);
    expect(api.calls[0]).toEqual({ method: 'GET', path: '/horse', body: undefined });
  });

  it('creates and replaces horses', async () => {
    const seed = makeHorses(1);
    const api = mockApi(seed);
    const created = await createHorse({ name: 'New horse' });
    expect(created.id).toBeTruthy();
    expect(api.calls.at(-1)?.method).toBe('PUT');

    const updated = await updateHorse(seed[0].id, { name: 'Updated' });
    expect(updated.id).toBe(seed[0].id);
    expect(updated.name).toBe('Updated');
  });
});
