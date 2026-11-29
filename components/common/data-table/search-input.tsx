"use client";

import { Search } from "lucide-react";
import { useEffect, useRef } from "react";

import { Input } from "@/components/ui/input";

// Бичихээ зогсоосноос 300ms-ийн дараа хайна. Uncontrolled — URL-ийн хариу ирэхэд бичиж байгаа текст дарагдахгүй.
export function DataTableSearch({ value, placeholder, onSearch }: { value: string; placeholder: string; onSearch: (value: string) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Back/forward г.м. гаднаас q солигдвол (бичиж байх үед биш) талбарыг шинэчилнэ.
  useEffect(() => {
    const input = inputRef.current;
    if (input && document.activeElement !== input && input.value !== value) input.value = value;
  }, [value]);

  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <div className="relative w-full sm:w-64">
      <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
      <Input
        ref={inputRef}
        type="search"
        defaultValue={value}
        placeholder={placeholder}
        aria-label={placeholder}
        className="pl-8"
        onChange={(event) => {
          const next = event.target.value.trim();
          clearTimeout(timer.current);
          timer.current = setTimeout(() => onSearch(next), 300);
        }}
      />
    </div>
  );
}
