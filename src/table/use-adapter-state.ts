import { useMemo, useState } from "react";
import type { SortRule } from "../data/index.ts";
import { readColumns } from "./columns.ts";
import { defaultDataTableLabels } from "./labels.ts";
import type { DataTableAdapterProps } from "./types.ts";

const NO_ROWS: never[] = [];

/**
 * What every adapter needs, before rendering: parsed columns, rows, sort
 * state and status. Sort state lives in the search hook when there is one
 * (server sorting needs it there); plain `data` keeps its own.
 */
export function useAdapterState<TRow>({
  source,
  data,
  loading = false,
  children,
  labels,
}: Pick<
  DataTableAdapterProps<TRow>,
  "source" | "data" | "loading" | "children" | "labels"
>) {
  // Re-parsed only when the parent re-renders with new children.
  const columns = useMemo(() => readColumns<TRow>(children), [children]);
  const mergedLabels = useMemo(
    () => ({ ...defaultDataTableLabels, ...labels }),
    [labels],
  );

  const [localSort, setLocalSort] = useState<SortRule[]>([]);
  const rows = (source?.items as TRow[] | undefined) ?? data ?? NO_ROWS;

  return {
    columns,
    labels: mergedLabels,
    rows,
    sort: source ? source.sort : localSort,
    setSort: source ? source.setSort : setLocalSort,
    sortMode: source?.sortMode ?? "client",
    isLoading: source ? source.isLoading : loading,
    isFetching: source?.isFetching ?? false,
    /** Only when there is nothing to show; a failed refresh keeps the rows. */
    isError: (source?.isError ?? false) && rows.length === 0,
    retry: () => source?.refetch(),
  };
}
