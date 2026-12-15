"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { useCustomerSession } from "@/features/customer-auth/hooks/useCustomerSession";
import { customerDisplayName } from "@/features/customer-auth/utils/displayName";
import { OPEN_HELP_EVENT } from "@/features/customer-help/helpContext";
import { initialsOf } from "./ReviewCard";

// Figma 4165:117138 ("Nav Menu · Open"): the hamburger menu on phones and tablets is a
// right-hand drawer over a dimmed page. Logged out shows a welcome card with Log in /
// Sign up; logged in shows the profile row and a Log out item.
// Corporate and EPP have no pages yet, so they render as inert rows.
const MENU_ITEMS: { label: string; href?: string }[] = [
  { label: "Events", href: "/events" },
  { label: "Packages", href: "/packages" },
  { label: "Vendor", href: "/vendors" },
  { label: "About us", href: "/about-us" },
  { label: "Blog", href: "/blogs" },
  { label: "Become a Vendor", href: "/become-a-vendor" },
  { label: "Corporate" },
  { label: "EPP" },
];

const ROW =
  "flex w-full items-center rounded-xl p-3 text-left font-figtree text-[16px] leading-6 font-medium text-[#030303] transition-colors hover:bg-[#F4F4F5]";

export default function NavDrawer({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const router = useRouter();
  const { isLoggedIn, session, isHydrated, logout } = useCustomerSession();
  const signedIn = isHydrated && isLoggedIn && Boolean(session);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === "undefined") return null;

  const name = customerDisplayName(session);

  return createPortal(
    <div className="fixed inset-0 z-[60] lg:hidden">
      <div className="absolute inset-0 bg-[#030303]/45" onClick={onClose} aria-hidden="true" />
      <nav
        aria-label="Menu"
        className="absolute top-0 right-0 flex h-full w-[320px] max-w-full animate-[drawer-in_220ms_ease-out] flex-col overflow-y-auto bg-white pt-14 pb-[34px] shadow-[-8px_0px_30px_0px_rgba(3,3,3,0.16)] sm:w-[360px] sm:pt-10"
      >
        <div className="px-4 pb-4 sm:px-5">
          {signedIn ? (
            <Link href="/account" onClick={onClose} className="flex items-center gap-3">
              <span className="relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full border-[1.5px] border-brand-primary bg-[#FEF5F7] font-figtree text-[16px] leading-6 font-semibold text-[#B91D34]">
                {session?.profilePicture ? (
                  <Image src={session.profilePicture} alt="" fill sizes="48px" className="object-cover" />
                ) : (
                  initialsOf(name)
                )}
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-figtree text-[16px] leading-6 font-semibold text-[#030303]">{name}</span>
                {session?.phone && (
                  <span className="truncate font-figtree text-[12px] leading-[18px] text-[#71717B]">{session.phone}</span>
                )}
              </span>
              <ChevronRight size={16} className="shrink-0 text-[#71717B]" aria-hidden />
            </Link>
          ) : (
            <div className="flex flex-col gap-3 rounded-2xl bg-[#FEF5F7] p-4">
              <p className="font-figtree text-[16px] leading-6 font-semibold text-[#030303]">Welcome to Eventory</p>
              <p className="font-figtree text-[12px] leading-[18px] text-[#71717B]">
                Log in to manage your bookings, wishlist and cart.
              </p>
              <div className="flex items-start gap-2">
                <Link
                  href="/login"
                  onClick={onClose}
                  className="flex flex-1 items-center justify-center rounded-xl border border-transparent bg-brand-primary px-6 py-2.5 font-figtree text-[16px] leading-6 text-white"
                >
                  Log in
                </Link>
                <Link
                  href="/register"
                  onClick={onClose}
                  className="flex flex-1 items-center justify-center rounded-xl border border-[#E4E4E7] px-6 py-2.5 font-figtree text-[16px] leading-6 text-[#030303]"
                >
                  Sign up
                </Link>
              </div>
            </div>
          )}
        </div>

        <div className="h-px w-full shrink-0 bg-[#F4F4F5]" />

        <div className="flex flex-col p-2">
          {MENU_ITEMS.map((item) =>
            item.href ? (
              <Link key={item.label} href={item.href} onClick={onClose} className={ROW}>
                {item.label}
              </Link>
            ) : (
              <button key={item.label} type="button" className={ROW}>
                {item.label}
              </button>
            )
          )}
        </div>

        <div className="min-h-4 flex-1" />
        <div className="h-px w-full shrink-0 bg-[#F4F4F5]" />
        <div className="flex flex-col px-2 pt-2 sm:px-3">
          <button
            type="button"
            onClick={() => {
              onClose();
              window.dispatchEvent(new Event(OPEN_HELP_EVENT));
            }}
            className={ROW}
          >
            Help &amp; support
          </button>
          {signedIn && (
            <button
              type="button"
              onClick={() => {
                logout();
                onClose();
                router.push("/");
              }}
              className={`${ROW} text-[#B91D34]`}
            >
              Log out
            </button>
          )}
        </div>
      </nav>
    </div>,
    document.body
  );
}
