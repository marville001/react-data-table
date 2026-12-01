/**
 * Data fetching independent of any UI library:
 * the query client factory, paged and infinite search hooks, and small
 * hooks they rely on. Render results with a DataTableAdapter
 * or your own components.
 */
export {
  createQueryClient,
  type CreateQueryClientOptions,
} from "./query-client.ts";
export { useSearch, type UseSearchResult } from "./search/use-search.ts";
export {
  getNextPageParam,
  useInfiniteSearch,
  type UseInfiniteSearchResult,
} from "./search/use-infinite-search.ts";
export { cleanFilters } from "./search/filters.ts";
export type {
  FetchFnc,
  FetchParams,
  Filters,
  Page,
  PageMeta,
  SearchControls,
  SearchOptions,
  SearchStatus,
  SortMode,
  SortOrder,
  SortRule,
} from "./search/types.ts";
export { useDebouncedValue } from "./use-debounced-value.ts";
export { useInView } from "./use-in-view.ts";

import type { UseInfiniteSearchResult } from "./search/use-infinite-search.ts";
import type { UseSearchResult } from "./search/use-search.ts";
import type { Filters } from "./search/types.ts";

/** Either hook's result. Every DataTableAdapter accepts both. */
export type SearchSource<TItem, TFilters extends Filters = Filters> =
  UseSearchResult<TItem, TFilters> | UseInfiniteSearchResult<TItem, TFilters>;

/** A source with any filter type, for components that only read rows and
 *  paging (filter setters make specific filter types incompatible). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- any filter type, as the comment above says
export type AnySearchSource<TItem> = SearchSource<TItem, any>;
