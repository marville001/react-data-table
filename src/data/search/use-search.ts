"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import type {
  Filters,
  Page,
  PageMeta,
  SearchControls,
  SearchOptions,
  SearchStatus,
} from "./types.ts";
import { useSearchState } from "./use-search-state.ts";

export type UseSearchResult<
  TItem,
  TFilters extends Filters,
> = SearchControls<TFilters> &
  SearchStatus & {
    mode: "paged";
    /** Rows on the current page. */
    items: TItem[];
    meta: PageMeta | undefined;
    page: number;
    pageCount: number;
    setPage: (page: number) => void;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
    nextPage: () => void;
    previousPage: () => void;
    setLimit: (limit: number) => void;
  };

const NO_ITEMS: never[] = [];

/**
 * Page-by-page search over a paginated API list. Changing filters, search,
 * sort or page size goes back to page 1. While a new page loads, the
 * previous one stays on screen. Sorting happens on the API (see `SortMode`).
 *
 * @example
 * const products = useSearch<ProductRow, ProductFilters, ProductSortField>({
 *   queryKey: ["products"],
 *   filterName: "search",
 *   fetchFnc: ({ page, limit, filters, sortBy, sortOrder, signal }) =>
 *     fetchGraphQL(
 *       ProductsDocument,
 *       { page, limit, ...filters, sortBy, sortOrder },
 *       { signal },
 *     ).then((r) => r.products),
 * });
 */
export function useSearch<
  TItem,
  TFilters extends Filters = Filters,
  TSortBy extends string = string,
>(
  options: SearchOptions<TItem, TFilters, TSortBy>,
): UseSearchResult<TItem, TFilters> {
  const [limit, setLimitState] = useState(options.limit);
  const { controls, sortParams, requestKey, hasSearchTerm } = useSearchState<
    TItem,
    TFilters,
    TSortBy
  >({ ...options, limit });

  // The page belongs to one set of filters: new filters start at page 1
  // without an effect or an extra render.
  const pageScope = JSON.stringify(requestKey);
  const [pageState, setPageState] = useState({ scope: pageScope, page: 1 });
  const page = pageState.scope === pageScope ? pageState.page : 1;

  const query = useQuery<Page<TItem>>({
    queryKey: [...options.queryKey, requestKey, page],
    queryFn: ({ signal }) =>
      options.fetchFnc({
        page,
        limit: controls.limit,
        filters: controls.filters,
        ...sortParams,
        signal,
      }),
    enabled:
      (options.enabled ?? true) && (!options.requireSearch || hasSearchTerm),
    placeholderData: keepPreviousData,
    staleTime: options.staleTime,
  });

  const meta = query.data?.meta;
  const pageCount = meta?.totalPages ?? 0;

  const setPage = useCallback(
    (next: number) =>
      setPageState({ scope: pageScope, page: Math.max(1, next) }),
    [pageScope],
  );

  return {
    ...controls,
    mode: "paged",
    items: query.data?.data ?? NO_ITEMS,
    meta,
    page,
    pageCount,
    setPage,
    hasNextPage: page < pageCount,
    hasPreviousPage: page > 1,
    nextPage: () => page < pageCount && setPage(page + 1),
    previousPage: () => page > 1 && setPage(page - 1),
    setLimit: setLimitState,
    isLoading: query.isPending && query.fetchStatus !== "idle",
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refetch: () => void query.refetch(),
  };
}
