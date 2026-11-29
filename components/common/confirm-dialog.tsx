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
// trigger нь нээх товчны props (server component-оос дамжуулж болохоор элемент биш). trigger-гүй бол open/onOpenChange-ээр (dropdown цэснээс) нээнэ.
export function ConfirmDialog({
  trigger,
  title,
  description,
  confirmLabel = "Устгах",
  confirmVariant = "destructive",
  action,
  fields,
  open: openProp,
  onOpenChange,
}: {
  trigger?: ComponentProps<typeof Button>;
  title: string;
  description?: ReactNode;
  confirmLabel?: string;
  confirmVariant?: "default" | "destructive";
  action: (formData: FormData) => Promise<void>;
  fields: Record<string, string>;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [ownOpen, setOwnOpen] = useState(false);
  const open = openProp ?? ownOpen;
  const setOpen = onOpenChange ?? setOwnOpen;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger ? <DialogTrigger render={<Button {...trigger} />} /> : null}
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
