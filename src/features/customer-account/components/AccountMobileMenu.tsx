"use client";

import { useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCustomerSession } from "@/features/customer-auth/hooks/useCustomerSession";
import { customerDisplayName } from "@/features/customer-auth/utils/displayName";
import { useAccountDashboard } from "../hooks/useAccountDashboard";

/**
 * The phone version of /account (Figma 4452:71953): greeting header, the four
 * stat cards in a 2x2 grid, then a plain list of destinations. Below `lg` it
 * replaces the sidebar + dashboard that the desktop layout shows.
 */

const ICONS = "/images/customer/account/mobile";

const MENU: { label: string; icon: string; href?: string }[] = [
  { label: "Profile Information", icon: "profile", href: "/account/profile" },
  { label: "Saved Address", icon: "address", href: "/account/addresses" },
  { label: "Payment Details", icon: "payments", href: "/account/payments" },
  { label: "Bookings", icon: "bookings", href: "/account/bookings" },
  { label: "Wishlist", icon: "wishlist", href: "/account/wishlist" },
  { label: "Viewed Items", icon: "viewed", href: "/account/viewed" },
  // No FAQ / Help Centre pages exist yet — inert rows rather than 404 links.
  { label: "FAQ", icon: "faq" },
  { label: "Help Centre", icon: "help" },
];

const subscribeNoop = () => () => {};

function greetingFor(hour: number) {
  if (hour < 12) return "Good Morning,";
  if (hour < 17) return "Good Afternoon,";
  return "Good Evening,";
}

function initialsOf(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export default function AccountMobileMenu() {
  const { session, logout, isLoggedIn } = useCustomerSession();
  const router = useRouter();
  const { counts } = useAccountDashboard({ enabled: isLoggedIn });

  // Client-only: the greeting depends on the viewer's clock (see AccountSidebar).
  const isClient = useSyncExternalStore(subscribeNoop, () => true, () => false);
  const greeting = isClient ? greetingFor(new Date().getHours()) : "Welcome back,";
  const name = customerDisplayName(session);

  const tiles = [
    { label: "Your Bookings", value: counts.bookings, icon: "bookings" },
    { label: "Items in Cart", value: counts.cartItems, icon: "cart" },
    { label: "Wishlist", value: counts.wishlist, icon: "wishlist" },
    { label: "Viewed Items", value: counts.viewedItems, icon: "viewed" },
  ];

  return (
    <div className="flex flex-col gap-4 bg-white pb-10 lg:hidden">
      <div className="flex items-center gap-3 border-b border-[#E4E4E7] bg-[#F4F4F5] p-4">
        <div className="flex shrink-0 items-center rounded-full bg-white p-1">
          {session?.profilePicture ? (
            <Image src={session.profilePicture} alt={name} width={40} height={40} className="h-10 w-10 rounded-full object-cover" />
          ) : (
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-subtle text-[14px] font-semibold text-brand-primary">
              {initialsOf(name) || "?"}
            </span>
          )}
        </div>
        <div className="flex min-w-0 flex-col justify-center">
          <p className="text-[11px] font-medium leading-4 text-[#71717B]">{greeting}</p>
          <p className="truncate text-[16px] font-semibold leading-6 text-[#030303]">{name}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 px-4">
        {tiles.map(({ label, value, icon }) => (
          <div key={label} className="flex min-w-0 items-center gap-1 rounded-2xl border border-[#E4E4E7] bg-white px-3 py-2">
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <p className="truncate text-[24px] font-bold leading-8 text-[#030303]">{value}</p>
              <p className="truncate text-[14px] font-semibold leading-5 text-[#71717B]">{label}</p>
            </div>
            <span className="flex shrink-0 items-center rounded-[14px] border border-[#E4E4E7] bg-[#FAFAFA] p-3">
              <img src={`/images/customer/account/stats/${icon}.svg`} alt="" className="h-5 w-5" />
            </span>
          </div>
        ))}
      </div>

      <nav className="flex flex-col gap-2">
        {MENU.map(({ label, icon, href }) => {
          const row = (
            <>
              <span className="flex shrink-0 items-center rounded-xl bg-[#FAFAFA] p-3">
                <img src={`${ICONS}/${icon}.svg`} alt="" className="h-6 w-6" />
              </span>
              <span className="min-w-0 flex-1 text-[14px] font-medium leading-5 text-[#3F3F47]">{label}</span>
              <img src={`${ICONS}/chevron.svg`} alt="" className="h-5 w-5 shrink-0" />
            </>
          );
          const cls = "flex w-full items-center gap-3 px-4 py-1";
          return href ? (
            <Link key={label} href={href} className={cls}>
              {row}
            </Link>
          ) : (
            <div key={label} className={cls}>
              {row}
            </div>
          );
        })}

        <button
          type="button"
          onClick={() => {
            logout();
            router.push("/");
          }}
          className="flex w-full items-center justify-center gap-3 p-4"
        >
          <img src={`${ICONS}/logout.svg`} alt="" className="h-6 w-6" />
          <span className="text-[14px] font-medium leading-5 text-[#C81E0D]">Log Out</span>
        </button>
      </nav>
    </div>
  );
}
