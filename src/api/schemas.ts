import { z } from 'zod';
import { ApiError } from './http';

function blankToUndefined(value: unknown): unknown {
  if (value === null) return undefined;
  if (typeof value === 'string') {
    return value.trim() === '' ? undefined : value;
  }
  if (typeof value === 'number' && !Number.isFinite(value)) return undefined;
  return value;
}

const OptionalString = z.preprocess(
  blankToUndefined,
  z.string().optional().catch(undefined),
);
const OptionalNumber = z.preprocess(
  blankToUndefined,
  z.number().optional().catch(undefined),
);

export const PhysicalSchema = z.looseObject({
  height: OptionalNumber,
  weight: OptionalNumber,
});

export const ProfileSchema = z.looseObject({
  favouriteFood: OptionalString,
  physical: z.preprocess(blankToUndefined, PhysicalSchema.nullish()),
});

export const HorseSchema = z.looseObject({
  id: z.string().trim().min(1),
  name: OptionalString,
  profile: z.preprocess(blankToUndefined, ProfileSchema.nullish()),
});

export interface Physical {
  height?: number;
  weight?: number;
  [key: string]: unknown;
}

export interface Profile {
  favouriteFood?: string;
  physical?: Physical;
  [key: string]: unknown;
}

export interface Horse {
  id: string;
  name?: string;
  profile?: Profile;
  [key: string]: unknown;
}

export function parseHorse(raw: unknown): Horse | null {
  const result = HorseSchema.safeParse(raw);
  if (!result.success) return null;
  return result.data as Horse;
}

export function parseHorses(raw: unknown): { horses: Horse[]; skipped: number } {
  if (!Array.isArray(raw)) {
    throw new ApiError('parse', 'The server returned invalid data.');
  }

  let skipped = 0;
  const horses: Horse[] = [];
  for (const item of raw) {
    const horse = parseHorse(item);
    if (horse) horses.push(horse);
    else skipped += 1;
  }
  return { horses, skipped };
}

export function parseCreatedId(raw: unknown): string {
  if (typeof raw === 'string' && raw.trim()) return raw;
  if (
    typeof raw === 'object' &&
    raw !== null &&
    'id' in raw &&
    typeof raw.id === 'string' &&
    raw.id.trim()
  ) {
    return raw.id;
  }
  throw new ApiError('parse', 'The server returned invalid data.');
}
