"use client";

import { useState, type ComponentProps, type ReactNode } from "react";

import { FormSubmitButton } from "@/components/common/form-submit-button";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

// Буцаах боломжгүй үйлдлийг (устгах г.м.) баталгаажуулж server action-ийг дуудна. fields нь action-д очих hidden утгууд.
// trigger нь нээх товчны props (server component-оос дамжуулж болохоор элемент биш).
export function ConfirmDialog({
  trigger,
  title,
  description,
  confirmLabel = "Устгах",
  confirmVariant = "destructive",
  action,
  fields,
}: {
  trigger: ComponentProps<typeof Button>;
  title: string;
  description?: ReactNode;
  confirmLabel?: string;
  confirmVariant?: "default" | "destructive";
  action: (formData: FormData) => Promise<void>;
  fields: Record<string, string>;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button {...trigger} />} />
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>
        <form
          action={async (formData) => {
            await action(formData);
            setOpen(false);
          }}
        >
          {Object.entries(fields).map(([name, value]) => (
            <input key={name} type="hidden" name={name} value={value} />
          ))}
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Болих</DialogClose>
            <FormSubmitButton variant={confirmVariant} pendingText="Түр хүлээнэ үү…">
              {confirmLabel}
            </FormSubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
