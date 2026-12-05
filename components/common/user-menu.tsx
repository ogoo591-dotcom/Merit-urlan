"use client";

import { useClerk } from "@clerk/nextjs";
import { LogOut, UserRound } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export type UserMenuLink = { href: string; label: string; icon: ReactNode; count?: number };

export function UserAvatar({ name, imageUrl, className }: { name: string; imageUrl: string | null; className?: string }) {
  if (imageUrl) {
    // Clerk-ийн зургийн домэйн next/image-д бүртгэлгүй тул энгийн img.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={imageUrl} alt="" className={cn("size-7 shrink-0 rounded-full object-cover", className)} />;
  }
  return (
    <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-full bg-[#a24456] text-[11px] font-semibold text-white", className)}>
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

// Clerk-ийн UserButton-ий оронд: trigger-ийн агуулгыг children-оор, цэсний холбоосуудыг links-ээр өгнө.
export function UserMenu({
  name,
  links = [],
  triggerClassName,
  children,
}: {
  name: string;
  links?: UserMenuLink[];
  triggerClassName?: string;
  children: ReactNode;
}) {
  const { signOut } = useClerk();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label="Профайлын цэс" className={cn("outline-none", triggerClassName)}>
        {children}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="w-auto max-w-64 min-w-48 rounded-xl p-1 text-[12px]">
        <div className="truncate px-2 py-1.5 text-[#9c8c84]">{name}</div>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link href="/account/profile" />} className="text-[12px] text-[#2f2420]">
          <UserRound aria-hidden /> Профайл
        </DropdownMenuItem>
        {links.map((link) => (
          <DropdownMenuItem key={link.href} render={<Link href={link.href} />} className="text-[12px] text-[#2f2420]">
            {link.icon}
            {link.label}
            {link.count ? (
              <span className="ml-auto min-w-4 rounded-full bg-[#a24456] px-1 text-center text-[9px] leading-4 font-semibold text-white">
                {link.count}
              </span>
            ) : null}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" className="text-[12px]" onClick={() => signOut({ redirectUrl: "/" })}>
          <LogOut aria-hidden /> Гарах
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
