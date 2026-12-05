"use client";

import { Loader2, Send } from "lucide-react";
import { useState } from "react";

import { cn } from "@/lib/utils";
import { joinCourseTelegram } from "@/server/services/courses/actions";
import type { TelegramAccess } from "@/types/courses";

const buttonClass =
  "flex w-full items-center justify-center gap-2 rounded-2xl bg-[#229ed9] px-6 py-4 text-[13px] font-semibold text-white transition hover:bg-[#1b8bc0] disabled:opacity-60";

// Худалдаж авсан сургалтын төлбөртэй хичээлүүд Telegram-д. access нь зөвхөн эрхтэй хэрэглэгчид серверээс ирнэ.
// bot: дарах бүрд тухайн хүнд 1 хүн, 15 минутын линк үүсгээд Telegram руу шилжүүлнэ.
export function TelegramJoin({ access, className }: { access: TelegramAccess; className?: string }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();

  if (!access) {
    return (
      <p className={cn("rounded-2xl bg-[#f7efe9] px-5 py-4 text-[12px] leading-relaxed text-[#7a6b63]", className)}>
        Telegram группын линк удахгүй энд гарна. Яаралтай бол Messenger-ээр холбогдоно уу.
      </p>
    );
  }

  if (access.kind === "link") {
    return (
      <a href={access.url} target="_blank" rel="noopener noreferrer" className={cn(buttonClass, className)}>
        <Send aria-hidden className="h-4 w-4" /> Telegram группт нэгдэх
      </a>
    );
  }

  const join = async () => {
    setPending(true);
    setError(undefined);
    const result = await joinCourseTelegram(access.courseId).catch(() => ({ error: "Холбогдож чадсангүй. Дахин оролдоно уу." }));
    if ("url" in result) {
      window.location.assign(result.url);
      return;
    }
    setError(result.error);
    setPending(false);
  };

  return (
    <div>
      <button type="button" onClick={join} disabled={pending} className={cn(buttonClass, className)}>
        {pending ? <Loader2 aria-hidden className="h-4 w-4 animate-spin" /> : <Send aria-hidden className="h-4 w-4" />}
        Telegram группт нэгдэх
      </button>
      {error ? (
        <p role="alert" className="mt-2 text-[11px] leading-relaxed text-[#a33a3a]">
          {error}
        </p>
      ) : null}
    </div>
  );
}
