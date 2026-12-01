import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  createWrapper,
  makeOrders,
  makeOrdersFetch,
  type Order,
  type OrderFilters,
} from "../../test/search-fixtures.tsx";
import { getNextPageParam, useInfiniteSearch } from "./use-infinite-search.ts";

const orders = makeOrders(45);

function setup() {
  const fetchFnc = makeOrdersFetch(orders);
  const hook = renderHook(
    () =>
      useInfiniteSearch<Order, OrderFilters, keyof Order>({
        queryKey: ["orders", "infinite"],
        fetchFnc,
        filterName: "search",
        limit: 20,
        debounceMs: 0,
      }),
    { wrapper: createWrapper() },
  );
  return { ...hook, fetchFnc };
}

describe("getNextPageParam", () => {
  it("returns the next page until the last", () => {
    const meta = { limit: 20, total: 45, totalPages: 3 };
    expect(getNextPageParam({ data: [], meta: { ...meta, page: 1 } })).toBe(2);
    expect(
      getNextPageParam({ data: [], meta: { ...meta, page: 3 } }),
    ).toBeUndefined();
    expect(
      getNextPageParam({
        data: [],
        meta: { page: 1, limit: 20, total: 0, totalPages: 0 },
      }),
    ).toBeUndefined();
  });
});

describe("useInfiniteSearch", () => {
  it("appends pages until there are none left", async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.items).toHaveLength(20));
    expect(result.current.total).toBe(45);
    expect(result.current.hasNextPage).toBe(true);

    act(() => result.current.fetchNextPage());
    await waitFor(() => expect(result.current.items).toHaveLength(40));
    act(() => result.current.fetchNextPage());
    await waitFor(() => expect(result.current.items).toHaveLength(45));

    expect(result.current.hasNextPage).toBe(false);
    expect(result.current.items.map((o) => o.reference).slice(18, 22)).toEqual([
      "ORD-019",
      "ORD-020",
      "ORD-021",
      "ORD-022",
    ]);
  });

  it("starts again from page 1 when filters change", async () => {
    const { result, fetchFnc } = setup();
    await waitFor(() => expect(result.current.items).toHaveLength(20));
    act(() => result.current.fetchNextPage());
    await waitFor(() => expect(result.current.items).toHaveLength(40));

    act(() => result.current.setFilter("status", "OPEN"));
    await waitFor(() => expect(result.current.total).toBe(23));
    expect(result.current.items).toHaveLength(20);
    expect(result.current.items.every((o) => o.status === "OPEN")).toBe(true);
    expect(fetchFnc).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 1, filters: { status: "OPEN" } }),
    );
  });

  it("starts again from page 1 in the API's order when the sort changes", async () => {
    const { result, fetchFnc } = setup();
    await waitFor(() => expect(result.current.items).toHaveLength(20));
    act(() => result.current.fetchNextPage());
    await waitFor(() => expect(result.current.items).toHaveLength(40));

    act(() => result.current.setSort([{ id: "amountMinor", desc: true }]));
    await waitFor(() => expect(result.current.items[0]?.id).toBe("o45"));
    expect(result.current.items).toHaveLength(20);
    expect(fetchFnc).toHaveBeenLastCalledWith(
      expect.objectContaining({
        page: 1,
        sortBy: "amountMinor",
        sortOrder: "DESC",
      }),
    );

    // The next page continues the server's order.
    act(() => result.current.fetchNextPage());
    await waitFor(() => expect(result.current.items).toHaveLength(40));
    expect(result.current.items[20]?.id).toBe("o25");
  });
});

describe("useInfiniteSearch with requireSearch", () => {
  // A search screen shows a prompt before anything is typed. Without the
  // flag, the first keystroke would fetch the whole list while the term
  // waits out the debounce.
  it("fetches nothing until the debounced term arrives", async () => {
    const fetchFnc = makeOrdersFetch(orders);
    const { result } = renderHook(
      () =>
        useInfiniteSearch<Order, OrderFilters, keyof Order>({
          queryKey: ["orders", "required"],
          fetchFnc,
          filterName: "search",
          requireSearch: true,
          debounceMs: 50,
        }),
      { wrapper: createWrapper() },
    );
    await new Promise((resolve) => setTimeout(resolve, 80));
    expect(fetchFnc).not.toHaveBeenCalled();

    act(() => result.current.setSearch("ORD-01"));
    // Typed, but still inside the debounce.
    expect(fetchFnc).not.toHaveBeenCalled();
    await waitFor(() => expect(fetchFnc).toHaveBeenCalled());
    expect(
      fetchFnc.mock.calls.every(
        ([params]) => params.filters.search === "ORD-01",
      ),
    ).toBe(true);
  });
});
