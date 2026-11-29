"use client";

import { cn } from "@/lib/utils";

export type FilterTab = { value?: string; label: string; count?: number };

// Нэг URL параметрээр шүүх таб (төрөл, статус). value undefined = параметргүй ("Бүгд").
export function DataTableFilterTabs({ label, value, options, onChange }: { label: string; value?: string; options: FilterTab[]; onChange: (value?: string) => void }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value ?? "all"}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={cn(
              "h-8 rounded-full px-4 text-[12px] font-medium transition",
              active ? "bg-primary text-primary-foreground" : "bg-card text-card-foreground ring-1 ring-border hover:ring-primary",
            )}
          >
            {option.label}
            {option.count !== undefined ? <span className={active ? "opacity-80" : "text-muted-foreground"}> ({option.count})</span> : null}
          </button>
        );
      })}
    </div>
  );
}
