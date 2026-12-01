import { render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { useInfiniteSearch, useSearch } from "../../data/index.ts";
import {
  createWrapper,
  makeOrders,
  makeOrdersFetch,
  type Order,
  type OrderFilters,
} from "../../test/search-fixtures.tsx";
import { createColumn } from "../column.tsx";
import { DataTableAdapter } from "./data-table-adapter.tsx";

const OrderColumn = createColumn<Order>();
const rows = makeOrders(3);

/** Text of one column in the body rows, top to bottom. */
const columnText = (index: number) =>
  Array.from(document.querySelectorAll("tbody tr.ant-table-row")).map(
    (row) => row.querySelectorAll("td")[index]?.textContent,
  );

type Node = { id: string; name: string; children?: Node[] };
const tree: Node[] = [
  {
    id: "1",
    name: "Electronics",
    children: [
      {
        id: "1.1",
        name: "Phones",
        children: [{ id: "1.1.1", name: "Smartphones" }],
      },
    ],
  },
  { id: "2", name: "Fashion" },
];
const NodeColumn = createColumn<Node>();

describe("antd DataTableAdapter with plain data", () => {
  it("renders headers, renderers and the empty state", () => {
    const { rerender } = render(
      <DataTableAdapter data={rows}>
        <OrderColumn dataKey="reference" />
        <OrderColumn
          dataKey="amountMinor"
          header="Total"
          align="end"
          renderer={({ value }) => `$${Number(value) / 100}`}
        />
      </DataTableAdapter>,
    );
    expect(
      screen.getByRole("columnheader", { name: "Reference" }),
    ).toBeInTheDocument();
    expect(columnText(1)).toEqual(["$10", "$20", "$30"]);

    rerender(
      <DataTableAdapter data={[]} empty="No orders yet">
        <OrderColumn dataKey="reference" />
      </DataTableAdapter>,
    );
    expect(screen.getByText("No orders yet")).toBeInTheDocument();
  });

  it("sorts on the client: ascending, descending, then off", async () => {
    const user = userEvent.setup();
    render(
      <DataTableAdapter data={[...rows].reverse()}>
        <OrderColumn dataKey="amountMinor" header="Total" sortable />
      </DataTableAdapter>,
    );
    expect(columnText(0)).toEqual(["3000", "2000", "1000"]);
    const header = screen.getByRole("columnheader", { name: /Total/ });

    await user.click(header);
    expect(columnText(0)).toEqual(["1000", "2000", "3000"]);
    await user.click(header);
    expect(columnText(0)).toEqual(["3000", "2000", "1000"]);
    await user.click(header);
    expect(columnText(0)).toEqual(["3000", "2000", "1000"]);
  });

  it("shows nested rows, all open with defaultExpandAll", () => {
    render(
      <DataTableAdapter data={tree} subRowsKey="children" defaultExpandAll>
        <NodeColumn dataKey="name" expander />
      </DataTableAdapter>,
    );
    expect(columnText(0)).toEqual([
      "Electronics",
      "Phones",
      "Smartphones",
      "Fashion",
    ]);
  });

  it("collapses nested rows from the expand icon", async () => {
    const user = userEvent.setup();
    render(
      <DataTableAdapter data={tree} subRowsKey="children" defaultExpandAll>
        <NodeColumn dataKey="name" expander />
      </DataTableAdapter>,
    );
    const firstRow = screen.getByText("Electronics").closest("tr")!;
    await user.click(within(firstRow).getByRole("button"));
    await waitFor(() =>
      expect(screen.queryByText("Phones")).not.toBeInTheDocument(),
    );
  });

  it("renders detail panels and row clicks", async () => {
    const user = userEvent.setup();
    const onRowClick = vi.fn();
    render(
      <DataTableAdapter
        data={rows}
        onRowClick={onRowClick}
        renderExpanded={(o) => <p>Items for {o.reference}</p>}
      >
        <OrderColumn dataKey="reference" />
      </DataTableAdapter>,
    );
    await user.click(screen.getByText("ORD-002"));
    expect(onRowClick).toHaveBeenCalledWith(rows[1]);

    const row = screen.getByText("ORD-003").closest("tr")!;
    await user.click(within(row).getByRole("button"));
    expect(await screen.findByText("Items for ORD-003")).toBeInTheDocument();
  });
});

function PagedOrders() {
  const orders = useSearch<Order, OrderFilters>({
    queryKey: ["antd", "paged"],
    fetchFnc: makeOrdersFetch(makeOrders(25)),
    limit: 10,
  });
  return (
    <DataTableAdapter source={orders}>
      <OrderColumn dataKey="reference" />
    </DataTableAdapter>
  );
}

function InfiniteOrders() {
  const orders = useInfiniteSearch<Order, OrderFilters>({
    queryKey: ["antd", "infinite"],
    fetchFnc: makeOrdersFetch(makeOrders(15)),
    limit: 10,
  });
  return (
    <DataTableAdapter source={orders}>
      <OrderColumn dataKey="reference" />
    </DataTableAdapter>
  );
}

describe("antd DataTableAdapter with search hooks", () => {
  it("pages a useSearch source with antd's pagination", async () => {
    const user = userEvent.setup();
    render(<PagedOrders />, { wrapper: createWrapper() });
    expect(await screen.findByText("ORD-001")).toBeInTheDocument();
    expect(screen.getByText("Showing 10 of 25")).toBeInTheDocument();

    // The page number itself: antd 6.7+ handles the click on the inner link.
    await user.click(within(screen.getByTitle("2")).getByText("2"));
    expect(await screen.findByText("ORD-011")).toBeInTheDocument();
  });

  it("loads more rows from a useInfiniteSearch source", async () => {
    const user = userEvent.setup();
    render(<InfiniteOrders />, { wrapper: createWrapper() });
    expect(await screen.findByText("Showing 10 of 15")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Load more" }));
    expect(await screen.findByText("ORD-015")).toBeInTheDocument();
    expect(await screen.findByText("Showing 15 of 15")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Load more" }),
    ).not.toBeInTheDocument();
  });
});
