"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useCustomerSession } from "@/features/customer-auth/hooks/useCustomerSession";
import AccountMobileMenu from "./AccountMobileMenu";
import AccountSidebar from "./AccountSidebar";

/**
 * Shared chrome for every /account/* route: the auth gate and the sidebar.
 * Lives in the route layout so the sidebar isn't torn down and re-mounted
 * (losing its scroll position, and re-firing the session's profile refresh)
 * on each navigation between account pages.
 */
export default function AccountShell({ children }: { children: React.ReactNode }) {
  const { isLoggedIn, isHydrated } = useCustomerSession();
  const router = useRouter();
  const pathname = usePathname();

  // Every endpoint behind these pages is customer-scoped, so a signed-out
  // visitor goes to the auth screen and comes back here afterwards.
  useEffect(() => {
    if (isHydrated && !isLoggedIn) router.replace("/register?redirectTo=/account");
  }, [isHydrated, isLoggedIn, router]);

  if (!isLoggedIn) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <p className="text-[14px] text-[#71717B]">Taking you to sign in…</p>
      </div>
    );
  }

  // On a phone the /account landing page is the menu itself (Figma 4452:71953),
  // so the sidebar and dashboard only render from `lg` up.
  const isLanding = pathname === "/account";

  return (
    <>
      {isLanding && <AccountMobileMenu />}
      <div
        className={`mx-auto max-w-7xl flex-col gap-8 px-4 py-5 sm:px-6 lg:py-8 lg:flex-row lg:items-start ${
          isLanding ? "hidden lg:flex" : "flex"
        }`}
      >
        {/* Phones reach each page from the /account menu, so the sidebar is laptop-only. */}
        <div className="hidden w-full lg:block lg:w-auto">
          <AccountSidebar />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-6">{children}</div>
      </div>
    </>
  );
}
