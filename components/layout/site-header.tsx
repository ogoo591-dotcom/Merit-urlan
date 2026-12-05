"use client";

import { useUser } from "@clerk/nextjs";
import Image from "next/image";
import Link from "next/link";
import { Bell, Heart, Menu, ShieldCheck, ShoppingBag, ShoppingCart, User } from "lucide-react";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

import { UserAvatar, UserMenu } from "@/components/common/user-menu";
import { AllMenuDrawer } from "@/components/layout/all-menu-drawer";
import { useAuthModal } from "@/features/auth/components/auth-modal-provider";
import { CartPopover } from "@/features/cart/components/cart-popover";
import { useCart } from "@/features/cart/components/cart-provider";
import { useSaved } from "@/features/saved/components/saved-provider";
import { getViewerStatus } from "@/server/services/notifications/actions";
import { navSections } from "@/lib/navigation";

// Дээд мөрийн баруун талын дүрс + доорх жижиг текст.
const headerActionClass =
  "relative flex min-w-[52px] flex-col items-center gap-1 text-[#2f2420] transition hover:text-[#a24456]";

function ActionLabel({ children }: { children: ReactNode }) {
  return <span className="hidden text-[10px] font-medium leading-none sm:block">{children}</span>;
}

function CountBadge({ count }: { count: number }) {
  return (
    <span className="absolute -top-1.5 right-2 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#a24456] px-1 text-[9px] font-semibold leading-none text-white">
      {count}
    </span>
  );
}

