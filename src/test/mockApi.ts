/**
 * Verified behaviours: complete list/get shapes, GUID 400 problem+json,
 * bare-string create ids, name 400 plain text, replace/omitted/null semantics,
 * unknown PUT keys discarded. The unknown-GUID 404 status is assumed.
 */
import { HttpResponse, http } from 'msw';
import type { Horse } from '../api/schemas';
import { server } from './server';

export interface MockCall {
  method: string;
  path: string;
  body: unknown;
}

export interface MockApi {
  db: Horse[];
  calls: MockCall[];
}

const BASE = 'http://localhost:3016';
const GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
let horseCounter = 0;

function nullServerHorse(horse: Horse): Record<string, unknown> {
  const profile = horse.profile
    ? {
        ...horse.profile,
        favouriteFood: horse.profile.favouriteFood ?? null,
        physical: horse.profile.physical
          ? {
              ...horse.profile.physical,
              height: horse.profile.physical.height ?? null,
              weight: horse.profile.physical.weight ?? null,
            }
          : { height: null, weight: null },
      }
    : null;
  return { ...horse, name: horse.name ?? null, profile };
}

export function makeHorse(overrides: Partial<Horse> = {}): Horse {
  horseCounter += 1;
  const id =
    typeof overrides.id === 'string'
      ? overrides.id
      : `00000000-0000-4000-8000-${String(horseCounter).padStart(12, '0')}`;
  return {
    id,
    name: 'Poppy',
    profile: {
      favouriteFood: 'Oats',
      physical: { height: 198.99, weight: 450 },
    },
    ...overrides,
  };
}

export function makeHorses(n: number): Horse[] {
  return Array.from({ length: n }, (_, index) =>
    makeHorse({
      id: `00000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
      name: `Horse ${index + 1}`,
    }),
  );
}

export function mockApi(seed: Horse[] = makeHorses(3)): MockApi {
  const db = seed.map((horse) => structuredClone(horse));
  const calls: MockCall[] = [];

  server.use(
    http.get(`${BASE}/horse`, () => {
      calls.push({ method: 'GET', path: '/horse', body: undefined });
      return HttpResponse.json(db.map(nullServerHorse));
    }),
    http.get(`${BASE}/horse/:id`, ({ params }) => {
      const id = String(params.id);
      calls.push({ method: 'GET', path: `/horse/${id}`, body: undefined });
      if (!GUID.test(id)) {
        return HttpResponse.json(
          {
            title: 'Invalid id',
            errors: { id: ['Id must be a GUID'] },
          },
          { status: 400, headers: { 'Content-Type': 'application/problem+json' } },
        );
      }
      const horse = db.find((item) => item.id === id);
      if (!horse) return HttpResponse.json({ title: 'Not found' }, { status: 404 });
      return HttpResponse.json(nullServerHorse(horse));
    }),
    http.put(`${BASE}/horse`, async ({ request }) => {
      let body: unknown;
      try {
        body = await request.json();
      } catch {
        return HttpResponse.text('Malformed JSON', { status: 400 });
      }
      calls.push({ method: 'PUT', path: '/horse', body });
      if (
        typeof body !== 'object' ||
        body === null ||
        !('name' in body) ||
        typeof body.name !== 'string' ||
        body.name.trim() === ''
      ) {
        return HttpResponse.text('Must provide a name', {
          status: 400,
          headers: { 'Content-Type': 'text/plain' },
        });
      }

      const id = crypto.randomUUID();
      const record: Horse = { id, name: body.name.trim() };
      if ('profile' in body && typeof body.profile === 'object' && body.profile !== null) {
        const profile = body.profile as Record<string, unknown>;
        record.profile = {};
        if (typeof profile.favouriteFood === 'string') {
          record.profile.favouriteFood = profile.favouriteFood;
        }
        if (
          'physical' in profile &&
          typeof profile.physical === 'object' &&
          profile.physical !== null
        ) {
          const physical = profile.physical as Record<string, unknown>;
          record.profile.physical = {};
          if (typeof physical.height === 'number') record.profile.physical.height = physical.height;
          if (typeof physical.weight === 'number') record.profile.physical.weight = physical.weight;
        }
      }
      db.push(record);
      return HttpResponse.json(id);
    }),
    http.put(`${BASE}/horse/:id`, async ({ params, request }) => {
      const id = String(params.id);
      let body: unknown;
      try {
        body = await request.json();
      } catch {
        return HttpResponse.json(
          { title: 'Malformed JSON', errors: { body: ['Malformed JSON'] } },
          { status: 400, headers: { 'Content-Type': 'application/problem+json' } },
        );
      }
      calls.push({ method: 'PUT', path: `/horse/${id}`, body });
      if (!GUID.test(id)) {
        return HttpResponse.json(
          { title: 'Invalid id', errors: { id: ['Id must be a GUID'] } },
          { status: 400, headers: { 'Content-Type': 'application/problem+json' } },
        );
      }
      if (!db.some((horse) => horse.id === id)) {
        return HttpResponse.json({ title: 'Not found' }, { status: 404 });
      }
      if (
        typeof body !== 'object' ||
        body === null ||
        !('name' in body) ||
        typeof body.name !== 'string' ||
        body.name.trim() === ''
      ) {
        return HttpResponse.text('Must provide a name', {
          status: 400,
          headers: { 'Content-Type': 'text/plain' },
        });
      }

      const replacement: Horse = { id, name: body.name.trim() };
      if ('profile' in body && typeof body.profile === 'object' && body.profile !== null) {
        const profile = body.profile as Record<string, unknown>;
        replacement.profile = {};
        if (typeof profile.favouriteFood === 'string') {
          replacement.profile.favouriteFood = profile.favouriteFood;
        }
        if (
          'physical' in profile &&
          typeof profile.physical === 'object' &&
          profile.physical !== null
        ) {
          const physical = profile.physical as Record<string, unknown>;
          replacement.profile.physical = {};
          if (typeof physical.height === 'number') replacement.profile.physical.height = physical.height;
          if (typeof physical.weight === 'number') replacement.profile.physical.weight = physical.weight;
        }
      }
      const index = db.findIndex((horse) => horse.id === id);
      db[index] = replacement;
      return HttpResponse.json(nullServerHorse(replacement));
    }),
  );

  return { db, calls };
}
