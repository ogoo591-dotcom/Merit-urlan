import { DataTableSkeleton } from "@/components/common/data-table/data-table-skeleton";

export default function AdminPaymentsLoading() {
  return <DataTableSkeleton columns={6} tabs={4} />;
}
