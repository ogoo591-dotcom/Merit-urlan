import { DataTableSkeleton } from "@/components/common/data-table/data-table-skeleton";

export default function AdminOrdersLoading() {
  return <DataTableSkeleton columns={6} tabs={6} />;
}
