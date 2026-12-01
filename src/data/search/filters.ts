import type { Filters } from "./types.ts";

const isEmpty = (value: unknown) =>
  value === undefined ||
  value === null ||
  (typeof value === "string" && value.trim() === "") ||
  (Array.isArray(value) && value.length === 0);

/**
 * Drops empty filters and sorts keys, so `{ a: 1, b: "" }` and `{ a: 1 }`
 * make the same query key and the API never gets empty arguments.
 */
export function cleanFilters<TFilters extends Filters>(
  filters: Partial<TFilters>,
): Partial<TFilters> {
  return Object.fromEntries(
    Object.entries(filters)
      .filter(([, value]) => !isEmpty(value))
      .sort(([a], [b]) => a.localeCompare(b)),
  ) as Partial<TFilters>;
}
