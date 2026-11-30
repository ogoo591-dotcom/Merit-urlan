"use client";

import { useCallback, useState, type ComponentProps } from "react";

import { Button } from "@/components/ui/button";

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { dialogHeaderClass } from "@/features/admin/components/ui";
import { ProductForm } from "@/features/admin/components/product-form";
import { productTypeLabels, type BrandOption, type CategoryTrees, type ColorOption, type OriginOption, type ProductType, type StoreProduct } from "@/types/catalog";

// Бүтээгдэхүүн нэмэх (product байхгүй) эсвэл засах dialog. Хаахад форм unmount болж төлөв нь цэвэрлэгдэнэ.
// trigger нь нээх товчны props (server component-оос дамжуулж болохоор элемент биш). trigger-гүй бол open/onOpenChange-ээр (⋯ цэснээс).
export function ProductDialog({
  trigger,
  open: openProp,
  onOpenChange,
  product,
  defaultType,
  categories,
  brands,
  origins,
  colors,
}: {
  trigger?: ComponentProps<typeof Button>;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  product?: StoreProduct;
  defaultType: ProductType;
  categories: CategoryTrees;
  brands: BrandOption[];
  origins: OriginOption[];
  colors: ColorOption[];
}) {
  const [ownOpen, setOwnOpen] = useState(false);
  const open = openProp ?? ownOpen;
  const setOpen = onOpenChange ?? setOwnOpen;
  const close = useCallback(() => setOpen(false), [setOpen]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger ? <DialogTrigger render={<Button {...trigger} />} /> : null}
      <DialogContent className="sm:max-w-4xl">
        <DialogHeader className={dialogHeaderClass}>
          <DialogTitle>{product ? product.name : `Шинэ ${productTypeLabels[defaultType].toLowerCase()}`}</DialogTitle>
        </DialogHeader>
        <ProductForm
          product={product}
          defaultType={defaultType}
          categories={categories}
          brands={brands}
          origins={origins}
          colors={colors}
          onSuccess={close}
        />
      </DialogContent>
    </Dialog>
  );
}
