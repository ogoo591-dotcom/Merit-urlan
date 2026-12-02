import { DataTableSkeleton } from "@/components/common/data-table/data-table-skeleton";

export default function AdminCoursesLoading() {
  return <DataTableSkeleton columns={5} action tabs={0} />;
}
