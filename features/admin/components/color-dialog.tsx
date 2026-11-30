"use client";

import { useActionState, useCallback, useEffect, useState, type ComponentProps } from "react";

import { FieldError } from "@/components/common/field-error";
import { FormSubmitButton } from "@/components/common/form-submit-button";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useFormValidation } from "@/hooks/use-form-validation";
import { Notice, dialogFooterClass, dialogHeaderClass, inputClass, labelClass } from "@/features/admin/components/ui";
import { saveColorAction } from "@/server/services/catalog/admin-actions";
import type { ColorOption } from "@/types/catalog";
import type { FormState } from "@/types/forms";

// Өнгө нэмэх / засах (нэр + өнгөний код). trigger-гүй бол open/onOpenChange-ээр (чипийн ⋯ цэснээс) нээнэ.
export function ColorDialog({
  trigger,
  color,
  open: openProp,
  onOpenChange,
}: {
  trigger?: ComponentProps<typeof Button>;
  color?: ColorOption;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [ownOpen, setOwnOpen] = useState(false);
  const open = openProp ?? ownOpen;
  const setOpen = onOpenChange ?? setOwnOpen;
  const close = useCallback(() => setOpen(false), [setOpen]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger ? <DialogTrigger render={<Button {...trigger} />} /> : null}
      <DialogContent className="sm:max-w-sm">
        <DialogHeader className={dialogHeaderClass}>
          <DialogTitle>{color ? color.name : "Шинэ өнгө"}</DialogTitle>
        </DialogHeader>
        <ColorForm color={color} onSuccess={close} />
      </DialogContent>
    </Dialog>
  );
}

function ColorForm({ color, onSuccess }: { color?: ColorOption; onSuccess: () => void }) {
  const [state, action] = useActionState<FormState, FormData>(saveColorAction, {});
  const { errors, formProps } = useFormValidation();
  const [hex, setHex] = useState(color?.hex ?? "#A24456");
  useEffect(() => {
    if (state.ok) onSuccess();
  }, [state, onSuccess]);

  return (
    <form action={action} {...formProps} className="space-y-5">
      {color ? <input type="hidden" name="id" value={color.id} /> : null}
      {state.error ? <Notice tone="error">{state.error}</Notice> : null}
      <label className={labelClass}>
        Нэр
        <input name="name" required maxLength={40} defaultValue={color?.name} placeholder="Ногоон" aria-invalid={!!errors.name} className={inputClass} />
        <FieldError message={errors.name} />
      </label>
      <label className={labelClass}>
        Өнгө
        <span className="flex items-center gap-3">
          <input type="color" value={hex} onChange={(event) => setHex(event.target.value.toUpperCase())} aria-label="Өнгө сонгох" className="h-10 w-14 shrink-0 cursor-pointer rounded-lg border border-border bg-card p-1" />
          <input
            name="hex"
            required
            value={hex}
            onChange={(event) => setHex(event.target.value.toUpperCase())}
            pattern="#[0-9A-Fa-f]{6}"
            maxLength={7}
            aria-invalid={!!errors.hex}
            className={inputClass}
          />
        </span>
        <FieldError message={errors.hex} />
      </label>
      <DialogFooter className={dialogFooterClass}>
        <FormSubmitButton pendingText="Хадгалж байна…">{color ? "Хадгалах" : "Нэмэх"}</FormSubmitButton>
      </DialogFooter>
    </form>
  );
}
