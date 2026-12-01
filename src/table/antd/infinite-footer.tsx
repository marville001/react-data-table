import { Button, Spin } from "antd";
import type { AnySearchSource } from "../../data/index.ts";
import { useInView } from "../../data/use-in-view.ts";
import type { DataTableLabels } from "../labels.ts";

/**
 * Loads the next page when it scrolls into view. The "Load more" button is
 * there for keyboard users and browsers without IntersectionObserver.
 */
export function InfiniteFooter({
  source,
  labels,
  scrollRoot,
  showFooterTotal = true,
}: {
  source: Extract<AnySearchSource<unknown>, { mode: "infinite" }>;
  labels: DataTableLabels;
  /** The scrolling container, or null when the page scrolls. */
  scrollRoot: Element | null;
  showFooterTotal?: boolean;
}) {
  const sentinelRef = useInView<HTMLDivElement>(source.fetchNextPage, {
    root: scrollRoot,
    enabled: source.hasNextPage && !source.isFetching,
  });

  if (source.isLoading || source.items.length === 0) return null;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 8,
        padding: "12px 16px",
      }}
    >
      <div ref={sentinelRef} aria-hidden style={{ height: 1, width: "100%" }} />
      {showFooterTotal && (
        <>
          <span
            aria-live="polite"
            style={{ fontVariantNumeric: "tabular-nums" }}
          >
            {labels.showing(source.items.length, source.total)}
          </span>
          {source.isFetchingNextPage ? (
            <Spin size="small" description={labels.loadingMore} />
          ) : source.hasNextPage ? (
            <Button size="small" onClick={source.fetchNextPage}>
              {labels.loadMore}
            </Button>
          ) : labels.endOfList ? (
            <span>{labels.endOfList}</span>
          ) : null}
        </>
      )}
    </div>
  );
}
