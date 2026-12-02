"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
  useSidebar,
} from "@/components/ui/sidebar";
import { adminFooterNav, adminNavGroups, isAdminNavActive, type AdminBadge, type AdminNavItem } from "@/features/admin/navigation";
import { ExternalLink } from "lucide-react";

const badgeTone: Record<AdminBadge, string> = { payments: "bg-[#d97706]", notifications: "bg-[#a24456]" };

const itemClass =
  "h-9 gap-3 rounded-xl px-3 text-[12px] data-active:bg-accent data-active:font-semibold data-active:text-primary";

export function AdminSidebar({ counts }: { counts: Record<AdminBadge, number> }) {
  const pathname = usePathname();
  const type = useSearchParams().get("type");
  const { isMobile, setOpenMobile } = useSidebar();

  // Утсан дээр цэс сонгоход sheet хаагдана.
  const closeOnMobile = () => {
    if (isMobile) setOpenMobile(false);
  };

  const renderItem = (item: AdminNavItem) => {
    const Icon = item.icon;
    const count = item.badge ? counts[item.badge] : 0;
    return (
      <SidebarMenuItem key={item.href}>
        <SidebarMenuButton
          isActive={isAdminNavActive(item, pathname, type)}
          tooltip={count ? `${item.label} (${count})` : item.label}
          className={itemClass}
          render={<Link href={item.href} onClick={closeOnMobile} />}
        >
          <Icon aria-hidden />
          <span>{item.label}</span>
          {item.badge && count ? (
            <span
              aria-hidden
              className={`absolute top-1.5 right-1.5 hidden size-2 rounded-full group-data-[collapsible=icon]:block ${badgeTone[item.badge]}`}
            />
          ) : null}
        </SidebarMenuButton>
        {item.badge && count ? (
          <SidebarMenuBadge
            className={`top-2! right-2 rounded-full text-[10px] font-semibold text-white! ${badgeTone[item.badge]}`}
          >
            {count}
          </SidebarMenuBadge>
        ) : null}
      </SidebarMenuItem>
    );
  };

  return (
    <Sidebar collapsible="icon" className="top-(--header-height) h-[calc(100svh-var(--header-height))]! border-sidebar-border">
      <SidebarContent className="pt-3">
        {adminNavGroups.map((group, index) => (
          <SidebarGroup key={group.label ?? index} className="py-1">
            {group.label ? (
              <SidebarGroupLabel className="h-7 px-3 text-[10px] font-semibold tracking-[0.12em] text-[#9c8c84] uppercase">
                {group.label}
              </SidebarGroupLabel>
            ) : null}
            <SidebarGroupContent>
              <SidebarMenu className="gap-0.5">{group.items.map(renderItem)}</SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarSeparator className="mx-3" />
      <SidebarFooter className="pb-4">
        <SidebarMenu className="gap-0.5">
          {adminFooterNav.map(renderItem)}
          <SidebarMenuItem>
            <SidebarMenuButton tooltip="Сайт руу буцах" className={itemClass} render={<Link href="/" />}>
              <ExternalLink aria-hidden />
              <span>Сайт руу буцах</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
