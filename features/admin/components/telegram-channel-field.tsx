"use client";

import { CheckCircle2, Loader2 } from "lucide-react";
import { useState, useTransition } from "react";

import { FieldError } from "@/components/common/field-error";
import { Button } from "@/components/ui/button";
import { inputClass, labelClass } from "@/features/admin/components/ui";
import { cn } from "@/lib/utils";
import { checkTelegramChannelAction } from "@/server/services/courses/admin-actions";

// Сургалтын маягт: ботын channel ID + «Шалгах» (бот админ, линк үүсгэх/хасах эрхтэй эсэх). Хадгалахад сервер дахин шалгана.
export function TelegramChannelField({ defaultValue }: { defaultValue?: string }) {
  const [value, setValue] = useState(defaultValue ?? "");
  const [result, setResult] = useState<{ title: string } | { error: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const check = () => startTransition(async () => setResult(await checkTelegramChannelAction(value)));

  return (
    <div className={labelClass}>
      <label htmlFor="course-telegram-chat">Telegram channel ID</label>
      <div className="mt-1.5 flex gap-2">
        <input
          id="course-telegram-chat"
          name="telegramChatId"
          value={value}
          onChange={(event) => {
            setValue(event.target.value.trim());
            setResult(null);
          }}
          inputMode="numeric"
          placeholder="Channel ID, ж: -1001234567890"
          aria-invalid={!!result && "error" in result}
          className={cn(inputClass, "mt-0 min-w-0 flex-1")}
        />
        <Button type="button" variant="outline" disabled={!value || pending} onClick={check} className="h-auto">
          {pending ? <Loader2 aria-hidden className="animate-spin" /> : null}
          Шалгах
        </Button>
      </div>
      {result && "title" in result ? (
        <span className="mt-1.5 flex items-center gap-1.5 text-[11px] font-normal text-[#2e7a43]">
          <CheckCircle2 aria-hidden className="size-3.5" /> {result.title}
        </span>
      ) : (
        <FieldError message={result?.error} />
      )}
    </div>
  );
}
