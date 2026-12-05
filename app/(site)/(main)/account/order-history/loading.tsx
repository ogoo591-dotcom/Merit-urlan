import { DataTableSkeleton } from "@/components/common/data-table/data-table-skeleton";

export default function AccountOrderHistoryLoading() {
  return <DataTableSkeleton columns={5} tabs={3} header={false} />;
}
