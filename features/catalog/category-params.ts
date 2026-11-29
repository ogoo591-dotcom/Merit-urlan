import type { CategoryNode } from "@/types/catalog";

// URL ?category=<id> (дээд эсвэл дэд ангилал) → идэвхтэй модноос олно. Олдохгүй (буруу, нуусан) бол ангилалгүй мэт.
// DB-д шууд өгөхгүй, санах ойн модноос хайдаг тул буруу хэлбэрийн утга алдаа үүсгэхгүй.
export function findCategory(tree: CategoryNode[], id?: string): { top: CategoryNode; sub?: CategoryNode } | undefined {
  if (!id) return undefined;
  for (const top of tree) {
    if (top.id === id) return { top };
    const sub = top.children.find((node) => node.id === id);
    if (sub) return { top, sub };
  }
  return undefined;
}

// Админы тогтоосон дараалал (position); модонд байхгүй нь хамгийн сүүлд.
export function categoryRank(tree: CategoryNode[], id: string) {
  const index = tree.findIndex((node) => node.id === id);
  return index === -1 ? Number.MAX_SAFE_INTEGER : index;
}

export function subRank(tree: CategoryNode[], topId: string, id: string) {
  const index = tree.find((node) => node.id === topId)?.children.findIndex((node) => node.id === id) ?? -1;
  return index === -1 ? Number.MAX_SAFE_INTEGER : index;
}
