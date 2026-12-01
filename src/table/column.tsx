import type { ReactNode } from "react";

type Depth = [never, 0, 1, 2, 3];

/** "name" | "seller" | "seller.name" … for a row type, three levels deep. */
export type DeepKeys<T, D extends number = 3> = [D] extends [never]
  ? never
  : T extends object
    ? {
        [K in keyof T & string]: NonNullable<T[K]> extends
          readonly unknown[] | Date
          ? K
          : NonNullable<T[K]> extends object
            ? K | `${K}.${DeepKeys<NonNullable<T[K]>, Depth[D]>}`
            : K;
      }[keyof T & string]
    : never;

/** What a column's `renderer` receives for each row. */
export type ColumnRenderContext<TRow, TValue = unknown> = {
  /** The value at `dataKey` (undefined for display-only columns). */
  value: TValue;
  row: TRow;
  /** Position among the rendered rows. */
  index: number;
  isExpanded: boolean;
  toggleExpanded: () => void;
};

/**
 * - A function gets the row context and returns the cell.
 * - A component element, e.g. `<StatusBadge />`, is cloned with `value` and
 *   `row` props added.
 * - Anything else is rendered as is in every row.
 */
export type ColumnRenderer<TRow> =
  ReactNode | ((context: ColumnRenderContext<TRow>) => ReactNode);

export type ColumnAlign = "start" | "center" | "end";

export type ColumnProps<TRow> = {
  /** Field to read, dot paths allowed ("seller.name"). Omit for display-only
   *  columns such as actions; those need an `id`. */
  dataKey?: DeepKeys<TRow> | (string & {});
  /** Unique column id. Defaults to `dataKey`. */
  id?: string;
  /** Header content. Defaults to `dataKey` in sentence case. */
  header?: ReactNode;
  sortable?: boolean;
  /** Width in px. Columns without one share the remaining space. */
  width?: number;
  minWidth?: number;
  maxWidth?: number;
  /** Lets people drag the header edge to resize the column (where the
   *  renderer supports it). */
  resizable?: boolean;
  align?: ColumnAlign;
  renderer?: ColumnRenderer<TRow>;
  /** Shows the expand/collapse toggle in this column. */
  expander?: boolean;
  hidden?: boolean;
  className?: string;
  headerClassName?: string;
};

/**
 * Declares a column of a `DataTableAdapter`. It renders nothing itself: the
 * adapter reads its props. The same columns work with every adapter
 * (antd, or your own).
 *
 * For type-checked `dataKey` and `renderer`, make a typed alias:
 * `const ProductColumn = createColumn<Product>()`.
 */
export function Column<TRow>(_props: ColumnProps<TRow>): null {
  return null;
}

/** `Column`, typed for one row type. */
export function createColumn<TRow>() {
  return Column as (props: ColumnProps<TRow>) => null;
}
