"use client";

import { useClerk } from "@clerk/nextjs";
import { Bell, History, LogOut, ShoppingBag, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/account/profile", label: "Хувийн мэдээлэл", icon: UserRound },
  { href: "/account/orders", label: "Миний захиалгууд", icon: ShoppingBag },
  { href: "/account/order-history", label: "Захиалгын түүх", icon: History },
  { href: "/account/notifications", label: "Мэдэгдэл", icon: Bell },
];

const itemClass = "flex shrink-0 items-center gap-2.5 rounded-xl px-4 py-2.5 text-[12px] font-medium transition";

export function AccountNav() {
  const pathname = usePathname();
  const { signOut } = useClerk();

  return (
    <nav aria-label="Миний булан" className="-mx-6 overflow-x-auto px-6 lg:mx-0 lg:overflow-visible lg:px-0">
      <ul className="flex gap-2 lg:sticky lg:top-[calc(var(--header-h,130px)+24px)] lg:flex-col lg:gap-1">
        {links.map(({ href, label, icon: Icon }) => {
          const active = pathname.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`${itemClass} ${
                  active ? "bg-[#3d302c] text-white" : "bg-white text-[#4a3b35] ring-1 ring-[#eadfd5] hover:text-[#a24456] lg:bg-transparent lg:ring-0"
                }`}
              >
                <Icon aria-hidden className="h-4 w-4" />
                {label}
              </Link>
            </li>
          );
        })}
        <li className="hidden border-t border-[#eadfd5] pt-1 lg:mt-2 lg:block">
          <button
            type="button"
            onClick={() => signOut({ redirectUrl: "/" })}
            className={`${itemClass} w-full text-[#a33a3a] hover:bg-[#fbeaea]`}
          >
            <LogOut aria-hidden className="h-4 w-4" />
            Гарах
          </button>
        </li>
      </ul>
    </nav>
  );
}
