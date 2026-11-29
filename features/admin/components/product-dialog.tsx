"use client";

import { useCallback, useState, type ComponentProps } from "react";

import { Button } from "@/components/ui/button";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ProductForm } from "@/features/admin/components/product-form";
import type { ProductType, StoreProduct } from "@/types/catalog";

// Бүтээгдэхүүн нэмэх (product байхгүй) эсвэл засах dialog. Хаахад форм unmount болж төлөв нь цэвэрлэгдэнэ.
// trigger нь нээх товчны props (server component-оос дамжуулж болохоор элемент биш).
export function ProductDialog({
  trigger,
  product,
  defaultType,
  categories,
  subcategories,
  brands,
}: {
  trigger: ComponentProps<typeof Button>;
  product?: StoreProduct;
  defaultType: ProductType;
  categories: string[];
  subcategories: string[];
  brands: string[];
}) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button {...trigger} />} />
      <DialogContent className="sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>{product ? product.name : "Шинэ бүтээгдэхүүн"}</DialogTitle>
          <DialogDescription>{product ? "Мэдээллээ засаад хадгална уу." : "Гар урлал эсвэл материал нэмнэ."}</DialogDescription>
        </DialogHeader>
        <ProductForm
          product={product}
          defaultType={defaultType}
          categories={categories}
          subcategories={subcategories}
          brands={brands}
          onSuccess={close}
        />
      </DialogContent>
    </Dialog>
  );
}
