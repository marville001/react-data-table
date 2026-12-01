import {
  Button,
  Space,
  Table,
  type TableColumnsType,
  type TableProps,
} from "antd";
import { useMemo, useState, type Key, type ReactNode } from "react";
import {
  columnHeader,
  compareValues,
  defaultRowId,
  getPath,
  renderCell,
  type ColumnConfig,
} from "../columns.ts";
import type { DataTableAdapterProps } from "../types.ts";
import { useAdapterState } from "../use-adapter-state.ts";
import { InfiniteFooter } from "./infinite-footer.tsx";

const antdAlign = { start: "left", center: "center", end: "right" } as const;
const DEFAULT_PAGE_SIZES = [10, 20, 50, 100];

type SorterArg<TRow> = Parameters<NonNullable<TableProps<TRow>["onChange"]>>[2];

/** Keys of every row that has nested rows, at any depth. */
function parentKeys<TRow>(
  rows: TRow[],
  subRowsKey: string,
  rowKey: (row: TRow) => string,
): Key[] {
  const keys: Key[] = [];
  const walk = (list: TRow[]) =>
    list.forEach((row) => {
      const children = (row as Record<string, unknown>)[subRowsKey];
      if (Array.isArray(children) && children.length) {
        keys.push(rowKey(row));
        walk(children as TRow[]);
      }
    });
  walk(rows);
  return keys;
}

/**
 * DataTableAdapter rendered with antd's Table. Same props and `<Column>`
 * children as any other renderer:
 *
 * ```tsx
 * <DataTableAdapter source={staff} onRowClick={open}>
 *   <StaffColumn dataKey="email" header="Work email" sortable />
 *   <StaffColumn id="status" renderer={({ row }) => <StaffStatus user={row} />} />
 * </DataTableAdapter>
 * ```
 *
 * antd has no column drag-resize, so `resizable` is ignored here.
 */
