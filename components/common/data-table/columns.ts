import { createColumnHelper, metaHelper, rowSortingFeature, tableFeatures, type ColumnDef, type RowData } from "@tanstack/react-table";

// Админы хүснэгтийн нийтлэг feature: эрэмбэ (сервер талд). Хуудаслалтыг DataTable URL-ээр шууд удирдана. meta.className нь th, td хоёуланд.
export const dataTableFeatures = tableFeatures({
  rowSortingFeature,
  columnMeta: metaHelper<{ className?: string }>(),
});

export type DataTableFeatures = typeof dataTableFeatures;
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- багана бүр өөр TValue-тэй (TanStack-ийн columns() ч any)
export type DataTableColumn<T extends RowData> = ColumnDef<DataTableFeatures, T, any>;

export const createDataTableColumns = <T extends RowData>() => createColumnHelper<DataTableFeatures, T>();
