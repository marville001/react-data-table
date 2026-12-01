/**
 * Text inside DataTableAdapter. English defaults; pass `labels` to override,
 * e.g. for translations.
 */
export const defaultDataTableLabels = {
  noResults: "No results.",
  error: "Couldn't load this list.",
  retry: "Try again",
  loading: "Loading…",
  loadMore: "Load more",
  loadingMore: "Loading more…",
  endOfList: "", //"That's everything.",
  previousPage: "Previous page",
  nextPage: "Next page",
  rowsPerPage: "Rows per page",
  expandRow: "Show details",
  collapseRow: "Hide details",
  resizeColumn: (column: string) => `Resize ${column} column`,
  pageOf: (page: number, pages: number) => `Page ${page} of ${pages}`,
  showing: (shown: number, total: number) =>
    `Showing ${shown.toLocaleString()} of ${total.toLocaleString()}`,
};

export type DataTableLabels = typeof defaultDataTableLabels;
