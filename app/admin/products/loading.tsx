import { Skeleton } from "@/components/ui/skeleton";

// Жагсаалт ачаалж байх үед (таб солих, хайх) хүснэгтийн хэлбэртэй skeleton.
export default function AdminProductsLoading() {
  return (
    <div aria-busy="true" aria-label="Ачаалж байна">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-7 w-44" />
          <Skeleton className="h-4 w-72" />
        </div>
        <Skeleton className="h-10 w-48 rounded-xl" />
      </div>
      <div className="mt-6 flex justify-between gap-3">
        <div className="flex gap-2">
          <Skeleton className="h-8 w-24 rounded-full" />
          <Skeleton className="h-8 w-24 rounded-full" />
        </div>
        <Skeleton className="h-9 w-52 rounded-xl" />
      </div>
      <div className="mt-6 rounded-[20px] border border-border bg-card">
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="flex items-center gap-4 border-b border-muted px-5 py-3 last:border-b-0">
            <Skeleton className="size-10 rounded-lg" />
            <Skeleton className="h-4 flex-1" />
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-6 w-16 rounded-full" />
            <Skeleton className="h-8 w-32" />
          </div>
        ))}
      </div>
    </div>
  );
}
