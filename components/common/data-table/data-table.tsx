"use client";

import { functionalUpdate, useTable, type RowData, type SortingState, type Updater } from "@tanstack/react-table";
import { useMemo } from "react";

import { SortButton } from "@/components/common/data-table/column-header";
import { dataTableFeatures, type DataTableColumn } from "@/components/common/data-table/columns";
import { DataTableFilterTabs, type FilterTab } from "@/components/common/data-table/filter-tabs";
import { DataTablePagination } from "@/components/common/data-table/pagination";
import { DataTableSearch } from "@/components/common/data-table/search-input";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useTableParams } from "@/hooks/use-table-params";
import { DEFAULT_PAGE_SIZE, formatSort, type TableQuery } from "@/lib/table-query";
import { cn } from "@/lib/utils";

const defaultColumn = { enableSorting: false } as const;

// Сервер талд хуудасласан хүснэгт: data нь аль хэдийн шүүж, эрэмбэлж, хуудасласан нэг хуудас. Төлөв бүгд URL-д
// (lib/table-query.ts) — эрэмбэ, хуудас, хайлт, таб солиход RSC хуудас шинэ өгөгдөлтэй дахин render хийнэ.
export function DataTable<T extends RowData>({
  columns,
  data,
  total,
  query,
  getRowId,
  emptyText,
  searchPlaceholder,
  tabs,
  tableClassName,
  className,
}: {
  columns: DataTableColumn<T>[];
  data: T[];
  total: number;
  query: TableQuery;
  getRowId: (row: T) => string;
  emptyText: string;
  searchPlaceholder?: string;
  tabs?: { param: string; label: string; value?: string; options: FilterTab[] };
  tableClassName?: string;
  className?: string;
}) {
  const { setParams, isPending } = useTableParams();
  const sorting = useMemo<SortingState>(() => [{ id: query.sort.id, desc: query.sort.desc }], [query.sort.id, query.sort.desc]);

  const table = useTable({
    features: dataTableFeatures,
    columns,
    data,
    getRowId,
    defaultColumn,
    state: { sorting },
    onSortingChange: (updater: Updater<SortingState>) => {
      const [next] = functionalUpdate(updater, sorting);
      setParams({ sort: next ? formatSort(next) : undefined });
    },
    manualSorting: true,
    enableMultiSort: false,
    enableSortingRemoval: false,
  });

  const rows = table.getRowModel().rows;
  const columnCount = table.getAllLeafColumns().length;

  return (
    <div className={cn("mt-6 space-y-4", className)}>
      {tabs || searchPlaceholder ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {tabs ? (
            <DataTableFilterTabs label={tabs.label} value={tabs.value} options={tabs.options} onChange={(value) => setParams({ [tabs.param]: value })} />
          ) : (
            <span />
          )}
          {searchPlaceholder ? <DataTableSearch value={query.q} placeholder={searchPlaceholder} onSearch={(q) => setParams({ q })} /> : null}
        </div>
      ) : null}

      <div aria-busy={isPending} className={cn("overflow-hidden rounded-[20px] border border-border bg-card transition-opacity", isPending && "opacity-60")}>
        <Table className={tableClassName}>
          <TableHeader>
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id} className="hover:bg-transparent">
                {group.headers.map((header) => {
                  const sorted = header.column.getIsSorted();
                  return (
                    <TableHead
                      key={header.id}
                      className={header.column.columnDef.meta?.className}
                      aria-sort={sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : undefined}
                    >
                      {header.isPlaceholder ? null : header.column.getCanSort() ? (
                        <SortButton sorted={sorted} onToggle={() => header.column.toggleSorting(sorted ? sorted === "asc" : undefined)}>
                          <table.FlexRender header={header} />
                        </SortButton>
                      ) : (
                        <table.FlexRender header={header} />
                      )}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id}>
                {row.getAllCells().map((cell) => (
                  <TableCell key={cell.id} className={cell.column.columnDef.meta?.className}>
                    <table.FlexRender cell={cell} />
                  </TableCell>
                ))}
              </TableRow>
            ))}
            {!rows.length ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={columnCount} className="py-10 text-center text-muted-foreground">
                  {query.page > 1 && total > 0 ? (
                    <>
                      Энэ хуудсанд мөр алга.{" "}
                      <Button variant="link" size="sm" className="px-1" onClick={() => setParams({})}>
                        Эхний хуудас руу
                      </Button>
                    </>
                  ) : (
                    emptyText
                  )}
                </TableCell>
              </TableRow>
            ) : null}
          </TableBody>
        </Table>
        <DataTablePagination
          page={query.page}
          size={query.size}
          total={total}
          onPageChange={(page) => setParams({ page: page > 1 ? page : undefined }, { resetPage: false })}
          onSizeChange={(size) => setParams({ size: size === DEFAULT_PAGE_SIZE ? undefined : size })}
        />
      </div>
    </div>
  );
}
