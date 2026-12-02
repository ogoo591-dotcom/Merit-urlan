// Header-ийн хоёрдугаар мөр болон "☰ Бүгд" drawer-ийн цэс.
// Бараа, материалын ангилал md_category-д (админ /admin/categories), drawer сервероос уншаад catalogCards()-аар карт болгоно.
// URL-д ангиллын id (/handmade?category=<id>, дээд эсвэл дэд ангилал).
import {
  Award,
  BookOpen,
  CircleHelp,
  Gift,
  GraduationCap,
  Heart,
  Images,
  Info,
  LifeBuoy,
  MessageCircle,
  Rabbit,
  Scissors,
  ShoppingBag,
  Phone,
  Spool,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

import { PATTERNS_OPEN } from "@/lib/site-config";
import type { CategoryNode, ProductType } from "@/types/catalog";

// ---- Ангиллын холбоос ----

export const catalogBase: Record<ProductType, string> = { HANDMADE: "/handmade", MATERIAL: "/materials" };

export function catalogHref(type: ProductType, category: CategoryNode) {
  return `${catalogBase[type]}?category=${category.id}`;
}

// ---- Drawer / header цэс ----

export type NavLink = { label: string; href: string; icon: LucideIcon; external?: boolean };

export type NavCardGroup = { title?: string; links: Array<{ label: string; href: string }> };

// Drawer-ийн карт. href байвал гарчиг нь холбоос; action: "messenger" бол "Чат руу шилжих үү?" цонх гаргана.
export type NavCard = {
  label: string;
  icon: LucideIcon;
  href?: string;
  action?: "messenger";
  // Гарчгийн доорх жижиг текстэн дэд жагсаалт (доошоо цуварна).
  groups?: NavCardGroup[];
  // Жагсаалтыг богиносгосон бол "+N" холбоос (ангиллын бүх бараа руу).
  more?: { label: string; href: string };
};

export type NavSection = {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
  description: string;
  // "cards": картын grid; "courses": бүх сургалтын жагсаалт; "catalog": тухайн төрлийн ангиллын картууд (хоёулаа сервероос уншина).
  layout: "cards" | "courses" | "catalog";
  catalogType?: ProductType;
  cards: NavCard[];
};

// Ангиллын картын дүрс, дэд жагсаалтын хязгаар (эхний limit-ийг харуулж, үлдсэнийг "+N") — ангиллын нэрээр.
// Шинэ эсвэл нэрээ сольсон ангилал анхдагч дүрстэй.
const cardStyle: Record<string, { icon: LucideIcon; limit?: number }> = {
  "Сүлжмэл бүтээгдэхүүн": { icon: Rabbit },
  "Бэлгийн багц": { icon: Gift },
  "Зүү ороосон бүтээл": { icon: Sparkles },
  "Нэхмэлийн утас": { icon: Spool },
  "Туслах материал": { icon: Scissors, limit: 2 },
};
const defaultIcon: Record<ProductType, LucideIcon> = { HANDMADE: Sparkles, MATERIAL: Scissors };

// Гарал үүсэлтэй дэд ангилал (утас) бол «Турк утас / Хятад утас» холбоос — материалын хуудасны "Улс" шүүлтүүр рүү.
function categoryCard(type: ProductType, category: CategoryNode): NavCard {
  const style = cardStyle[category.name] ?? { icon: defaultIcon[type] };
  const href = catalogHref(type, category);
  const origins = [...new Map(category.children.flatMap((sub) => (sub.origin ? [[sub.origin.id, sub.origin] as const] : []))).values()];
  if (origins.length) {
    const noun = category.name.split(" ").pop()?.toLowerCase() ?? "";
    return {
      label: category.name,
      icon: style.icon,
      href,
      groups: [
        {
          links: origins
            .sort((a, b) => a.position - b.position)
            .map((origin) => ({ label: `${origin.name} ${noun}`, href: `${href}&origin=${origin.id}` })),
        },
      ],
    };
  }
  const shown = style.limit ? category.children.slice(0, style.limit) : category.children;
  return {
    label: category.name,
    icon: style.icon,
    href,
    groups: [{ links: shown.map((sub) => ({ label: sub.name, href: catalogHref(type, sub) })) }],
    more: category.children.length > shown.length ? { label: `+${category.children.length - shown.length}`, href } : undefined,
  };
}

export function catalogCards(type: ProductType, categories: CategoryNode[]): NavCard[] {
  const cards = categories.map((category) => categoryCard(type, category));
  return type === "HANDMADE" ? [...cards, { label: "Захиалгаар хийлгэх", icon: MessageCircle, action: "messenger" }] : cards;
}

const allSections: NavSection[] = [
  {
    id: "about",
    label: "Бидний тухай",
    href: "/about",
    icon: Info,
    description: "Merit урлангийн түүх ба бидний тухай",
    layout: "cards",
    cards: [
      { label: "Бидний түүх", href: "/about#story", icon: BookOpen },
      { label: "Зургийн цомог", href: "/#gallery", icon: Images },
      { label: "Яагаад Merit урлан", href: "/about#why", icon: Award },
      { label: "Түгээмэл асуулт", href: "/#faq", icon: CircleHelp },
      { label: "Холбоо барих", icon: Phone, action: "messenger" },
    ],
  },
  {
    id: "products",
    label: "Бүтээгдэхүүн",
    href: "/handmade",
    icon: Gift,
    description: "Гараар урласан бэлэн бүтээгдэхүүн",
    layout: "catalog",
    catalogType: "HANDMADE",
    cards: [],
  },
  {
    id: "supplies",
    label: "Материал",
    href: "/materials",
    icon: Spool,
    description: "Нэхмэлийн утас болон туслах материал",
    layout: "catalog",
    catalogType: "MATERIAL",
    cards: [],
  },
  {
    id: "courses",
    label: "Сургалт",
    href: "/courses",
    icon: GraduationCap,
    description: "Видео сургалт — сургалт бүрийн 1-р хичээл үнэгүй",
    layout: "courses",
    cards: [],
  },
  {
    id: "patterns",
    label: "Схем заавар",
    href: "/patterns",
    icon: BookOpen,
    description: "Орчуулсан үнэгүй болон төлбөртэй схемүүд",
    layout: "cards",
    cards: [
      { label: "Үнэгүй схем", href: "/patterns?access=free", icon: Gift },
      { label: "Төлбөртэй схем", href: "/patterns?access=paid", icon: Award },
    ],
  },
];

export const navSections = allSections.filter((section) => section.id !== "patterns" || PATTERNS_OPEN);

// Drawer-ийн доод хэсгийн туслах холбоосууд.
export const utilityLinks: NavLink[] = [
  { label: "Тусламж", href: "/#faq", icon: LifeBuoy },
  { label: "Хадгалсан", href: "/saved", icon: Heart },
  { label: "Миний захиалгууд", href: "/account/orders", icon: ShoppingBag },
];
