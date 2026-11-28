export function isBlank(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  if (typeof value === 'string') return value.trim() === '';
  if (typeof value === 'number') return !Number.isFinite(value);
  return false;
}

export function display(value: unknown): string {
  return isBlank(value) ? '-' : String(value);
}

export function formatNumber(value: unknown): string {
  if (isBlank(value)) return '-';
  if (typeof value !== 'number') return String(value);
  return new Intl.NumberFormat('en-NZ', { maximumFractionDigits: 2 }).format(value);
}
