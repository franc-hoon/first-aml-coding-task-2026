import type { Profile } from '../api/schemas';

export const PONY_MAX_HEIGHT_CM = 148;

export type EquineType = 'horse' | 'pony' | 'unknown';

export function classify(profile?: Profile | null): EquineType {
  const height = profile?.physical?.height;

  if (typeof height !== 'number' || !Number.isFinite(height) || height <= 0) {
    return 'unknown';
  }

  return height <= PONY_MAX_HEIGHT_CM ? 'pony' : 'horse';
}

export function typeLabel(type: EquineType): string | undefined {
  if (type === 'horse') return 'Horse';
  if (type === 'pony') return 'Pony';
  return undefined;
}
