import type { Horse, Profile } from '../api/schemas';
import type { HorseFormValues } from '../features/horses/formSchema';

export type { HorseFormValues } from '../features/horses/formSchema';

export type HorsePayload = Omit<Horse, 'id'>;

function blank(value: unknown): unknown {
  if (value === null || value === undefined) return undefined;
  if (typeof value === 'string' && value.trim() === '') return undefined;
  if (typeof value === 'number' && !Number.isFinite(value)) return undefined;
  return value;
}

export function toPayload(
  existing: Horse | undefined,
  form: HorseFormValues,
): HorsePayload {
  const rest: Record<string, unknown> = existing ? { ...existing } : {};
  delete rest.id;
  delete rest.type;
  delete rest.classification;

  const existingProfile = existing?.profile as Profile | undefined;
  const existingPhysical = existingProfile?.physical;

  const profile: Record<string, unknown> = existingProfile ? { ...existingProfile } : {};
  delete profile.type;
  delete profile.classification;
  profile.favouriteFood = blank(form.favouriteFood);

  const physical: Record<string, unknown> = existingPhysical ? { ...existingPhysical } : {};
  delete physical.type;
  delete physical.classification;
  physical.height = blank(form.height);
  physical.weight = blank(form.weight);
  profile.physical = physical;

  return {
    ...rest,
    name: form.name.trim(),
    profile,
  };
}
