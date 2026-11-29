"use client";

import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import type { ReactNode } from "react";

// Эрэмбэлэх боломжтой баганын гарчиг. Дарахад өсөх ↔ буурах солигдоно (эрэмбэ сервер талд).
export function SortButton({ sorted, onToggle, children }: { sorted: false | "asc" | "desc"; onToggle: () => void; children: ReactNode }) {
  const Icon = sorted === "asc" ? ArrowUp : sorted === "desc" ? ArrowDown : ChevronsUpDown;
  return (
    <button
      type="button"
      onClick={onToggle}
      className={`-mx-1.5 inline-flex items-center gap-1 rounded-md px-1.5 py-1 font-medium transition hover:bg-muted hover:text-card-foreground ${sorted ? "text-card-foreground" : ""}`}
    >
      {children}
      <Icon aria-hidden className={`size-3.5 ${sorted ? "" : "opacity-50"}`} />
    </button>
  );
}
