import { Bell, ChevronDown, ExternalLink, Menu, PanelLeft } from "lucide-react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import { UserAvatar, UserMenu } from "@/components/common/user-menu";
import { buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AdminBreadcrumb } from "@/features/admin/components/admin-breadcrumb";
import { AdminSidebar } from "@/features/admin/components/admin-sidebar";
import { getAdminUser } from "@/server/auth";
import { countUnread } from "@/server/services/notifications/queries";
import { countPendingPayments } from "@/server/services/payments/queries";

export const metadata: Metadata = { title: "Админ | Merit Studio" };

// Middleware аль хэдийн шалгасан ч layout, хуудас, action бүр дахин шалгана.
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const admin = await getAdminUser();

  if (!admin) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#fcf6f0] px-6 text-center">
        <h1 className="text-[20px] font-semibold text-[#2f2420]">Хандах эрхгүй</h1>
        <p className="max-w-sm text-[12px] text-[#7a6b63]">Энэ хэсэгт зөвхөн админ эрхтэй хэрэглэгч орно.</p>
        <Link href="/" className="rounded-xl bg-[#a24456] px-6 py-3 text-[12px] font-semibold text-white">
          Нүүр хуудас руу буцах
        </Link>
      </main>
    );
  }

  const [unread, pendingPayments, cookieStore] = await Promise.all([
    countUnread({ admin: true }),
    countPendingPayments(),
    cookies(),
  ]);
  // Sidebar хураасан эсэхийг shadcn sidebar cookie-д хадгалдаг.
  const sidebarOpen = cookieStore.get("sidebar_state")?.value !== "false";
  const adminName = admin.fullName ?? admin.primaryEmailAddress?.emailAddress ?? "Админ";

  return (
    <TooltipProvider>
      {/* Апп хэлбэр: header, sidebar хөдөлгөөнгүй, зөвхөн контент дотроо scroll хийнэ (Mac-ийн уян scroll-д зай гарахгүй). */}
      <SidebarProvider
        defaultOpen={sidebarOpen}
        className="h-svh flex-col overflow-hidden bg-[#f7f3ef] text-[#2f2420] [--header-height:3.5rem]"
      >
        <header className="z-20 flex h-(--header-height) shrink-0 items-center gap-2 border-b border-[#eadfd5] bg-white px-3 sm:px-4">
          <SidebarTrigger className="md:hidden">
            <Menu aria-hidden />
            <span className="sr-only">Цэс нээх</span>
          </SidebarTrigger>
          <Link href="/admin" className="flex items-center gap-2">
            <Image src="/Logo.png" alt="Merit Studio лого" width={64} height={64} className="size-8 rounded-full object-cover" priority />
            <span className="font-serif text-[18px]">Merit Studio</span>
          </Link>
          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            <Link
              href="/admin/notifications"
              aria-label={unread ? `Мэдэгдэл, уншаагүй ${unread}` : "Мэдэгдэл"}
              className={`${buttonVariants({ variant: "ghost", size: "icon-sm" })} relative text-[#7a6b63]`}
            >
              <Bell aria-hidden />
              {unread > 0 ? (
                <span className="absolute -top-1 -right-1 min-w-4 rounded-full bg-[#a24456] px-1 text-center text-[9px] leading-4 font-semibold text-white">
                  {unread}
                </span>
              ) : null}
            </Link>
            <Link href="/" className={`${buttonVariants({ variant: "ghost", size: "sm" })} hidden font-normal text-[#7a6b63] sm:inline-flex`}>
              <ExternalLink aria-hidden /> Урлан
            </Link>
            <UserMenu
              name={adminName}
              triggerClassName="flex h-9 items-center gap-2 rounded-xl px-1.5 pr-2.5 text-[12px] font-semibold text-[#2f2420] hover:bg-[#f7f3ef] focus-visible:ring-2 focus-visible:ring-[#a24456]/30 data-popup-open:bg-[#f7f3ef]"
            >
              <UserAvatar name={adminName} imageUrl={admin.hasImage ? admin.imageUrl : null} />
              <span className="hidden max-w-40 truncate md:inline">{adminName}</span>
              <ChevronDown aria-hidden className="size-4 text-[#9c8c84]" />
            </UserMenu>
          </div>
        </header>

        <div className="flex min-h-0 flex-1">
          <AdminSidebar counts={{ payments: pendingPayments, notifications: unread }} />
          {/* scroll-pt: хуудас солиход Next scrollIntoView хийхэд контент breadcrumb-ийн доор хаагдахгүй. */}
          <SidebarInset className="min-w-0 scroll-pt-20 overflow-y-auto overscroll-contain bg-[#f7f3ef]">
            <div className="sticky top-0 z-10 flex h-12 shrink-0 items-center gap-2 border-b border-[#eadfd5] bg-white px-3 sm:px-4">
              <SidebarTrigger className="hidden text-[#7a6b63] md:inline-flex">
                <PanelLeft aria-hidden />
                <span className="sr-only">Цэс хураах</span>
              </SidebarTrigger>
              <Separator orientation="vertical" className="mr-1 hidden h-4 self-center! bg-[#eadfd5] md:block" />
              <AdminBreadcrumb />
            </div>
            <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-8">{children}</div>
          </SidebarInset>
        </div>
      </SidebarProvider>
    </TooltipProvider>
  );
}
