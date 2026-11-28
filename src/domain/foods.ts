import type { Horse } from '../api/schemas';
import { isBlank } from './format';

export function normaliseFood(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}

export function foodKey(value: string): string {
  return normaliseFood(value).toLocaleLowerCase();
}

export function buildFoodOptions(horses: Horse[]): string[] {
  const canonicalByKey = new Map<string, string>();

  for (const horse of horses) {
    const food = horse.profile?.favouriteFood;
    if (isBlank(food) || typeof food !== 'string') continue;

    const key = foodKey(food);
    if (!key) continue;
    if (!canonicalByKey.has(key)) {
      canonicalByKey.set(key, normaliseFood(food));
    }
  }

  return [...canonicalByKey.values()].sort((left, right) =>
    left.localeCompare(right),
  );
}

export function resolveFood(
  typed: string,
  options: string[],
): string | undefined {
  const normalised = normaliseFood(typed);
  if (!normalised) return undefined;

  const key = foodKey(normalised);
  return (
    options.find((option) => foodKey(option) === key) ?? normalised
  );
}
