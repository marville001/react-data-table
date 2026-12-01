import type { ReactNode } from "react";
import type { AnySearchSource } from "../data/index.ts";
import type { DataTableLabels } from "./labels.ts";

/**
 * Props every DataTableAdapter accepts, whatever it renders with. Swapping
 * the antd renderer for another one keeps the same JSX.
 */
export type DataTableAdapterProps<TRow> = {
  /** Result of useSearch or useInfiniteSearch. */
  source?: AnySearchSource<TRow>;
  /** Plain rows, when there is no search hook. Keep the array stable. */
  data?: TRow[];
  /** First load of plain `data` (a search hook reports its own). */
  loading?: boolean;
  /** `<Column>` elements. */
  children: ReactNode;
  /** Defaults to `row.id`, then the row index. */
  getRowId?: (row: TRow, index: number) => string;
  /** Detail panel shown under an expanded row. */
  renderExpanded?: (row: TRow) => ReactNode;
  /** Field holding nested rows, e.g. "children" for a category tree. */
  subRowsKey?: keyof TRow & string;
  /** Opens every row with nested rows on first render. */
  defaultExpandAll?: boolean;
  onRowClick?: (row: TRow) => void;
  /** Shown when there are no rows. */
  empty?: ReactNode;
  /** Caps the height and scrolls inside the table, header pinned. With
   *  useInfiniteSearch, the next page loads as this area scrolls. */
  maxHeight?: number | string;
  /** Page sizes offered with useSearch. Defaults to 10, 20, 50 and 100. */
  pageSizeOptions?: number[];
  labels?: Partial<DataTableLabels>;
  /** Accessible name of the table. */
  caption?: string;
  className?: string;
};
