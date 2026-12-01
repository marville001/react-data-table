import { useCallback, useMemo, useState } from "react";
import { useDebouncedValue } from "../use-debounced-value.ts";
import { cleanFilters } from "./filters.ts";
import type {
  FetchParams,
  Filters,
  SearchControls,
  SearchOptions,
  SortRule,
} from "./types.ts";

const DEFAULT_LIMIT = 20;
const DEFAULT_DEBOUNCE_MS = 300;
const NO_SORT: SortRule[] = [];

/** The sort part of `fetchFnc`'s params: the first rule as the API's
 *  `sortBy` / `sortOrder`, plus every rule as `sort`. */
export function toSortParams<TSortBy extends string>(
  sort: SortRule[],
): Pick<FetchParams<Filters, TSortBy>, "sort" | "sortBy" | "sortOrder"> {
  const [first] = sort;
  return first
    ? {
        sort,
        // The table only offers columns the caller marked sortable.
        sortBy: first.id as TSortBy,
        sortOrder: first.desc ? "DESC" : "ASC",
      }
    : { sort };
}

/**
 * Filter, search and sort state behind useSearch and useInfiniteSearch.
 * Returns the controls plus `requestKey`, the part of the query key that
 * changes what the API returns.
 */
export function useSearchState<
  TItem,
  TFilters extends Filters,
  TSortBy extends string = string,
>(options: SearchOptions<TItem, TFilters, TSortBy>) {
  const {
    filterName,
    limit = DEFAULT_LIMIT,
    sortMode = "server",
    debounceMs = DEFAULT_DEBOUNCE_MS,
    minSearchLength = 0,
  } = options;

  // Read once: an inline object prop must not reset state on every render.
  const [initialFilters] = useState<Partial<TFilters>>(
    () => options.initialFilters ?? {},
  );
  const initialSearch = filterName
    ? String(initialFilters[filterName] ?? "")
    : "";

  const [filterState, setFilterState] = useState<Partial<TFilters>>(() => {
    const { [filterName ?? ""]: _search, ...rest } = initialFilters;
    return rest as Partial<TFilters>;
  });
  const [search, setSearch] = useState(initialSearch);
  const [sort, setSort] = useState<SortRule[]>(
    () => options.initialSort ?? NO_SORT,
  );

  const debouncedSearch = useDebouncedValue(search, debounceMs);
  const term = debouncedSearch.trim();

  const filters = useMemo(
    () =>
      cleanFilters<TFilters>(
        filterName
          ? {
              ...filterState,
              [filterName]: term.length >= minSearchLength ? term : undefined,
            }
          : filterState,
      ),
    [filterState, filterName, term, minSearchLength],
  );

  const setFilter = useCallback(
    <K extends keyof TFilters>(name: K, value: TFilters[K] | undefined) => {
      // The search filter is owned by the search box.
      if (name === filterName) {
        setSearch(value == null ? "" : String(value));
        return;
      }
      setFilterState((current) => ({ ...current, [name]: value }));
    },
    [filterName],
  );

  const setFilters = useCallback<SearchControls<TFilters>["setFilters"]>(
    (next) => {
      // Updaters see the search box as typed, not the debounced term.
      const current = filterName
        ? ({ ...filterState, [filterName]: search } as Partial<TFilters>)
        : filterState;
      const resolved = typeof next === "function" ? next(current) : next;
      if (filterName && filterName in resolved) {
        const { [filterName]: value, ...rest } = resolved;
        setSearch(value == null ? "" : String(value));
        setFilterState(rest as Partial<TFilters>);
        return;
      }
      setFilterState(resolved);
    },
    [filterName, filterState, search],
  );

  const resetFilters = useCallback(() => {
    const { [filterName ?? ""]: _search, ...rest } = initialFilters;
    setFilterState(rest as Partial<TFilters>);
    setSearch(initialSearch);
  }, [filterName, initialFilters, initialSearch]);

  const isFiltered = useMemo(
    () =>
      JSON.stringify(filters) !==
      JSON.stringify(cleanFilters<TFilters>(initialFilters)),
    [filters, initialFilters],
  );

  // Client sorting never refetches, so it stays out of the request.
  const requestSort = sortMode === "server" ? sort : NO_SORT;
  const sortParams = useMemo(
    () => toSortParams<TSortBy>(requestSort),
    [requestSort],
  );

  const controls: SearchControls<TFilters> = {
    filters,
    setFilter,
    setFilters,
    resetFilters,
    search,
    setSearch,
    sort,
    setSort,
    sortMode,
    limit,
    isFiltered,
  };

  // The debounced term the request carries: what `requireSearch` waits for.
  const hasSearchTerm = filterName ? filters[filterName] !== undefined : false;

  return {
    hasSearchTerm,
    controls,
    sortParams,
    requestKey: { filters, sort: requestSort, limit },
  };
}
