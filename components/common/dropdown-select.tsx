"use client";

import { ChevronDown } from "lucide-react";

import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export type DropdownOption = { value: string; label: string };

// Сонголт (shadcn DropdownMenu, radio). name өгвөл утга нь hidden input-аар маягтад (server action) очно.
// required: type="hidden" нь шалгалтад ордоггүй тул нуугдмал text input — хоосон бол useFormValidation алдаа гаргана.
export function DropdownSelect({
  name,
  value,
  onChange,
  options,
  disabled,
  required,
  invalid,
  className,
  "aria-labelledby": labelledBy,
}: {
  name?: string;
  value: string;
  onChange: (value: string) => void;
  options: DropdownOption[];
  disabled?: boolean;
  required?: boolean;
  invalid?: boolean;
  className?: string;
  "aria-labelledby"?: string;
}) {
  const selected = options.find((option) => option.value === value);

  return (
    <>
      {name && required ? (
        <input name={name} value={value} required disabled={disabled} onChange={() => {}} tabIndex={-1} aria-hidden className="sr-only" />
      ) : name ? (
        <input type="hidden" name={name} value={value} disabled={disabled} />
      ) : null}
      <DropdownMenu>
        <DropdownMenuTrigger
          disabled={disabled}
          aria-labelledby={labelledBy}
          aria-invalid={invalid || undefined}
          className={cn(
            "flex items-center justify-between gap-2 text-left outline-none data-popup-open:border-primary disabled:cursor-not-allowed disabled:opacity-60",
            className,
          )}
        >
          <span className="truncate">{selected?.label ?? "Сонгох"}</span>
          <ChevronDown aria-hidden className="size-4 shrink-0 text-muted-foreground transition-transform in-data-popup-open:rotate-180" />
        </DropdownMenuTrigger>
        <DropdownMenuContent className="p-1.5">
          <DropdownMenuRadioGroup value={value} onValueChange={(next) => onChange(String(next))}>
            {options.map((option) => (
              <DropdownMenuRadioItem key={option.value} value={option.value} closeOnClick className="rounded-lg py-2 pl-2.5 text-[12px]">
                {option.label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
