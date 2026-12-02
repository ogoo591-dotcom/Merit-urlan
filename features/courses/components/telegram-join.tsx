import { Send } from "lucide-react";

import { cn } from "@/lib/utils";

// Худалдаж авсан сургалтын төлбөртэй хичээлүүд Telegram группт. url нь зөвхөн эрхтэй хэрэглэгчид серверээс ирнэ.
export function TelegramJoin({ url, className }: { url: string | null; className?: string }) {
  if (!url) {
    return (
      <p className={cn("rounded-2xl bg-[#f7efe9] px-5 py-4 text-[12px] leading-relaxed text-[#7a6b63]", className)}>
        Telegram группын линк удахгүй энд гарна. Яаралтай бол Messenger-ээр холбогдоно уу.
      </p>
    );
  }
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "flex items-center justify-center gap-2 rounded-2xl bg-[#229ed9] px-6 py-4 text-[13px] font-semibold text-white transition hover:bg-[#1b8bc0]",
        className,
      )}
    >
      <Send aria-hidden className="h-4 w-4" /> Telegram группт нэгдэх
    </a>
  );
}
