"use client";

import {
  keepPreviousData,
  useInfiniteQuery,
  type InfiniteData,
} from "@tanstack/react-query";
import { useMemo } from "react";
import type {
  Filters,
  Page,
  PageMeta,
  SearchControls,
  SearchOptions,
  SearchStatus,
} from "./types.ts";
import { useSearchState } from "./use-search-state.ts";

export type UseInfiniteSearchResult<
  TItem,
  TFilters extends Filters,
> = SearchControls<TFilters> &
  SearchStatus & {
    mode: "infinite";
    /** Every loaded row, in page order. */
    items: TItem[];
    /** Rows matching the filters on the server, loaded or not. */
    total: number;
    /** Meta of the last page loaded. */
    meta: PageMeta | undefined;
    hasNextPage: boolean;
    isFetchingNextPage: boolean;
    fetchNextPage: () => void;
  };

const NO_ITEMS: never[] = [];

/** Next page number, or undefined when the last page is loaded. */
export function getNextPageParam<TItem>(lastPage: Page<TItem>) {
  const { page, totalPages } = lastPage.meta;
  return page < totalPages ? page + 1 : undefined;
}

/**
 * Infinite-scroll search over a paginated API list: each `fetchNextPage`
 * appends the next page. Changing filters, search or sort starts again from
 * page 1, keeping the old rows on screen until the new ones arrive. Sorting
 * happens on the API (see `SortMode`).
 *
 * @example
 * const orders = useInfiniteSearch<Order, OrderFilters, OrderSortField>({
 *   queryKey: ["orders"],
 *   filterName: "search",
 *   initialFilters: { status: "OPEN" },
 *   fetchFnc: ({ page, limit, filters, sortBy, sortOrder, signal }) =>
 *     fetchGraphQL(
 *       OrdersDocument,
 *       { page, limit, ...filters, sortBy, sortOrder },
 *       { signal },
 *     ).then((r) => r.orders),
 * });
 */
export function useInfiniteSearch<
  TItem,
  TFilters extends Filters = Filters,
  TSortBy extends string = string,
>(
  options: SearchOptions<TItem, TFilters, TSortBy>,
): UseInfiniteSearchResult<TItem, TFilters> {
  const { controls, sortParams, requestKey, hasSearchTerm } = useSearchState<
    TItem,
    TFilters,
    TSortBy
  >(options);

  const query = useInfiniteQuery<
    Page<TItem>,
    Error,
    InfiniteData<Page<TItem>, number>,
    readonly unknown[],
    number
  >({
    queryKey: [...options.queryKey, requestKey],
    queryFn: ({ pageParam, signal }) =>
      options.fetchFnc({
        page: pageParam,
        limit: controls.limit,
        filters: controls.filters,
        ...sortParams,
        signal,
      }),
    initialPageParam: 1,
    getNextPageParam,
    enabled:
      (options.enabled ?? true) && (!options.requireSearch || hasSearchTerm),
    placeholderData: keepPreviousData,
    staleTime: options.staleTime,
  });

  const pages = query.data?.pages;
  const items = useMemo(
    () => (pages ? pages.flatMap((p) => p.data) : NO_ITEMS),
    [pages],
  );
  const meta = pages?.at(-1)?.meta;

  return {
    ...controls,
    mode: "infinite",
    items,
    total: meta?.total ?? 0,
    meta,
    hasNextPage: query.hasNextPage,
    isFetchingNextPage: query.isFetchingNextPage,
    fetchNextPage: () => {
      // One request at a time; the sentinel can fire repeatedly.
      if (query.hasNextPage && !query.isFetching) void query.fetchNextPage();
    },
    isLoading: query.isPending && query.fetchStatus !== "idle",
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refetch: () => void query.refetch(),
  };
}
