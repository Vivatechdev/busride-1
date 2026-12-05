"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type RowSelectionState,
  type SortingState,
  type VisibilityState,
} from "@tanstack/react-table";
import { useVirtualizer } from "@tanstack/react-virtual";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Download,
  Search,
} from "lucide-react";
import { useTranslation } from "@busride/i18n";
import { cn, exportRowsToCsv } from "../lib/utils";
import { Button, Checkbox, Input } from "./primitives";

export interface DataGridPagination {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (nextPage: number) => void;
}

export interface DataGridBulkAction<TData> {
  label: string;
  variant?: "default" | "destructive" | "outline";
  onClick: (selectedRows: TData[]) => void;
}

export function DataGrid<TData extends Record<string, unknown>>({
  data,
  columns,
  searchValue = "",
  onSearchChange,
  searchPlaceholder,
  filtersSlot,
  pagination,
  bulkActions = [],
  csvFilename = "busride-export.csv",
  enableRowSelection = true,
  virtualizeThreshold = 500,
  emptyLabel = "No rows to display.",
}: {
  data: TData[];
  columns: ColumnDef<TData, unknown>[];
  searchValue?: string;
  onSearchChange?: (val: string) => void;
  searchPlaceholder?: string;
  filtersSlot?: React.ReactNode;
  pagination?: DataGridPagination;
  bulkActions?: DataGridBulkAction<TData>[];
  csvFilename?: string;
  enableRowSelection?: boolean;
  virtualizeThreshold?: number;
  emptyLabel?: string;
}) {
  const { t } = useTranslation();
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const scrollRef = useRef<HTMLDivElement>(null);

  const effectiveColumns = useMemo<ColumnDef<TData, unknown>[]>(() => {
    if (!enableRowSelection) return columns;
    const selectCol: ColumnDef<TData, unknown> = {
      id: "_select",
      header: ({ table }) => (
        <Checkbox
          checked={table.getIsAllPageRowsSelected()}
          onCheckedChange={(v) => table.toggleAllPageRowsSelected(Boolean(v))}
          aria-label="Select all rows"
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(v) => row.toggleSelected(Boolean(v))}
          aria-label="Select row"
        />
      ),
      size: 44,
      enableHiding: false,
      enableSorting: false,
    };
    return [selectCol, ...columns];
  }, [columns, enableRowSelection]);

  const table = useReactTable({
    data,
    columns: effectiveColumns,
    state: { sorting, columnVisibility, rowSelection },
    onSortingChange: setSorting,
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const rows = table.getRowModel().rows;
  const shouldVirtualize = rows.length > virtualizeThreshold;

  const rowVirtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => 48,
    overscan: 12,
    enabled: shouldVirtualize,
  });

  const selectedRows = table.getSelectedRowModel().rows.map((r) => r.original);

  const handleExportCsv = () => {
    const visibleCols = table
      .getVisibleLeafColumns()
      .filter((c) => c.id !== "_select");
    const headers = visibleCols.map((c) =>
      typeof c.columnDef.header === "string" ? c.columnDef.header : c.id,
    );
    const body = rows.map((row) =>
      visibleCols.map((col) => {
        const val = row.getValue(col.id);
        return typeof val === "object" ? JSON.stringify(val) : (val as string | number | boolean);
      }),
    );
    exportRowsToCsv(csvFilename, headers, body);
  };

  const totalPages = pagination
    ? Math.max(1, Math.ceil(pagination.total / pagination.pageSize))
    : 1;

  return (
    <div className="min-w-0 space-y-3">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          {onSearchChange && (
            <div className="relative w-full flex-1 sm:min-w-[220px] sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchValue}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={searchPlaceholder ?? t("common.searchPlaceholder")}
                className="pl-9"
              />
            </div>
          )}
          {filtersSlot}
        </div>

        <div className="flex items-center gap-2">
          <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
              <Button variant="outline" size="sm">
                <Columns3 className="h-4 w-4" />
                {t("common.columns")}
              </Button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content
                align="end"
                className="z-50 min-w-[180px] rounded-xl border border-border bg-surface p-1.5 shadow-elevated"
              >
                {table
                  .getAllLeafColumns()
                  .filter((col) => col.getCanHide())
                  .map((col) => (
                    <DropdownMenu.CheckboxItem
                      key={col.id}
                      checked={col.getIsVisible()}
                      onCheckedChange={(v) => col.toggleVisibility(Boolean(v))}
                      className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-foreground outline-none hover:bg-primary-soft"
                    >
                      <Checkbox checked={col.getIsVisible()} aria-hidden="true" />
                      <span>
                        {typeof col.columnDef.header === "string"
                          ? col.columnDef.header
                          : col.id}
                      </span>
                    </DropdownMenu.CheckboxItem>
                  ))}
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>

          <Button variant="outline" size="sm" onClick={handleExportCsv}>
            <Download className="h-4 w-4" />
            {t("common.exportCsv")}
          </Button>
        </div>
      </div>

      {/* Bulk action bar */}
      {selectedRows.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/30 bg-primary-soft px-4 py-2.5">
          <span className="text-xs font-semibold text-accent-foreground">
            {t("common.selected", { count: selectedRows.length })}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {bulkActions.map((act) => (
              <Button
                key={act.label}
                size="sm"
                variant={act.variant ?? "outline"}
                onClick={() => act.onClick(selectedRows)}
              >
                {act.label}
              </Button>
            ))}
          </div>
        </div>
      )}

      {/* Table container with sticky header and optional >500-row virtualization */}
      <div
        ref={scrollRef}
        className={cn(
          "relative overflow-auto rounded-xl border border-border bg-surface shadow-soft",
          shouldVirtualize ? "max-h-[520px]" : "max-h-[640px]",
        )}
      >
        <table className="w-full border-collapse text-left text-sm">
          <thead className="sticky top-0 z-10 border-b border-border bg-surface-subtle text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  return (
                    <th key={header.id} className="whitespace-nowrap px-4 py-3">
                      {header.isPlaceholder ? null : canSort ? (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className="inline-flex items-center gap-1 hover:text-foreground"
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          <ArrowUpDown className="h-3 w-3 opacity-60" />
                        </button>
                      ) : (
                        flexRender(header.column.columnDef.header, header.getContext())
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-border">
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={effectiveColumns.length}
                  className="px-4 py-10 text-center text-sm text-muted-foreground"
                >
                  {emptyLabel}
                </td>
              </tr>
            ) : shouldVirtualize ? (
              <>
                {rowVirtualizer.getVirtualItems()[0]?.start ? (
                  <tr style={{ height: rowVirtualizer.getVirtualItems()[0]!.start }}>
                    <td colSpan={effectiveColumns.length} />
                  </tr>
                ) : null}
                {rowVirtualizer.getVirtualItems().map((vRow) => {
                  const row = rows[vRow.index]!;
                  return (
                    <tr
                      key={row.id}
                      data-selected={row.getIsSelected() || undefined}
                      className="transition-colors hover:bg-primary-soft/40 data-[selected]:bg-primary-soft/70"
                    >
                      {row.getVisibleCells().map((cell) => (
                        <td key={cell.id} className="whitespace-nowrap px-4 py-3 text-foreground">
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </td>
                      ))}
                    </tr>
                  );
                })}
                {(() => {
                  const items = rowVirtualizer.getVirtualItems();
                  const lastEnd = items[items.length - 1]?.end ?? 0;
                  const bottomPad = Math.max(0, rowVirtualizer.getTotalSize() - lastEnd);
                  return bottomPad > 0 ? (
                    <tr style={{ height: bottomPad }}>
                      <td colSpan={effectiveColumns.length} />
                    </tr>
                  ) : null;
                })()}
              </>
            ) : (
              rows.map((row) => (
                <tr
                  key={row.id}
                  data-selected={row.getIsSelected() || undefined}
                  className="transition-colors hover:bg-primary-soft/40 data-[selected]:bg-primary-soft/70"
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="whitespace-nowrap px-4 py-3 text-foreground">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination & virtualization indicator */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <div>
          Showing <strong className="text-foreground">{rows.length}</strong>{" "}
          {pagination ? `of ${pagination.total}` : "records"}
          {shouldVirtualize && (
            <span className="ml-2 rounded-md bg-primary-soft px-2 py-0.5 font-medium text-accent-foreground">
              Virtualized (&gt;500 rows)
            </span>
          )}
        </div>

        {pagination && (
          <div className="flex items-center gap-2">
            <span>
              {t("common.pageOf", { page: pagination.page, totalPages })}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={pagination.page <= 1}
              onClick={() => pagination.onPageChange(pagination.page - 1)}
              aria-label="Previous page"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={pagination.page >= totalPages}
              onClick={() => pagination.onPageChange(pagination.page + 1)}
              aria-label="Next page"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
