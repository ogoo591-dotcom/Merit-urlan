import type { ReactNode } from "react";

import { SiteFooter } from "@/components/layout/site-footer";

// Footer-тэй хуудсууд. Хичээл үзэх (courses/[id]/learn) footer-гүй тул энэ бүлгээс гадна.
export default function MainLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <SiteFooter />
    </>
  );
}
