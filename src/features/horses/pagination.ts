export function lastPageIndex(count: number, rowsPerPage: number): number {
  if (count <= 0 || rowsPerPage <= 0) return 0;
  return Math.ceil(count / rowsPerPage) - 1;
}

export function clampPage(
  page: number,
  count: number,
  rowsPerPage: number,
): number {
  if (count <= 0) return 0;
  return Math.min(Math.max(page, 0), lastPageIndex(count, rowsPerPage));
}
