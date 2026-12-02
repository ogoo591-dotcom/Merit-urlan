import { Skeleton } from "@/components/ui/skeleton";

// Ангиллын хуудас: гарчиг + товч, 2 таб, брэндийн чипүүд, ангиллын мод (дээд ангилал, доор нь догол мөртэй дэд ангиллууд).
const rows = [false, true, true, false, false, true, true, true];

export default function AdminCategoriesLoading() {
  return (
    <div aria-busy="true" aria-label="Ачаалж байна">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-7 w-32" />
          <Skeleton className="h-4 w-80" />
        </div>
        <Skeleton className="h-10 w-40 rounded-xl" />
      </div>
      <div className="mt-6 flex gap-2">
        <Skeleton className="h-8 w-28 rounded-full" />
        <Skeleton className="h-8 w-28 rounded-full" />
      </div>
      <div className="mt-4 flex gap-2">
        <Skeleton className="h-7 w-24 rounded-full" />
        <Skeleton className="h-7 w-24 rounded-full" />
      </div>
      <div className="mt-4 overflow-hidden rounded-[20px] border border-border bg-card">
        <div className="flex items-center gap-4 border-b border-muted px-4 py-3">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="ml-auto hidden h-3 w-10 sm:block" />
          <Skeleton className="hidden h-3 w-12 sm:block" />
          <span className="w-8" />
        </div>
        {rows.map((child, index) => (
          <div key={index} className="flex items-center gap-4 border-b border-muted px-4 py-3 last:border-b-0">
            <Skeleton className={child ? "ml-8 h-4 w-36" : "h-4 w-48"} />
            <Skeleton className="ml-auto hidden h-4 w-8 sm:block" />
            <Skeleton className="hidden h-5 w-16 rounded-full sm:block" />
            <Skeleton className="size-8 rounded-lg" />
          </div>
        ))}
      </div>
    </div>
  );
}
