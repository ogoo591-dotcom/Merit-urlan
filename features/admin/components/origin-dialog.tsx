"use client";

import { useActionState, useCallback, useEffect, useState, type ComponentProps } from "react";

import { FieldError } from "@/components/common/field-error";
import { FormSubmitButton } from "@/components/common/form-submit-button";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useFormValidation } from "@/hooks/use-form-validation";
import { Notice, dialogFooterClass, dialogHeaderClass, inputClass, labelClass } from "@/features/admin/components/ui";
import { saveOriginAction } from "@/server/services/catalog/admin-actions";
import type { OriginOption } from "@/types/catalog";
import type { FormState } from "@/types/forms";

// Гарал үүсэл нэмэх / засах (зөвхөн нэр). trigger-гүй бол open/onOpenChange-ээр (чипийн ⋯ цэснээс) нээнэ.
export function OriginDialog({
  trigger,
  origin,
  open: openProp,
  onOpenChange,
}: {
  trigger?: ComponentProps<typeof Button>;
  origin?: OriginOption;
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
          <DialogTitle>{origin ? origin.name : "Шинэ гарал үүсэл"}</DialogTitle>
        </DialogHeader>
        <OriginForm origin={origin} onSuccess={close} />
      </DialogContent>
    </Dialog>
  );
}

function OriginForm({ origin, onSuccess }: { origin?: OriginOption; onSuccess: () => void }) {
  const [state, action] = useActionState<FormState, FormData>(saveOriginAction, {});
  const { errors, formProps } = useFormValidation();
  useEffect(() => {
    if (state.ok) onSuccess();
  }, [state, onSuccess]);

  return (
    <form action={action} {...formProps} className="space-y-5">
      {origin ? <input type="hidden" name="id" value={origin.id} /> : null}
      {state.error ? <Notice tone="error">{state.error}</Notice> : null}
      <label className={labelClass}>
        Нэр
        <input name="name" required maxLength={40} defaultValue={origin?.name} placeholder="Солонгос" aria-invalid={!!errors.name} className={inputClass} />
        <FieldError message={errors.name} />
      </label>
      <DialogFooter className={dialogFooterClass}>
        <FormSubmitButton pendingText="Хадгалж байна…">{origin ? "Хадгалах" : "Нэмэх"}</FormSubmitButton>
      </DialogFooter>
    </form>
  );
}
