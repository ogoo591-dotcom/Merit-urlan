import { Skeleton } from "@/components/ui/skeleton";

// Хүснэгттэй хуудасны loading.tsx-д: гарчиг (header = false бол гарчиггүй), таб (tabs = 0 бол табгүй) + хайлт, мөрүүд, хуудаслалт.
export function DataTableSkeleton({
  rows = 8,
  columns = 5,
  action = false,
  tabs = 3,
  header = true,
}: {
  rows?: number;
  columns?: number;
  action?: boolean;
  tabs?: number;
  header?: boolean;
}) {
  return (
    <div aria-busy="true" aria-label="Ачаалж байна">
      {header ? (
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <Skeleton className="h-7 w-44" />
            <Skeleton className="h-4 w-72" />
          </div>
          {action ? <Skeleton className="h-10 w-48 rounded-xl" /> : null}
        </div>
      ) : null}
      <div className="flex flex-wrap justify-between gap-3">
        <div className="flex gap-2">
          {Array.from({ length: tabs }, (_, index) => (
            <Skeleton key={index} className="h-8 w-24 rounded-full" />
          ))}
        </div>
        <Skeleton className="h-9 w-64 rounded-xl" />
      </div>
      <div className="mt-4 rounded-[20px] border border-border bg-card">
        {Array.from({ length: rows }, (_, row) => (
          <div key={row} className="flex items-center gap-4 border-b border-muted px-5 py-3">
            {Array.from({ length: columns }, (_, column) => (
              <Skeleton key={column} className={column === 0 ? "h-4 flex-[2]" : "h-4 flex-1"} />
            ))}
          </div>
        ))}
        <div className="flex justify-between px-5 py-3">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-8 w-48" />
        </div>
      </div>
    </div>
  );
}
