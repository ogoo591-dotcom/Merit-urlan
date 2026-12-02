import { DataTableSkeleton } from "@/components/common/data-table/data-table-skeleton";

export default function AdminProductsLoading() {
  return <DataTableSkeleton columns={6} action tabs={0} />;
}
