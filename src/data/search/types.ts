import type { QueryKey } from "@tanstack/react-query";

/** `meta` on every paginated API list. */
export type PageMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

/** One page as the API returns it: `Paginated*` types are `{ data, meta }`. */
export type Page<TItem> = {
  data: TItem[];
  meta: PageMeta;
};

/** One sort rule. Same shape as TanStack Table's sorting state. */
export type SortRule = { id: string; desc: boolean };

/** Direction as the API takes it (`sortOrder`). */
export type SortOrder = "ASC" | "DESC";

export type Filters = Record<string, unknown>;

/**
 * What `fetchFnc` receives. Pass `signal` on so stale requests are cancelled,
 * and `sortBy` / `sortOrder` straight to the API's list arguments.
 */
export type FetchParams<
  TFilters extends Filters,
  TSortBy extends string = string,
> = {
  page: number;
  limit: number;
  /** Current filters with empty values ("" / null / undefined) removed. */
  filters: Partial<TFilters>;
  /** The sorted column's id, e.g. "createdAt". Undefined when nothing is
   *  sorted, so the API uses its default order. Server mode only. */
  sortBy?: TSortBy;
  /** Direction of `sortBy`. Undefined with it. */
  sortOrder?: SortOrder;
  /** Every sort rule, for APIs that take more than one. Server mode only;
   *  client sorting never refetches. */
  sort: SortRule[];
  signal: AbortSignal;
};

export type FetchFnc<
  TItem,
  TFilters extends Filters,
  TSortBy extends string = string,
> = (params: FetchParams<TFilters, TSortBy>) => Promise<Page<TItem>>;

/**
 * Where sorting happens.
 * - "server" (default): sorting a column refetches from page 1 with
 *   `sortBy` / `sortOrder`, and the table shows rows in the order the API
 *   returns. Every paginated API list takes these arguments, and sorting
 *   only the loaded rows would be wrong once there is more than one page.
 *   Mark a column `sortable` only if the list's sort field enum has its id.
 * - "client": the table sorts the rows already loaded, without refetching.
 *   For small lists that arrive in one page.
 */
export type SortMode = "client" | "server";

export type SearchOptions<
  TItem,
  TFilters extends Filters,
  TSortBy extends string = string,
> = {
  /** Base key for the cache, e.g. ["products"]. Filters, sort and limit are
   *  appended, so don't add them yourself. */
  queryKey: QueryKey;
  fetchFnc: FetchFnc<TItem, TFilters, TSortBy>;
  /** The filter the search box writes to (debounced), e.g. "search". */
  filterName?: keyof TFilters & string;
  initialFilters?: Partial<TFilters>;
  /** Defaults to true. False holds the request, e.g. until a parent id loads. */
  enabled?: boolean;
  /** Holds the request until the search filter has a term (after the
   *  debounce and `minSearchLength`), for a search screen that shows
   *  nothing, rather than the whole list, before anything is typed. */
  requireSearch?: boolean;
  /** Page size. Defaults to 20. */
  limit?: number;
  /** Defaults to "server". */
  sortMode?: SortMode;
  /** Shown as the active sort before anyone clicks a header. Leave it out to
   *  get the API's default order. */
  initialSort?: SortRule[];
  /** Delay before typing updates the search filter. Defaults to 300 ms. */
  debounceMs?: number;
  /** Shorter search terms are ignored, e.g. 2 for auto-suggest. */
  minSearchLength?: number;
  /** Overrides the query client default (60 s). */
  staleTime?: number;
};

/** Filter, search and sort controls shared by useSearch and useInfiniteSearch. */
export type SearchControls<TFilters extends Filters> = {
  /** Filters sent to the API, search term included, empties removed. */
  filters: Partial<TFilters>;
  setFilter: <K extends keyof TFilters>(
    name: K,
    value: TFilters[K] | undefined,
  ) => void;
  setFilters: (
    next:
      Partial<TFilters> | ((current: Partial<TFilters>) => Partial<TFilters>),
  ) => void;
  /** Back to `initialFilters`, and clears the search box. */
  resetFilters: () => void;
  /** What's typed in the search box, before debouncing. */
  search: string;
  setSearch: (term: string) => void;
  sort: SortRule[];
  setSort: (next: SortRule[] | ((current: SortRule[]) => SortRule[])) => void;
  sortMode: SortMode;
  limit: number;
  /** True when filters or search differ from `initialFilters`. */
  isFiltered: boolean;
};

/** Request status shared by both hooks. */
export type SearchStatus = {
  /** First load with nothing to show yet. */
  isLoading: boolean;
  /** Any request in flight, including background refreshes. */
  isFetching: boolean;
  isError: boolean;
  error: Error | null;
  refetch: () => void;
};
