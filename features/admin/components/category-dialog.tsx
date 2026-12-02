"use client";

import { useActionState, useCallback, useEffect, useState, type ComponentProps } from "react";

import { DropdownSelect, type DropdownOption } from "@/components/common/dropdown-select";
import { FieldError } from "@/components/common/field-error";
import { FormSubmitButton } from "@/components/common/form-submit-button";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useFormValidation } from "@/hooks/use-form-validation";
import { Notice, dialogFooterClass, dialogHeaderClass, hintClass, inputClass, labelClass } from "@/features/admin/components/ui";
import { saveCategoryAction } from "@/server/services/catalog/admin-actions";
import type { AdminCategoryNode, OriginOption, ProductType } from "@/types/catalog";
import type { FormState } from "@/types/forms";

type ParentOption = { id: string; name: string };

type CategoryDialogProps = {
  // trigger-гүй бол open/onOpenChange-ээр (мөрийн dropdown цэснээс) нээнэ.
  trigger?: ComponentProps<typeof Button>;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  type: ProductType;
  // Эцэг болж болох дээд түвшний ангиллууд (ижил төрлийн).
  parents: ParentOption[];
  origins: OriginOption[];
  category?: AdminCategoryNode;
  defaultParentId?: string;
};

// Ангилал нэмэх / засах. Хаахад форм unmount болж төлөв цэвэрлэгдэнэ.
export function CategoryDialog({ trigger, open: openProp, onOpenChange, ...props }: CategoryDialogProps) {
  const [ownOpen, setOwnOpen] = useState(false);
  const open = openProp ?? ownOpen;
  const setOpen = onOpenChange ?? setOwnOpen;
  const close = useCallback(() => setOpen(false), [setOpen]);
  const { category, defaultParentId } = props;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger ? <DialogTrigger render={<Button {...trigger} />} /> : null}
      <DialogContent className="sm:max-w-lg">
        <DialogHeader className={dialogHeaderClass}>
          <DialogTitle>{category ? category.name : defaultParentId ? "Шинэ дэд ангилал" : "Шинэ ангилал"}</DialogTitle>
        </DialogHeader>
        <CategoryForm {...props} onSuccess={close} />
      </DialogContent>
    </Dialog>
  );
}

function CategoryForm({
  type,
  parents,
  origins,
  category,
  defaultParentId,
  onSuccess,
}: Omit<CategoryDialogProps, "trigger" | "open" | "onOpenChange"> & { onSuccess: () => void }) {
  const [state, action] = useActionState<FormState, FormData>(saveCategoryAction, {});
  const { errors, formProps } = useFormValidation();
  const [parentId, setParentId] = useState(category?.parentId ?? defaultParentId ?? "");
  const [originId, setOriginId] = useState(category?.origin?.id ?? "");
  const hasChildren = !!category?.children.length;

  useEffect(() => {
    if (state.ok) onSuccess();
  }, [state, onSuccess]);

  const parentOptions: DropdownOption[] = [
    { value: "", label: "— Дээд түвшин —" },
    ...parents.filter((item) => item.id !== category?.id).map((item) => ({ value: item.id, label: item.name })),
  ];
  const originOptions: DropdownOption[] = [
    { value: "", label: "—" },
    ...origins.map((origin) => ({ value: origin.id, label: origin.isActive ? origin.name : `${origin.name} (нуусан)` })),
  ];

  return (
    <form action={action} {...formProps} className="space-y-5">
      {category ? <input type="hidden" name="id" value={category.id} /> : null}
      <input type="hidden" name="type" value={type} />
      {state.error ? <Notice tone="error">{state.error}</Notice> : null}

      <label className={labelClass}>
        Нэр
        <input name="name" required maxLength={80} defaultValue={category?.name} aria-invalid={!!errors.name} className={inputClass} />
        <FieldError message={errors.name} />
      </label>

      <div className={labelClass}>
        <span id="category-parent-label">Эцэг ангилал</span>
        <DropdownSelect
          name="parentId"
          value={parentId}
          onChange={setParentId}
          options={parentOptions}
          disabled={hasChildren}
          aria-labelledby="category-parent-label"
          className={inputClass}
        />
        {hasChildren ? <span className={hintClass}>Дэд ангилалтай тул дээд түвшинд үлдэнэ.</span> : null}
      </div>

      {type === "MATERIAL" ? (
        <div className={labelClass}>
          <span id="category-origin-label">Гарал үүсэл</span>
          <DropdownSelect
            name="originId"
            value={originId}
            onChange={setOriginId}
            options={originOptions}
            aria-labelledby="category-origin-label"
            className={inputClass}
          />
        </div>
      ) : null}

      <label className="flex cursor-pointer items-center gap-3 text-[12px] text-[#4a3b35]">
        <input type="checkbox" name="isActive" defaultChecked={category?.isActive ?? true} className="size-4 accent-[#a24456]" />
        Дэлгүүрт харагдах
        <span className="text-[11px] text-[#9c8c84]">(нуусан ангиллын бараа жагсаалтад гарахгүй, шууд линк ажиллана)</span>
      </label>

      <DialogFooter className={dialogFooterClass}>
        <FormSubmitButton pendingText="Хадгалж байна…">{category ? "Өөрчлөлт хадгалах" : "Нэмэх"}</FormSubmitButton>
      </DialogFooter>
    </form>
  );
}
