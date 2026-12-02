"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

import { DropdownSelect } from "@/components/common/dropdown-select";
import { Button } from "@/components/ui/button";
import { PAGE_SIZES } from "@/lib/table-query";

const formatNumber = (value: number) => value.toLocaleString("en-US");

export function DataTablePagination({
  page,
  size,
  total,
  onPageChange,
  onSizeChange,
}: {
  page: number;
  size: number;
  total: number;
  onPageChange: (page: number) => void;
  onSizeChange: (size: number) => void;
}) {
  const pageCount = Math.max(1, Math.ceil(total / size));
  const from = total ? (page - 1) * size + 1 : 0;
  const to = Math.min(page * size, total);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-muted px-5 py-3 text-[12px] text-muted-foreground">
      <p aria-live="polite">
        {from === 0 || from > total ? "0" : `${formatNumber(from)}–${formatNumber(to)}`} / нийт {formatNumber(total)}
      </p>
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <span id="data-table-page-size">Мөр</span>
          <DropdownSelect
            value={String(size)}
            onChange={(value) => onSizeChange(Number(value))}
            options={PAGE_SIZES.map((value) => ({ value: String(value), label: String(value) }))}
            aria-labelledby="data-table-page-size"
            className="h-8 w-[72px] rounded-lg border border-border bg-card px-2.5 text-[12px] text-card-foreground"
          />
        </div>
        <span className="tabular-nums">
          {Math.min(page, pageCount)} / {pageCount}
        </span>
        <div className="flex gap-1">
          <Button variant="outline" size="icon-sm" aria-label="Өмнөх хуудас" disabled={page <= 1} onClick={() => onPageChange(Math.min(page, pageCount) - 1)}>
            <ChevronLeft aria-hidden />
          </Button>
          <Button variant="outline" size="icon-sm" aria-label="Дараах хуудас" disabled={page >= pageCount} onClick={() => onPageChange(page + 1)}>
            <ChevronRight aria-hidden />
          </Button>
        </div>
      </div>
    </div>
  );
}
