import { auth } from "@clerk/nextjs/server";
import type { ReactNode } from "react";

import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { AccountNav } from "@/features/account/components/account-nav";

// «Миний булан»: профайл, захиалга, мэдэгдэл нэг цэстэй (компьютерт зүүн самбар, утсанд дээд таб).
export default async function AccountLayout({ children }: { children: ReactNode }) {
  await auth.protect();

  return (
    <>
      <SiteHeader />
      <main className="min-h-[calc(100svh-var(--header-h,130px))] bg-[#fcf6f0] px-6 py-12 lg:px-[60px]">
        <div className="mx-auto w-full max-w-[1100px]">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#a24456]">Миний булан</p>
          <div className="mt-3 grid gap-8 lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-12">
            <AccountNav />
            <div className="min-w-0">{children}</div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
