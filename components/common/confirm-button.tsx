"use client";

// Хуучин (window.confirm). Хуудсыг shadcn руу шилжүүлэхдээ common/confirm-dialog.tsx-оор солиод устгана.

import type { ReactNode } from "react";

export function ConfirmButton({ message, className, children }: { message: string; className?: string; children: ReactNode }) {
  return (
    <button
      className={className}
      onClick={(event) => {
        if (!window.confirm(message)) event.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
