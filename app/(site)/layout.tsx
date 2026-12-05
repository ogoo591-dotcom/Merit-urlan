import type { ReactNode } from "react";

import { SiteHeader } from "@/components/layout/site-header";

// Нийтийн сайт: header нь хуудас солигдоход дахин үүсэхгүй (цэс, сагс, мэдэгдлийн төлөв хадгалагдана).
export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SiteHeader />
      {children}
    </>
  );
}
