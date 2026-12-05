import { Banknote, Bell, BookOpen, GraduationCap, LayoutDashboard, Package, Settings, ShoppingBag, Spool, Tags, type LucideIcon } from "lucide-react";

import { PATTERNS_OPEN } from "@/lib/site-config";

export type AdminBadge = "payments" | "notifications";

export type AdminNavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: AdminBadge;
  newLabel?: string;
  // Гар урлал, материал нэг хуудастай (?type=MATERIAL) тул query-ээр ялгана.
  type?: "HANDMADE" | "MATERIAL";
};

export type AdminNavGroup = { label?: string; items: AdminNavItem[] };

// Админы sidebar ба breadcrumb-ийн ганц эх сурвалж.
export const adminNavGroups: AdminNavGroup[] = [
  { items: [{ href: "/admin", label: "Хянах самбар", icon: LayoutDashboard }] },
  {
    label: "Борлуулалт",
    items: [
      { href: "/admin/payments", label: "Төлбөр", icon: Banknote, badge: "payments" },
      { href: "/admin/orders", label: "Захиалгууд", icon: ShoppingBag },
    ],
  },
  {
    label: "Бүтээгдэхүүн",
    items: [
      { href: "/admin/categories", label: "Ангилал", icon: Tags },
      { href: "/admin/products", label: "Гар урлал", icon: Package, type: "HANDMADE" },
      { href: "/admin/products?type=MATERIAL", label: "Материал", icon: Spool, type: "MATERIAL" },
    ],
  },
  {
    label: "Контент",
    items: [
      { href: "/admin/courses", label: "Сургалт", icon: GraduationCap },
      ...(PATTERNS_OPEN ? [{ href: "/admin/patterns", label: "Схем", icon: BookOpen, newLabel: "Шинэ схем" }] : []),
    ],
  },
];

export const adminFooterNav: AdminNavItem[] = [
  { href: "/admin/notifications", label: "Мэдэгдэл", icon: Bell, badge: "notifications" },
  { href: "/admin/settings", label: "Тохиргоо", icon: Settings },
];

const basePath = (href: string) => href.split("?")[0];

export function isAdminNavActive(item: AdminNavItem, pathname: string, type: string | null) {
  const base = basePath(item.href);
  if (base === "/admin") return pathname === "/admin";
  if (pathname !== base && !pathname.startsWith(`${base}/`)) return false;
  if (item.type) return (type === "MATERIAL" ? "MATERIAL" : "HANDMADE") === item.type;
  return true;
}

export type AdminCrumb = { label: string; href?: string };

// Жишээ: /admin/orders/1024 → Борлуулалт › Захиалгууд › #1024
export function adminBreadcrumbs(pathname: string, type: string | null): AdminCrumb[] {
  for (const group of [...adminNavGroups, { items: adminFooterNav }]) {
    const item = group.items.find((entry) => isAdminNavActive(entry, pathname, type));
    if (!item) continue;

    const crumbs: AdminCrumb[] = group.label ? [{ label: group.label }] : [];
    const rest = pathname.slice(basePath(item.href).length).split("/").filter(Boolean);
    if (!rest.length) return [...crumbs, { label: item.label }];

    const [segment] = rest;
    const detail =
      rest.at(-1) === "members" ? "Гишүүд" : segment === "new" ? (item.newLabel ?? "Шинэ") : item.href === "/admin/orders" ? `#${segment}` : "Засах";
    return [...crumbs, { label: item.label, href: item.href }, { label: detail }];
  }
  return [{ label: "Хянах самбар", href: "/admin" }];
}
