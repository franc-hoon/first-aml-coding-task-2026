import { z } from 'zod';
import type { Horse } from '../../api/schemas';
import { isBlank } from '../../domain/format';
import { normaliseFood } from '../../domain/foods';

export interface HorseFormInput {
  name: string;
  favouriteFood: string;
  height: string;
  weight: string;
}

export interface HorseFormValues {
  name: string;
  favouriteFood?: string;
  height?: number;
  weight?: number;
}

function optionalNumber(
  value: string,
  ctx: z.RefinementCtx,
  bounds: { min: number; max: number; unit: string },
): number | undefined {
  if (value.trim() === '') {
    ctx.addIssue({
      code: 'custom',
      message: bounds.unit === 'cm' ? 'Enter a height' : 'Enter a weight',
    });
    return undefined;
  }

  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    ctx.addIssue({
      code: 'custom',
      message:
        bounds.unit === 'cm'
          ? 'Height must be a number'
          : 'Weight must be a number',
    });
    return undefined;
  }

  if (parsed < bounds.min || parsed > bounds.max) {
    ctx.addIssue({
      code: 'custom',
      message:
        bounds.unit === 'cm'
          ? 'Height must be between 30 and 250 cm'
          : 'Weight must be between 10 and 2000 kg',
    });
  }

  return parsed;
}

export const horseFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Enter a name')
    .max(60, 'Name must be 60 characters or fewer'),
  favouriteFood: z
    .string()
    .transform(normaliseFood)
    .pipe(
      z
        .string()
        .max(60, 'Favourite food must be 60 characters or fewer'),
    )
    .transform((value) => (value === '' ? undefined : value)),
  height: z.string().transform((value, ctx) =>
    optionalNumber(value, ctx, { min: 30, max: 250, unit: 'cm' }),
  ),
  weight: z.string().transform((value, ctx) =>
    optionalNumber(value, ctx, { min: 10, max: 2000, unit: 'kg' }),
  ),
});

export const formSchema = horseFormSchema;

export function toFormInput(horse?: Horse): HorseFormInput {
  const height = horse?.profile?.physical?.height;
  const weight = horse?.profile?.physical?.weight;

  return {
    name: typeof horse?.name === 'string' ? horse.name : '',
    favouriteFood:
      typeof horse?.profile?.favouriteFood === 'string'
        ? horse.profile.favouriteFood
        : '',
    height:
      typeof height === 'number' && !isBlank(height) ? String(height) : '',
    weight:
      typeof weight === 'number' && !isBlank(weight) ? String(weight) : '',
  };
}
