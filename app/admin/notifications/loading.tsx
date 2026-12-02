import { DataTableSkeleton } from "@/components/common/data-table/data-table-skeleton";

export default function AdminNotificationsLoading() {
  return <DataTableSkeleton columns={3} tabs={2} action />;
}
