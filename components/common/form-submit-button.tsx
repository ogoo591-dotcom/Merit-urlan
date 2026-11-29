"use client";

import { Loader2 } from "lucide-react";
import type { ComponentProps } from "react";
import { useFormStatus } from "react-dom";

import { Button } from "@/components/ui/button";

// Маягтын submit товч: server action ажиллаж байх үед идэвхгүй болж spinner харуулна.
export function FormSubmitButton({
  children,
  pendingText,
  disabled,
  ...props
}: Omit<ComponentProps<typeof Button>, "type"> & { pendingText?: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending || disabled} {...props}>
      {pending ? <Loader2 aria-hidden className="animate-spin" /> : null}
      {pending && pendingText ? pendingText : children}
    </Button>
  );
}
