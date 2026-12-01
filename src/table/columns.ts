import {
  Children,
  Fragment,
  cloneElement,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from "react";
import {
  Column,
  type ColumnProps,
  type ColumnRenderContext,
} from "./column.tsx";

/** A parsed `<Column>`: its props plus the id the table uses. */
export type ColumnConfig<TRow> = ColumnProps<TRow> & { id: string };

/** Reads `"seller.name"` from a row. */
export function getPath(row: unknown, path: string): unknown {
  return path
    .split(".")
    .reduce<unknown>(
      (value, key) =>
        value == null ? undefined : (value as Record<string, unknown>)[key],
      row,
    );
}

/** "createdAt" / "seller.name" → "Created at" / "Seller name". */
export function humanize(key: string): string {
  const words = key
    .replace(/\./g, " ")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .trim()
    .toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** The column's header: `header`, else `dataKey` in sentence case. */
export function columnHeader<TRow>(config: ColumnConfig<TRow>): ReactNode {
  return (
    config.header ?? (config.dataKey ? humanize(String(config.dataKey)) : null)
  );
}

/** The `<Column>` elements among `children`, fragments included. */
export function readColumns<TRow>(children: ReactNode): ColumnConfig<TRow>[] {
  const configs: ColumnConfig<TRow>[] = [];
  const visit = (nodes: ReactNode) =>
    Children.forEach(nodes, (child) => {
      if (!isValidElement(child)) return;
      if (child.type === Fragment) {
        visit((child.props as { children?: ReactNode }).children);
        return;
      }
      // Column itself, or a createColumn<T>() alias of it.
      if (child.type !== Column) return;
      const props = child.props as ColumnProps<TRow>;
      if (props.hidden) return;
      const id = props.id ?? props.dataKey;
      if (!id) throw new Error("A <Column> without dataKey needs an id.");
      configs.push({ ...props, id: String(id) });
    });
  visit(children);
  return configs;
}

/** Default cell text for plain values. */
export function formatValue(value: unknown): ReactNode {
  if (value == null || value === "") return "—";
  if (value instanceof Date) return value.toLocaleDateString();
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

/** Renders one cell from a column's `renderer`. */
export function renderCell<TRow>(
  renderer: ColumnProps<TRow>["renderer"],
  context: ColumnRenderContext<TRow>,
): ReactNode {
  if (renderer === undefined) return formatValue(context.value);
  if (typeof renderer === "function") return renderer(context);
  // `<StatusBadge />` gets value and row. DOM elements and fragments don't.
  if (
    isValidElement(renderer) &&
    typeof renderer.type !== "string" &&
    renderer.type !== Fragment
  ) {
    return cloneElement(renderer as ReactElement<Record<string, unknown>>, {
      value: context.value,
      row: context.row,
    });
  }
  return renderer;
}

const collator = new Intl.Collator("en", {
  numeric: true,
  sensitivity: "base",
});

/**
 * Ascending comparison for client-side sorting: numbers numerically, dates
 * by time, text naturally ("ORD-2" before "ORD-10"). Empty values go last.
 */
export function compareValues(a: unknown, b: unknown): number {
  const aEmpty = a == null || a === "";
  const bEmpty = b == null || b === "";
  if (aEmpty || bEmpty) return aEmpty === bEmpty ? 0 : aEmpty ? 1 : -1;
  if (typeof a === "number" && typeof b === "number") return a - b;
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  if (typeof a === "boolean" && typeof b === "boolean")
    return Number(a) - Number(b);
  return collator.compare(String(a), String(b));
}

/** Default row id: `row.id`, else the index. */
export function defaultRowId(row: unknown, index: number): string {
  const id = (row as { id?: unknown } | null)?.id;
  return typeof id === "string" || typeof id === "number"
    ? String(id)
    : String(index);
}
