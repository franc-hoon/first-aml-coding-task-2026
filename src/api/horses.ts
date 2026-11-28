import type { Horse } from './schemas';
import { parseCreatedId, parseHorse, parseHorses } from './schemas';
import { request } from './http';

const BASE = import.meta.env.VITE_API_BASE_URL ?? '/api';

export type HorsePayload = Omit<Horse, 'id'>;

export async function fetchHorses(
  signal?: AbortSignal,
  timeoutMs?: number,
) {
  const raw = await request<unknown>(`${BASE}/horse`, { signal, timeoutMs });
  return parseHorses(raw);
}

export async function createHorse(payload: HorsePayload): Promise<Horse> {
  const raw = await request<unknown>(`${BASE}/horse`, {
    method: 'PUT',
    body: payload,
  });
  const id = parseCreatedId(raw);
  const normalised = parseHorse({ id, ...payload });
  return normalised ?? { id };
}

export async function updateHorse(id: string, payload: HorsePayload): Promise<Horse> {
  const raw = await request<unknown>(`${BASE}/horse/${id}`, {
    method: 'PUT',
    body: payload,
  });
  return parseHorse(raw) ?? { id, ...payload };
}