export function DataTableAdapter<TRow extends object>({
  source,
  data,
  loading,
  children,
  getRowId = defaultRowId,
  renderExpanded,
  subRowsKey,
  defaultExpandAll = false,
  onRowClick,
  empty,
  maxHeight,
  pageSizeOptions = DEFAULT_PAGE_SIZES,
  labels: labelOverrides,
  caption,
  className,
}: DataTableAdapterProps<TRow>) {
  const state = useAdapterState<TRow>({
    source,
    data,
    loading,
    children,
    labels: labelOverrides,
  });
  const { columns: configs, labels, rows, sort, setSort, sortMode } = state;
  const [scrollElement, setScrollElement] = useState<HTMLDivElement | null>(
    null,
  );

  const indexOf = useMemo(
    () => new Map(rows.map((row, i) => [row, i] as const)),
    [rows],
  );
  const rowKey = (row: TRow) => getRowId(row, indexOf.get(row) ?? 0);

  // Null until someone expands or collapses a row; until then
  // `defaultExpandAll` decides, so rows that load later open too.
  const [expandedState, setExpandedState] = useState<Key[] | null>(null);
  const expandedKeys = useMemo(
    () =>
      expandedState ??
      (defaultExpandAll && subRowsKey
        ? parentKeys(rows, subRowsKey, rowKey)
        : []),
    // rowKey reads indexOf, which follows rows.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [expandedState, defaultExpandAll, subRowsKey, rows],
  );
  const toggle = (key: Key) =>
    setExpandedState(
      expandedKeys.includes(key)
        ? expandedKeys.filter((k) => k !== key)
        : [...expandedKeys, key],
    );

  const expanderIndex = configs.findIndex((c) => c.expander);
  const expandable = Boolean(renderExpanded || subRowsKey);

  const columns: TableColumnsType<TRow> = configs.map(
    (config: ColumnConfig<TRow>) => {
      const key = config.dataKey ? String(config.dataKey) : undefined;
      const sortable = Boolean(config.sortable && key);
      const active = sort[0]?.id === config.id ? sort[0] : undefined;
      return {
        key: config.id,
        title: columnHeader(config),
        width: config.width,
        minWidth: config.minWidth,
        align: antdAlign[config.align ?? "start"],
        className: config.className,
        onHeaderCell: config.headerClassName
          ? () => ({ className: config.headerClassName })
          : undefined,
        sorter: sortable
          ? sortMode === "server"
            ? true
            : (a: TRow, b: TRow) =>
                compareValues(getPath(a, key!), getPath(b, key!))
          : undefined,
        sortOrder: sortable
          ? active
            ? active.desc
              ? "descend"
              : "ascend"
            : null
          : undefined,
        render: (_: unknown, row: TRow, index: number): ReactNode => {
          const id = rowKey(row);
          return renderCell(config.renderer, {
            value: key ? getPath(row, key) : undefined,
            row,
            index,
            isExpanded: expandedKeys.includes(id),
            toggleExpanded: () => toggle(id),
          });
        },
      };
    },
  );

  const onChange: TableProps<TRow>["onChange"] = (_p, _f, sorter, extra) => {
    if (extra.action !== "sort") return;
    const first = (Array.isArray(sorter) ? sorter[0] : sorter) as
      SorterArg<TRow> | undefined;
    const s = Array.isArray(first) ? first[0] : first;
    setSort(
      s?.order && s.columnKey != null
        ? [{ id: String(s.columnKey), desc: s.order === "descend" }]
        : [],
    );
  };

  const emptyText = state.isError ? (
    <Space direction="vertical" align="center" style={{ padding: "16px 0" }}>
      <span role="alert">{labels.error}</span>
      <Button size="small" onClick={state.retry}>
        {labels.retry}
      </Button>
    </Space>
  ) : (
    (empty ?? labels.noResults)
  );

  const paged = source?.mode === "paged" ? source : undefined;
  // A new sort or filter refetches from page 1; loading the next page shows
  // in the footer instead.
  const refetching = paged
    ? paged.isFetching
    : source?.mode === "infinite" &&
      source.isFetching &&
      !source.isFetchingNextPage;

  return (
    <div
      ref={setScrollElement}
      role={caption ? "region" : undefined}
      aria-label={caption}
      className={className}
      style={
        maxHeight !== undefined ? { maxHeight, overflowY: "auto" } : undefined
      }
    >
      <Table<TRow>
        rowKey={rowKey}
        dataSource={rows}
        columns={columns}
        loading={state.isLoading || refetching}
        locale={{ emptyText }}
        onChange={onChange}
        scroll={{ x: "max-content" }}
        sticky={
          maxHeight !== undefined && scrollElement
            ? { getContainer: () => scrollElement }
            : undefined
        }
        onRow={
          onRowClick
            ? (row) => ({
                onClick: () => onRowClick(row),
                onKeyDown: (event) => {
                  if (event.key === "Enter") onRowClick(row);
                },
                tabIndex: 0,
                style: { cursor: "pointer" },
              })
            : undefined
        }
        expandable={
          expandable
            ? {
                expandedRowKeys: expandedKeys,
                onExpandedRowsChange: (keys) => setExpandedState([...keys]),
                expandedRowRender: renderExpanded
                  ? (row) => renderExpanded(row)
                  : undefined,
                rowExpandable: renderExpanded ? undefined : () => false,
                childrenColumnName: subRowsKey,
                expandIconColumnIndex: expanderIndex >= 0 ? expanderIndex : 0,
              }
            : undefined
        }
        pagination={
          paged
            ? {
                current: paged.page,
                pageSize: paged.limit,
                total: paged.meta?.total ?? 0,
                showSizeChanger: true,
                pageSizeOptions,
                showTotal: (total, [from, to]) =>
                  labels.showing(to - from + 1, total),
                onChange: (page, pageSize) => {
                  if (pageSize !== paged.limit) paged.setLimit(pageSize);
                  else paged.setPage(page);
                },
              }
            : false
        }
      />
      {source?.mode === "infinite" && (
        <InfiniteFooter
          source={source}
          labels={labels}
          scrollRoot={maxHeight !== undefined ? scrollElement : null}
        />
      )}
    </div>
  );
}
