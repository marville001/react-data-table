# @marville001/react-data-table

List screens for React on top of TanStack Query:

- **`useSearch` / `useInfiniteSearch`**: paged or infinite lists with filters, a debounced search box and server or client sorting. Changing filters, search or sort goes back to page 1, and stale requests are cancelled.
- **`DataTableAdapter` + `<Column>`**: declare columns as JSX and render them with antd. The core has no UI library, so you can write a renderer for any table component.

```sh
npm i @marville001/react-data-table @tanstack/react-query
npm i antd # only for the antd renderer
```

Peer dependencies: `react >= 18`, `@tanstack/react-query >= 5`, and `antd >= 5` (optional).

## Query client

```tsx
import { QueryClientProvider } from "@tanstack/react-query";
import { createQueryClient } from "@marville001/react-data-table";

const queryClient = createQueryClient({
  staleTime: 60_000,
  isRetryable: (error) => !(error instanceof ValidationError),
});
```

Defaults: 60 s fresh, 30 min cache, 2 retries, no refetch on window focus, no mutation retries.

## Fetching a list

Your `fetchFnc` receives `{ page, limit, filters, sortBy, sortOrder, sort, signal }` and returns `{ data, meta: { page, limit, total, totalPages } }`.

```tsx
import { useSearch } from "@marville001/react-data-table";

type Order = { id: string; reference: string; customer: { name: string }; status: string; createdAt: string };
type OrderFilters = { search?: string; status?: string };

const orders = useSearch<Order, OrderFilters>({
  queryKey: ["orders"],
  filterName: "search", // the filter the search box writes to (debounced)
  fetchFnc: ({ page, limit, filters, sortBy, sortOrder, signal }) =>
    api.get("/orders", { params: { page, limit, ...filters, sortBy, sortOrder }, signal }),
});

<input value={orders.search} onChange={(e) => orders.setSearch(e.target.value)} />
<select onChange={(e) => orders.setFilter("status", e.target.value)}>…</select>
```

Useful options: `limit` (default 20), `initialFilters`, `initialSort`, `sortMode: "server" | "client"` (default `"server"`), `debounceMs` (300), `minSearchLength`, `requireSearch` (wait for a search term), `enabled`.

`useInfiniteSearch` takes the same options and returns `fetchNextPage` / `hasNextPage` in place of page controls.

## Rendering a table (antd)

```tsx
import { DataTableAdapter, createColumn } from "@marville001/react-data-table/antd";

const OrderColumn = createColumn<Order>(); // typed dataKey and renderer

<DataTableAdapter source={orders} onRowClick={openOrder} caption="Orders">
  <OrderColumn dataKey="reference" sortable />
  <OrderColumn dataKey="customer.name" header="Customer" />
  <OrderColumn dataKey="status" renderer={<StatusBadge />} />
  <OrderColumn dataKey="createdAt" sortable renderer={({ value }) => formatDate(value as string)} />
  <OrderColumn id="actions" align="end" renderer={({ row }) => <OrderMenu order={row} />} />
</DataTableAdapter>
```

- Pass `source` (either hook's result) or plain `data` with `loading`.
- With `sortMode: "server"`, mark a column `sortable` only if your API can sort by its id. Sorting sends `sortBy` (the column id) and `sortOrder` (`"ASC"` / `"DESC"`).
- `renderer` can be a function of `{ value, row, index, isExpanded, toggleExpanded }`, a component element (cloned with `value` and `row`), or a fixed node.
- Nested rows: `subRowsKey="children"` and `defaultExpandAll`. Detail rows: `<Column expander />` and `renderExpanded={(row) => …}`.
- `maxHeight` pins the header and scrolls inside the table. With `useInfiniteSearch`, the next page loads as you scroll.
- `labels` overrides any text (see `defaultDataTableLabels`), for example for translations.

## Writing your own renderer

The root entry exports the headless pieces the antd renderer is built from: `readColumns(children)`, `columnHeader`, `renderCell`, `getPath`, `compareValues`, `defaultRowId`, `useAdapterState` and the `DataTableAdapterProps` type. Accept `DataTableAdapterProps<TRow>` so the same `<Column>` JSX works with any renderer.

## Releasing

Releases are staged from GitHub Actions and need a maintainer's 2FA to go live.

1. Bump `version` in `package.json`, commit, and push to `main`.
2. Tag it: `git tag v<version> && git push origin v<version>`. The Release workflow checks, tests, builds and runs `npm stage publish`.
3. Approve it: `npm stage list @marville001/react-data-table`, then `npm stage approve <id>` (asks for your 2FA code), or approve it on npmjs.com.

## License

MIT
