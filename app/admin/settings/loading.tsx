import { Skeleton } from "@/components/ui/skeleton";

// Тохиргооны хуудас: гарчиг, таб (Холбоо барих | Данс), анхдагч «Холбоо барих» харах горим.
export default function AdminSettingsLoading() {
  return (
    <div aria-busy="true" aria-label="Ачаалж байна">
      <div className="space-y-2">
        <Skeleton className="h-7 w-32" />
        <Skeleton className="h-4 w-64" />
      </div>
      <div className="mt-6 flex gap-2">
        <Skeleton className="h-8 w-32 rounded-full" />
        <Skeleton className="h-8 w-20 rounded-full" />
      </div>
      <div className="mt-6 rounded-[20px] border border-border bg-card p-6">
        <div className="grid gap-5 sm:grid-cols-2">
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="flex items-center gap-3">
              <Skeleton className="size-8 rounded-lg" />
              <div className="space-y-1.5">
                <Skeleton className="h-3 w-14" />
                <Skeleton className="h-4 w-40" />
              </div>
            </div>
          ))}
        </div>
        <div className="mt-6 flex justify-end">
          <Skeleton className="h-9 w-20 rounded-xl" />
        </div>
      </div>
    </div>
  );
}
