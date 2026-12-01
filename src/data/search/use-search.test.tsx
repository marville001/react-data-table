import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  createWrapper,
  makeOrders,
  makeOrdersFetch,
  type Order,
  type OrderFilters,
} from "../../test/search-fixtures.tsx";
import { cleanFilters } from "./filters.ts";
import { useSearch } from "./use-search.ts";

const orders = makeOrders(45);

function setup(
  options: Partial<Parameters<typeof useSearch<Order, OrderFilters>>[0]> = {},
) {
  const fetchFnc = makeOrdersFetch(orders);
  const hook = renderHook(
    () =>
      useSearch<Order, OrderFilters>({
        queryKey: ["orders"],
        fetchFnc,
        filterName: "search",
        limit: 20,
        debounceMs: 0,
        ...options,
      }),
    { wrapper: createWrapper() },
  );
  return { ...hook, fetchFnc };
}

describe("cleanFilters", () => {
  it("drops empty values and sorts keys so equal filters share a key", () => {
    expect(
      cleanFilters({
        b: "x",
        a: 1,
        c: "",
        d: null,
        e: undefined,
        f: [],
        g: "  ",
      }),
    ).toEqual({ a: 1, b: "x" });
    expect(Object.keys(cleanFilters({ z: 1, a: 2 }))).toEqual(["a", "z"]);
  });
});

describe("useSearch", () => {
  it("loads the first page with meta", async () => {
    const { result } = setup();
    expect(result.current.isLoading).toBe(true);
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.items).toHaveLength(20);
    expect(result.current.items[0]?.reference).toBe("ORD-001");
    expect(result.current.meta).toEqual({
      page: 1,
      limit: 20,
      total: 45,
      totalPages: 3,
    });
    expect(result.current.hasPreviousPage).toBe(false);
    expect(result.current.hasNextPage).toBe(true);
  });

  it("moves between pages and stops at the last one", async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.items).toHaveLength(20));

    act(() => result.current.nextPage());
    act(() => result.current.nextPage());
    await waitFor(() => expect(result.current.items).toHaveLength(5));
    expect(result.current.page).toBe(3);
    expect(result.current.hasNextPage).toBe(false);

    act(() => result.current.nextPage());
    expect(result.current.page).toBe(3);
  });

  it("goes back to page 1 when a filter changes, and sends it to fetchFnc", async () => {
    const { result, fetchFnc } = setup();
    await waitFor(() => expect(result.current.items).toHaveLength(20));
    act(() => result.current.setPage(2));
    await waitFor(() => expect(result.current.meta?.page).toBe(2));

    act(() => result.current.setFilter("status", "DELIVERED"));
    expect(result.current.page).toBe(1);
    await waitFor(() => expect(result.current.meta?.total).toBe(22));
    expect(fetchFnc).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 1, filters: { status: "DELIVERED" } }),
    );
    expect(result.current.isFiltered).toBe(true);
  });

  it("writes the search box to filterName and resets with resetFilters", async () => {
    const { result, fetchFnc } = setup({ initialFilters: { status: "OPEN" } });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.isFiltered).toBe(false);

    act(() => result.current.setSearch("Customer 1"));
    expect(result.current.search).toBe("Customer 1");
    await waitFor(() =>
      expect(fetchFnc).toHaveBeenLastCalledWith(
        expect.objectContaining({
          filters: { search: "Customer 1", status: "OPEN" },
        }),
      ),
    );

    act(() => result.current.resetFilters());
    expect(result.current.search).toBe("");
    await waitFor(() =>
      expect(result.current.filters).toEqual({ status: "OPEN" }),
    );
  });

  it("ignores search terms shorter than minSearchLength", async () => {
    const { result } = setup({ minSearchLength: 2 });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    act(() => result.current.setSearch("C"));
    await new Promise((r) => setTimeout(r, 10));
    expect(result.current.filters).toEqual({});
  });

  it("sorts on the server by default, sending sortBy and sortOrder", async () => {
    const { result, fetchFnc } = setup();
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.sortMode).toBe("server");
    // Nothing sorted yet: no sort arguments, so the API's default order.
    expect(fetchFnc.mock.lastCall?.[0]).not.toHaveProperty("sortBy");
    expect(fetchFnc.mock.lastCall?.[0]).not.toHaveProperty("sortOrder");

    act(() => result.current.setPage(2));
    await waitFor(() => expect(result.current.page).toBe(2));
    act(() => result.current.setSort([{ id: "amountMinor", desc: true }]));
    await waitFor(() =>
      expect(fetchFnc).toHaveBeenLastCalledWith(
        expect.objectContaining({
          page: 1,
          sortBy: "amountMinor",
          sortOrder: "DESC",
          sort: [{ id: "amountMinor", desc: true }],
        }),
      ),
    );

    act(() => result.current.setSort([]));
    await waitFor(() =>
      expect(fetchFnc.mock.lastCall?.[0]).toMatchObject({ sort: [] }),
    );
    expect(fetchFnc.mock.lastCall?.[0]).not.toHaveProperty("sortBy");
  });

  it("never refetches on sort in client mode", async () => {
    const { result, fetchFnc } = setup({ sortMode: "client" });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    const calls = fetchFnc.mock.calls.length;
    act(() => result.current.setSort([{ id: "amountMinor", desc: true }]));
    await new Promise((r) => setTimeout(r, 10));
    expect(fetchFnc.mock.calls.length).toBe(calls);
    expect(fetchFnc.mock.lastCall?.[0]).toMatchObject({ sort: [] });
    expect(fetchFnc.mock.lastCall?.[0]).not.toHaveProperty("sortBy");
  });

  it("does not fetch while disabled", async () => {
    const { result, fetchFnc } = setup({ enabled: false });
    await new Promise((r) => setTimeout(r, 10));
    expect(fetchFnc).not.toHaveBeenCalled();
    expect(result.current.isLoading).toBe(false);
  });
});
