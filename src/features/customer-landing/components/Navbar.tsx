// src/features/customer-landing/components/Navbar.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { useCustomerSession } from "@/features/customer-auth/hooks/useCustomerSession";
import { useSelectedCity } from "../hooks/useSelectedCity";
import LocationPickerModal from "./LocationPickerModal";

const NAV_LINKS = [
  { label: "Events", hasDropdown: true, href: "/events" },
  { label: "Packages", hasDropdown: true, href: "/packages" },
  { label: "Vendor", hasDropdown: true, href: "/vendors" },
  { label: "Corporate", hasDropdown: true },
  { label: "EPP", hasDropdown: false },
];

/** Static Figma icon; plain img because next/image blocks local SVGs. */
function Icon({ name, width, height, className }: { name: string; width: number; height: number; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/images/customer/navbar/${name}.svg`} alt="" width={width} height={height} className={className} />;
}

/** Dropdown arrow, nudged down as in the design (2.7px top padding). */
function Chevron() {
  return (
    <span aria-hidden className="flex shrink-0 items-center pt-[2.727px]">
      <Icon name="chevron-down" width={14.5455} height={15.2727} />
    </span>
  );
}

function Logo() {
  return (
    <Link
      href="/"
      className="flex shrink-0 items-center gap-[5.45px] outline-none focus:outline-none focus-visible:outline-none lg:gap-[7.468px]"
    >
      <Icon name="m-logo" width={24} height={24} className="lg:hidden" />
      <Icon name="logo" width={28} height={28} className="hidden lg:block" />
      <span
        className="text-brand-primary font-semibold text-[20px] leading-[24px] tracking-[-0.4px] lg:text-[24.272px] lg:leading-[18.671px] lg:tracking-[-0.7282px]"
        style={{ fontFamily: "var(--font-lora)" }}
      >
        Eventory
      </span>
    </Link>
  );
}

/** `bar` is the full-width location field under the logo on small screens. */
function CitySelect({ variant = "pill" }: { variant?: "pill" | "bar" }) {
  const { city, setCity } = useSelectedCity();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  return (
    <div ref={containerRef} className={variant === "bar" ? "relative w-full" : "relative min-w-0"}>
      {variant === "bar" ? (
        <button
          type="button"
          onClick={() => setIsOpen((open) => !open)}
          aria-expanded={isOpen}
          className="flex h-9 w-full items-center gap-1.5 rounded-lg border-[0.5px] border-[#e4e4e7] bg-[#fafafa] pr-2 pl-2.5"
        >
          <Icon name="m-map-point" width={16} height={16.8} className="shrink-0" />
          <span className="min-w-0 flex-1 truncate text-left font-figtree text-[12px] leading-[18px] font-medium text-[#030303]">
            {city ?? "Select your location"}
          </span>
          {/* The asset points down; the design shows it pointing right. */}
          <span className="flex size-3.5 shrink-0 items-center justify-center">
            <Icon name="m-chevron" width={24} height={24} className="size-3.5 -rotate-90" />
          </span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setIsOpen((open) => !open)}
          aria-expanded={isOpen}
          className="flex max-w-full items-center gap-1.5 rounded-xl px-2 py-1 text-brand-950 font-semibold text-[13px] leading-[20px]"
        >
          <Icon name="map-point" width={16} height={16.8} className="shrink-0" />
          <span className="flex min-w-0 items-center gap-1">
            <span className="max-w-55 truncate" title={city ?? undefined}>
              {city ?? "Select City"}
            </span>
            <Chevron />
          </span>
        </button>
      )}

      {isOpen && (
        <LocationPickerModal
          onClose={() => setIsOpen(false)}
          onSelect={(label) => setCity(label)}
        />
      )}
    </div>
  );
}

function NavLinks({ className = "" }: { className?: string }) {
  return (
    <>
      {NAV_LINKS.map((item) =>
        item.href ? (
          <Link
            key={item.label}
            href={item.href}
            className={`flex items-center gap-1 rounded-full py-3 font-semibold text-[14px] leading-[20px] tracking-[-0.01em] text-brand-950 transition hover:bg-black/[0.03] ${item.hasDropdown ? "pr-3 pl-4 lg:max-xl:pr-2 lg:max-xl:pl-2.5" : "px-4 lg:max-xl:px-2.5"} ${className}`}
          >
            {item.label}
            {item.hasDropdown && <Chevron />}
          </Link>
        ) : (
          <button
            key={item.label}
            type="button"
            className={`flex items-center gap-1 rounded-full py-3 font-semibold text-[14px] leading-[20px] tracking-[-0.01em] text-brand-950 transition hover:bg-black/[0.03] ${item.hasDropdown ? "pr-3 pl-4 lg:max-xl:pr-2 lg:max-xl:pl-2.5" : "px-4 lg:max-xl:px-2.5"} ${className}`}
          >
            {item.label}
            {item.hasDropdown && <Chevron />}
          </button>
        )
      )}
    </>
  );
}

const ICON_BUTTON =
  "flex h-12 w-12 items-center justify-center lg:size-10 lg:rounded-full lg:bg-[#fef0f2] lg:transition-colors lg:hover:bg-[#fde2e6]";

/** Opens the account dashboard (where Log Out lives), or sign up / login. */
function AccountButton() {
  const { isLoggedIn, session, isHydrated } = useCustomerSession();
  const signedIn = isHydrated && isLoggedIn && Boolean(session);
  const label = signedIn ? "Go to my account" : "Signup or login";

  return (
    <Link href={signedIn ? "/account" : "/register"} aria-label={label} title={label} className={ICON_BUTTON}>
      <Icon name="m-user" width={24} height={24} className="lg:hidden" />
      <Icon name="user" width={20} height={20} className="hidden lg:block" />
    </Link>
  );
}

function CartButton() {
  return (
    <Link href="/cart" aria-label="Cart" title="Cart" className={ICON_BUTTON}>
      <Icon name="m-cart" width={24} height={24} className="lg:hidden" />
      <Icon name="cart" width={20} height={20} className="hidden lg:block" />
    </Link>
  );
}

export default function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const lastScrollY = useRef(0);
  const headerRef = useRef<HTMLElement>(null);

  // Same click-outside pattern as CitySelect above — the hamburger dropdown
  // previously only closed via its own toggle button or the scroll-down
  // auto-close, never by clicking elsewhere on the page.
  useEffect(() => {
    if (!isMenuOpen) return;
    function handleClickOutside(event: MouseEvent) {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isMenuOpen]);

  useEffect(() => {
    lastScrollY.current = window.scrollY;

    const handleScroll = () => {
      const currentScrollY = window.scrollY;

      if (currentScrollY <= 0) {
        setIsVisible(true);
      } else if (currentScrollY > lastScrollY.current) {
        setIsVisible(false);
        setIsMenuOpen(false);
      } else if (currentScrollY < lastScrollY.current) {
        setIsVisible(true);
      }

      lastScrollY.current = currentScrollY;
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <>
    <header
      ref={headerRef}
      className={`fixed top-[0.61px] inset-x-0 z-50 w-full border-b border-black/5 bg-white transition-transform duration-300 ${
        isVisible ? "translate-y-0" : "-translate-y-full"
      }`}
    >
      {/*
        Heights live on these rows, not the <header>, so the header still grows
        to fit the mobile menu panel below when it's open.
      */}
      <div className="relative mx-auto flex max-w-[1440px] items-center py-2 pr-1.5 pl-4 sm:pr-4 sm:pl-6 lg:grid lg:h-[71px] lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:gap-4 lg:px-8 lg:py-0 xl:px-16">
        {/* Logo + location (Figma 3639:52690, gap 20px). */}
        <div className="flex min-w-0 items-center gap-5 lg:max-xl:gap-2">
          <Logo />
          <div className="hidden min-w-0 lg:flex">
            <CitySelect />
          </div>
        </div>

        {/* Nav links, centred in the middle column of a 1fr/auto/1fr grid so
            they can never overlap the location or the icon group. Each pill's
            own padding is the spacing. */}
        <nav className="hidden items-center lg:flex">
          <NavLinks />
        </nav>

        <div className="ml-auto flex items-center justify-end gap-0.5 lg:gap-3">
          <AccountButton />
          <CartButton />
          <button
            type="button"
            aria-label={isMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={isMenuOpen}
            onClick={() => setIsMenuOpen((open) => !open)}
            className="flex h-12 w-12 items-center justify-center text-brand-950 lg:hidden"
          >
            {isMenuOpen ? <X size={24} /> : <Icon name="m-menu" width={24} height={24} />}
          </button>
        </div>
      </div>

      {/* Small screens: location bar under the logo row (Figma 4270:185449). */}
      <div className="px-4 pb-4 sm:px-6 lg:hidden">
        <CitySelect variant="bar" />
      </div>

      {/* Mobile/tablet dropdown panel */}
      {isMenuOpen && (
        <nav className="flex flex-col gap-4 border-t border-black/5 bg-white px-4 py-4 sm:px-6 lg:hidden">
          <NavLinks />
        </nav>
      )}
    </header>
    {/* Holds the fixed header's place: 117px with the location bar, 72px on desktop. */}
    <div className="h-[117px] w-full lg:h-[71.61px]" />
    </>
  );
}
