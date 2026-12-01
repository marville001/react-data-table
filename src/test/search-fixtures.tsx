import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { vi } from "vitest";
import type { FetchParams, Page } from "../data/index.ts";

export type Order = {
  id: string;
  reference: string;
  customer: string;
  status: "OPEN" | "DELIVERED";
  amountMinor: number;
};

export type OrderFilters = { search?: string; status?: Order["status"] };

/** `count` orders: ORD-001 … with alternating status. */
export function makeOrders(count: number): Order[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `o${i + 1}`,
    reference: `ORD-${String(i + 1).padStart(3, "0")}`,
    customer: `Customer ${i + 1}`,
    status: i % 2 === 0 ? "OPEN" : "DELIVERED",
    amountMinor: (i + 1) * 1000,
  }));
}

/** A fetchFnc over in-memory orders that filters, sorts and pages like the
 *  API. Without `sortBy` the order is as given. */
export function makeOrdersFetch(orders: Order[]) {
  return vi.fn(
    async ({
      page,
      limit,
      filters,
      sortBy,
      sortOrder,
    }: FetchParams<OrderFilters>): Promise<Page<Order>> => {
      const matching = orders.filter(
        (o) =>
          (!filters.status || o.status === filters.status) &&
          (!filters.search ||
            o.customer.toLowerCase().includes(filters.search.toLowerCase())),
      );
      if (sortBy) {
        const key = sortBy as keyof Order;
        const dir = sortOrder === "DESC" ? -1 : 1;
        matching.sort((a, b) =>
          a[key] < b[key] ? -dir : a[key] > b[key] ? dir : 0,
        );
      }
      return {
        data: matching.slice((page - 1) * limit, page * limit),
        meta: {
          page,
          limit,
          total: matching.length,
          totalPages: Math.ceil(matching.length / limit),
        },
      };
    },
  );
}

/** Wrapper with a fresh, retry-free QueryClient per test. */
export function createWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
  };
}
