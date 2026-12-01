import { describe, expect, it } from "vitest";
import { Column, createColumn } from "./column.tsx";
import {
  compareValues,
  formatValue,
  getPath,
  humanize,
  readColumns,
  renderCell,
} from "./columns.ts";

type Row = { id: string; seller: { name: string }; createdAt: string };
const RowColumn = createColumn<Row>();

const context = (value: unknown) => ({
  value,
  row: { id: "1", seller: { name: "Mama Mboga" }, createdAt: "" },
  index: 0,
  isExpanded: false,
  toggleExpanded: () => {},
});

function Tag({ value }: { value?: unknown; row?: Row }) {
  return <span>tag:{String(value)}</span>;
}

describe("getPath / humanize", () => {
  it("reads dot paths and survives missing parents", () => {
    expect(getPath({ seller: { name: "A" } }, "seller.name")).toBe("A");
    expect(getPath({ seller: null }, "seller.name")).toBeUndefined();
  });

  it("turns keys into headers", () => {
    expect(humanize("createdAt")).toBe("Created at");
    expect(humanize("seller.name")).toBe("Seller name");
    expect(humanize("amount_minor")).toBe("Amount minor");
  });
});

describe("readColumns", () => {
  it("reads Column and typed columns, inside fragments, skipping hidden ones", () => {
    const configs = readColumns<Row>(
      <>
        <RowColumn dataKey="seller.name" sortable width={120} />
        <>
          <Column id="actions" />
          {false}
          <RowColumn dataKey="createdAt" hidden />
        </>
        <div>not a column</div>
      </>,
    );
    expect(configs.map((c) => c.id)).toEqual(["seller.name", "actions"]);
    expect(configs[0]).toMatchObject({ sortable: true, width: 120 });
  });

  it("requires an id when there is no dataKey", () => {
    expect(() => readColumns(<Column header="Actions" />)).toThrow(
      /needs an id/,
    );
  });
});

describe("renderCell", () => {
  it("formats plain values by default", () => {
    expect(renderCell(undefined, context(null))).toBe("—");
    expect(renderCell(undefined, context(true))).toBe("Yes");
    expect(formatValue(42)).toBe("42");
  });

  it("calls function renderers with the row context", () => {
    expect(
      renderCell<Row>(
        ({ value, row }) => `${value}/${row.seller.name}`,
        context("x"),
      ),
    ).toBe("x/Mama Mboga");
  });

  it("clones component elements with value and row", () => {
    const el = renderCell<Row>(<Tag />, context("OPEN")) as React.ReactElement<{
      value: unknown;
      row: Row;
    }>;
    expect(el.props.value).toBe("OPEN");
    expect(el.props.row.seller.name).toBe("Mama Mboga");
  });

  it("leaves DOM elements and fragments as they are", () => {
    const span = <span>static</span>;
    expect(renderCell(span, context("x"))).toBe(span);
  });
});

describe("compareValues", () => {
  it("sorts numbers, natural text and dates, with empty values last", () => {
    expect([10, 2, 33].sort(compareValues)).toEqual([2, 10, 33]);
    expect(["ORD-10", "ORD-2", "ord-1"].sort(compareValues)).toEqual([
      "ord-1",
      "ORD-2",
      "ORD-10",
    ]);
    expect(
      ["2026-10-06T00:00:00Z", "2026-01-01T00:00:00Z"].sort(compareValues),
    ).toEqual(["2026-01-01T00:00:00Z", "2026-10-06T00:00:00Z"]);
    expect([null, 3, undefined, 1].sort(compareValues)).toEqual([
      1,
      3,
      null,
      undefined,
    ]);
  });
});
