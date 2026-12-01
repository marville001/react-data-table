/**
 * The UI-library-independent part of DataTableAdapter: `<Column>`, column
 * parsing, cell rendering, sorting and labels. Renderers:
 * - antd: `@marville001/react-data-table/antd`
 * - or write your own with `readColumns`, `renderCell` and `useAdapterState`
 */
export {
  Column,
  createColumn,
  type ColumnAlign,
  type ColumnProps,
  type ColumnRenderContext,
  type ColumnRenderer,
  type DeepKeys,
} from "./column.tsx";
export {
  columnHeader,
  compareValues,
  defaultRowId,
  formatValue,
  getPath,
  humanize,
  readColumns,
  renderCell,
  type ColumnConfig,
} from "./columns.ts";
export { defaultDataTableLabels, type DataTableLabels } from "./labels.ts";
export type { DataTableAdapterProps } from "./types.ts";
export { useAdapterState } from "./use-adapter-state.ts";
