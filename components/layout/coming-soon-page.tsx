import { Hourglass } from "lucide-react";
import Link from "next/link";

import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

// Хаалттай хэсгийн хуудас (lib/site-config.ts-ийн тохиргоогоор).
export function ComingSoonPage({ title }: { title: string }) {
  return (
    <>
      <SiteHeader />
      <main className="flex min-h-[calc(100svh-var(--header-h,130px))] items-center justify-center bg-[#fcf6f0] px-6 py-16">
        <div className="max-w-[460px] text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#f7e9ec] text-[#a24456]">
            <Hourglass aria-hidden className="h-6 w-6" />
          </span>
          <p className="mt-6 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#7a6b63]">Тун удахгүй</p>
          <h1 className="mt-3 font-serif text-[34px] leading-tight text-[#2f2420] lg:text-[40px]">{title}</h1>
          <p className="mt-4 text-[13px] leading-[1.9] text-[#7a6b63]">Энэ хэсэгт хөгжүүлэлт хийгдэж байна.</p>
          <Link
            href="/"
            className="mt-8 inline-flex items-center justify-center rounded-2xl bg-[#a24456] px-6 py-3.5 text-[13px] font-semibold text-white transition hover:bg-[#8a3748]"
          >
            Нүүр хуудас руу буцах
          </Link>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
