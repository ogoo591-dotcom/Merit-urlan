import { Skeleton } from "@/components/ui/skeleton";

// Тохиргооны хуудас: гарчиг + товч, «Төлбөрийн данс» гарчиг, дансны мөрүүд.
export default function AdminSettingsLoading() {
  return (
    <div aria-busy="true" aria-label="Ачаалж байна">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-7 w-32" />
          <Skeleton className="h-4 w-64" />
        </div>
        <Skeleton className="h-10 w-32 rounded-xl" />
      </div>
      <Skeleton className="mt-6 h-5 w-36" />
      <div className="mt-3 overflow-hidden rounded-[20px] border border-border bg-card">
        <div className="flex items-center gap-4 border-b border-muted px-4 py-3">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="ml-auto hidden h-3 w-12 sm:block" />
          <span className="w-8" />
        </div>
        {[0, 1].map((index) => (
          <div key={index} className="flex items-center gap-4 border-b border-muted px-4 py-3 last:border-b-0">
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-48" />
              <Skeleton className="h-3 w-32" />
            </div>
            <Skeleton className="ml-auto hidden h-5 w-16 rounded-full sm:block" />
            <Skeleton className="size-8 rounded-lg" />
          </div>
        ))}
      </div>
    </div>
  );
}
