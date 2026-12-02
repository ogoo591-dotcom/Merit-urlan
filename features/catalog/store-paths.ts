import type { ProductType } from "@/types/catalog";

export const storeMeta: Record<ProductType, { base: string; title: string; description: string }> = {
  HANDMADE: {
    base: "/handmade",
    title: "Бүтээгдэхүүн",
    description: "Гараар урласан сүлжмэл бүтээгдэхүүн, бэлгийн багц, зүү ороосон бүтээл",
  },
  MATERIAL: {
    base: "/materials",
    title: "Материал",
    description: "Хятад, Туркээс оруулж ирсэн нэхмэлийн утас болон туслах материал",
  },
};
