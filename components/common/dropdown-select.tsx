"use client";

import { ChevronDown } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export type DropdownOption = { value: string; label: string };
// Бүлэг: гарчиг нь сонгогдохгүй, сонгосон үед товчинд «Бүлэг / Сонголт» гэж харагдана.
export type DropdownOptionGroup = { label: string; options: DropdownOption[] };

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
  options: Array<DropdownOption | DropdownOptionGroup>;
  disabled?: boolean;
  required?: boolean;
  invalid?: boolean;
  className?: string;
  "aria-labelledby"?: string;
}) {
  const flat = options.flatMap((entry) =>
    "options" in entry ? entry.options.map((option) => ({ ...option, display: `${entry.label} / ${option.label}` })) : [{ ...entry, display: entry.label }],
  );
  const selected = flat.find((option) => option.value === value);
  const item = (option: DropdownOption, nested = false) => (
    <DropdownMenuRadioItem key={option.value} value={option.value} closeOnClick className={cn("rounded-lg py-2 text-[12px]", nested ? "pl-5" : "pl-2.5")}>
      {option.label}
    </DropdownMenuRadioItem>
  );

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
          <span className="truncate">{selected?.display ?? "Сонгох"}</span>
          <ChevronDown aria-hidden className="size-4 shrink-0 text-muted-foreground transition-transform in-data-popup-open:rotate-180" />
        </DropdownMenuTrigger>
        <DropdownMenuContent className="p-1.5">
          <DropdownMenuRadioGroup value={value} onValueChange={(next) => onChange(String(next))}>
            {options.map((entry) =>
              "options" in entry ? (
                <DropdownMenuGroup key={`group:${entry.label}`}>
                  <DropdownMenuLabel className="px-2.5 pt-2 text-[11px]">{entry.label}</DropdownMenuLabel>
                  {entry.options.map((option) => item(option, true))}
                </DropdownMenuGroup>
              ) : (
                item(entry)
              ),
            )}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
