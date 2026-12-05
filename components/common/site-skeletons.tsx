import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

// Нийтийн сайтын loading.tsx-ийн skeleton-ууд: хуудасны бүтэцтэй ижил (header/footer нь layout-д үлдэнэ).
const Bone = ({ className }: { className?: string }) => <Skeleton className={cn("bg-[#efe4da]", className)} />;
const mainClass = "min-h-[calc(100svh-var(--header-h,130px))] bg-[#fcf6f0]";
const loadingProps = { "aria-busy": true, "aria-label": "Ачаалж байна" } as const;

// Дэлгүүр (бараа, материал), сургалтын жагсаалт: зүүн шүүлтүүр + гарчиг + картууд.
export function ListingSkeleton({ media = "square" }: { media?: "square" | "wide" }) {
  return (
    <main className={mainClass} {...loadingProps}>
      <div className="mx-auto grid w-full max-w-[1600px] gap-6 px-6 pb-16 pt-8 lg:grid-cols-[270px_minmax(0,1fr)] lg:gap-10 lg:px-[60px] lg:pt-10">
        <aside className="hidden space-y-3 lg:block">
          <Bone className="h-5 w-32" />
          {Array.from({ length: 7 }, (_, index) => (
            <Bone key={index} className="h-9 w-full rounded-xl" />
          ))}
        </aside>
        <section className="min-w-0">
          <Bone className="h-10 w-64" />
          <Bone className="mt-3 h-4 w-80 max-w-full" />
          <div className={cn("mt-6 grid gap-3 sm:gap-6", media === "square" ? "grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4" : "sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4")}>
            {Array.from({ length: 8 }, (_, index) => (
              <div key={index} className="rounded-[22px] border border-[#ecd3d9] bg-white p-2.5 sm:p-4">
                <Bone className={cn("w-full rounded-[16px]", media === "square" ? "aspect-square" : "aspect-[4/3]")} />
                <Bone className="mt-4 h-3 w-1/3" />
                <Bone className="mt-2 h-4 w-4/5" />
                <Bone className="mt-3 h-4 w-1/4" />
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}

// Бараа, сургалтын дэлгэрэнгүй: breadcrumb + зураг | гарчиг, үнэ, товч.
export function DetailSkeleton() {
  return (
    <main className={mainClass} {...loadingProps}>
      <div className="mx-auto w-full max-w-[1400px] px-6 py-10 lg:px-[60px]">
        <Bone className="h-3 w-64" />
        <div className="mt-8 grid gap-10 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
          <Bone className="aspect-square w-full rounded-[28px]" />
          <div className="space-y-4">
            <Bone className="h-3 w-24" />
            <Bone className="h-10 w-4/5" />
            <Bone className="h-8 w-40" />
            <Bone className="h-20 w-full" />
            <Bone className="h-12 w-full rounded-2xl" />
            <Bone className="h-12 w-full rounded-2xl" />
          </div>
        </div>
      </div>
    </main>
  );
}

// Хичээл үзэх: видео + гарчиг | хичээлийн жагсаалт.
export function LearnSkeleton() {
  return (
    <main className={mainClass} {...loadingProps}>
      <div className="mx-auto grid w-full max-w-[1600px] gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[1fr_380px] lg:px-[60px] lg:py-10">
      <div className="min-w-0">
        <Bone className="h-9 w-24 rounded-full" />
        <Bone className="mt-4 aspect-video w-full rounded-[20px]" />
        <Bone className="mt-5 h-3 w-32" />
        <Bone className="mt-2 h-6 w-2/3" />
      </div>
      <div className="h-fit space-y-3 rounded-[20px] border border-[#eadfd5] bg-white p-5">
        <Bone className="h-4 w-24" />
        {Array.from({ length: 6 }, (_, index) => (
          <Bone key={index} className="h-12 w-full rounded-xl" />
        ))}
      </div>
      </div>
    </main>
  );
}

// Checkout: гарчиг + сагсны жагсаалт | маягт.
export function CheckoutSkeleton() {
  return (
    <main className="flex-1 bg-[#fcf6f0]" {...loadingProps}>
      <div className="mx-auto w-full max-w-[1200px] px-6 py-12 lg:px-10">
        <Bone className="h-12 w-48" />
        <div className="mt-8 grid gap-8 lg:grid-cols-[1.15fr_1fr]">
          <div className="space-y-3 rounded-[24px] border border-[#eadfd5] bg-white p-5">
            {Array.from({ length: 3 }, (_, index) => (
              <div key={index} className="flex items-center gap-4">
                <Bone className="size-16 shrink-0 rounded-xl" />
                <div className="flex-1 space-y-2">
                  <Bone className="h-4 w-2/3" />
                  <Bone className="h-3 w-1/3" />
                </div>
              </div>
            ))}
          </div>
          <div className="space-y-4 rounded-[24px] border border-[#eadfd5] bg-white p-6">
            {Array.from({ length: 4 }, (_, index) => (
              <Bone key={index} className="h-11 w-full rounded-xl" />
            ))}
            <Bone className="h-12 w-full rounded-2xl" />
          </div>
        </div>
      </div>
    </main>
  );
}

// Тусгай skeleton-гүй хуудас (нүүр, бидний тухай, хадгалсан г.м.) болон «Миний булан»-гийн агуулга.
export function ContentSkeleton({ bare = false }: { bare?: boolean }) {
  const body = (
    <div className="space-y-4" {...loadingProps}>
      <Bone className="h-8 w-56" />
      <Bone className="h-4 w-80 max-w-full" />
      <Bone className="h-40 w-full rounded-[24px]" />
      <Bone className="h-40 w-full rounded-[24px]" />
    </div>
  );
  if (bare) return body;
  return (
    <main className={mainClass}>
      <div className="mx-auto w-full max-w-[1400px] px-6 py-10 lg:px-[60px]">{body}</div>
    </main>
  );
}