function isActivePath(pathname: string, href: string) {
  const path = href.split(/[?#]/)[0];
  return path !== "/" && (pathname === path || pathname.startsWith(`${path}/`));
}

export function SiteHeader() {
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { isSignedIn, user } = useUser();
  const userName = user?.fullName ?? user?.primaryEmailAddress?.emailAddress ?? "Хэрэглэгч";
  // Админ эсэх (session token-ий role) болон уншаагүй мэдэгдлийн тоог серверээс авна.
  const [viewer, setViewer] = useState({ isAdmin: false, unread: 0 });
  const isAdmin = isSignedIn ? viewer.isAdmin : false;
  const unread = isSignedIn ? viewer.unread : 0;
  const { openAuth } = useAuthModal();
  const { items } = useCart();
  const savedCount = useSaved().items.length;
  const cartCount = items.reduce((total, item) => total + item.quantity, 0);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const closeCart = useCallback(() => setIsCartOpen(false), []);
  const headerRef = useRef<HTMLElement>(null);

  // Expose the header height so full-screen sections (the home hero) can fill
  // exactly the space below it.
  useEffect(() => {
    const header = headerRef.current;

    if (!header) {
      return;
    }

    const observer = new ResizeObserver(() => {
      document.documentElement.style.setProperty("--header-h", `${header.offsetHeight}px`);
    });
    observer.observe(header);

    return () => observer.disconnect();
  }, []);

  // Header layout-д тул хуудас солигдоход дахин дуудахгүй (server action навигацийг саатуулдаг): нэвтрэхэд, цонх руу
  // буцаж ирэхэд, минут тутам. Мэдэгдлийн хуудас уншсан болгодог тул тэнд орох бүрд шинэчилнэ.
  const onNotifications = pathname.startsWith("/account/notifications");
  useEffect(() => {
    if (!isSignedIn) return;
    let alive = true;
    const refresh = () =>
      getViewerStatus()
        .then((status) => {
          if (alive) setViewer(status);
        })
        .catch(() => {});
    refresh();
    const timer = window.setInterval(refresh, 60_000);
    window.addEventListener("focus", refresh);
    return () => {
      alive = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [isSignedIn, onNotifications]);

  return (
    <>
      <header ref={headerRef} className="sticky top-0 z-40 border-b border-[#eadfd5] bg-[#fcf6f0]">
        {/* Дээд мөр: лого | үйлдлүүд */}
        <div className="mx-auto flex w-full max-w-[1600px] items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-[60px]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsMenuOpen(true)}
              aria-label="Бүх ангилал"
              aria-expanded={isMenuOpen}
              className="flex h-10 w-10 items-center justify-center rounded-xl text-[#2f2420] transition hover:bg-white md:hidden"
            >
              <Menu aria-hidden className="h-6 w-6" strokeWidth={1.8} />
            </button>
            <Link href="/" className="flex shrink-0 items-center gap-3">
              <Image
                src="/Logo.png"
                alt="Merit Studio Logo"
                width={128}
                height={128}
                className="h-11 w-11 rounded-full object-cover sm:h-12 sm:w-12"
                priority
              />
              <span className="hidden text-[14px] font-semibold text-[#2f2420] sm:block">Merit Studio</span>
            </Link>
          </div>

          <div className="flex items-center justify-end gap-2 sm:gap-4">
            {isSignedIn ? (
              <UserMenu
                name={userName}
                triggerClassName={headerActionClass}
                links={[
                  { href: "/account/orders", label: "Миний захиалгууд", icon: <ShoppingBag aria-hidden /> },
                  { href: isAdmin ? "/admin/notifications" : "/account/notifications", label: "Мэдэгдэл", icon: <Bell aria-hidden />, count: unread },
                  ...(isAdmin ? [{ href: "/admin", label: "Админ самбар", icon: <ShieldCheck aria-hidden /> }] : []),
                ]}
              >
                <UserAvatar name={userName} imageUrl={user?.hasImage ? user.imageUrl : null} className="size-6 text-[10px]" />
                {unread > 0 ? (
                  <span aria-label={`${unread} уншаагүй мэдэгдэл`}>
                    <CountBadge count={unread} />
                  </span>
                ) : null}
                <ActionLabel>Профайл</ActionLabel>
              </UserMenu>
            ) : (
              <button type="button" onClick={() => openAuth()} className={headerActionClass}>
                <User aria-hidden className="h-6 w-6" strokeWidth={1.7} />
                <ActionLabel>Нэвтрэх</ActionLabel>
              </button>
            )}

            <Link href="/saved" className={`${headerActionClass} max-md:hidden`}>
              <Heart aria-hidden className="h-6 w-6" strokeWidth={1.7} />
              {savedCount > 0 ? <CountBadge count={savedCount} /> : null}
              <ActionLabel>Хадгалсан</ActionLabel>
            </Link>

            <div className="relative">
              <button
                type="button"
                aria-label={`Сагс, ${cartCount} бараа`}
                aria-expanded={isCartOpen}
                onClick={() => setIsCartOpen((open) => !open)}
                className={headerActionClass}
              >
                <ShoppingCart aria-hidden className="h-6 w-6" strokeWidth={1.7} />
                {cartCount > 0 ? <CountBadge count={cartCount} /> : null}
                <ActionLabel>Сагс</ActionLabel>
              </button>
              {isCartOpen ? <CartPopover onClose={closeCart} /> : null}
            </div>
          </div>
        </div>

        {/* Хоёрдугаар мөр: үндсэн хэсгүүд. Утсан дээр нуугдаж, дээд мөрийн ☰ товч (drawer) үлдэнэ. */}
        <div className="hidden border-t border-[#eadfd5] bg-[#f3eeea] md:block">
          <nav aria-label="Үндсэн цэс" className="mx-auto flex w-full max-w-[1600px] items-center gap-1 px-6 py-2 lg:px-[60px]">
            {navSections.map((section) => (
              <Link
                key={section.id}
                href={section.href}
                aria-current={isActivePath(pathname, section.href) ? "page" : undefined}
                className={`rounded-lg px-3.5 py-2 text-[12px] font-medium transition hover:bg-white hover:text-[#a24456] ${
                  isActivePath(pathname, section.href) ? "bg-white text-[#a24456]" : "text-[#4a3b35]"
                }`}
              >
                {section.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      {isMenuOpen ? <AllMenuDrawer onClose={() => setIsMenuOpen(false)} /> : null}

    </>
  );
}
