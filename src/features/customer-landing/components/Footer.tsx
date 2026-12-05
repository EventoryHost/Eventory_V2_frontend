"use client";

import Image from "next/image";
import Link from "next/link";
import { OPEN_HELP_EVENT } from "@/features/customer-help/helpContext";

const LINK_GROUPS = [
  {
    title: "Company",
    links: [
      { label: "About Us", href: "/about-us" },
      { label: "Careers", href: "#" },
      { label: "Become a vendor", href: "/become-a-vendor" },
      // Both point at the package LISTING page (filters/grid), not /packages
      // (the standalone landing-style page) — PM request 2026-11-02.
      { label: "Corporate Events", href: "/packages/browse" },
      { label: "Blog", href: "/blogs" },
    ],
  },
  {
    title: "Plan an Event",
    links: [
      { label: "Explore Packages", href: "/packages/browse" },
      { label: "Browse Categories", href: "/packages" },
      { label: "Vendors", href: "/vendors" },
      { label: "Events", href: "/events" },
    ],
  },
];

// Real brand SVGs (each already has its own filled circular background —
// see the files themselves), not the previous hand-drawn currentColor
// glyphs — so these render as plain <img>s, no extra circle wrapper.
const SOCIALS = [
  { icon: "/images/customer/facebook.svg", label: "Facebook", href: "https://www.facebook.com/people/Eventory/61567220426885/" },
  { icon: "/images/customer/linkedin.svg", label: "LinkedIn", href: "https://www.linkedin.com/company/inventoryforevents/" },
  { icon: "/images/customer/insta.svg", label: "Instagram", href: "https://www.instagram.com/eventoryofficial/" },
  { icon: "/images/customer/youtube.svg", label: "YouTube", href: "https://www.youtube.com/@Eventory-platform" },
];

// "Contacts" is handled separately below — it opens the floating Help
// widget instead of navigating (PM request 2026-11-02), so it isn't a plain
// href like the rest of these.
const BOTTOM_LINKS = [
  { label: "Help Center", href: "#" },
  { label: "FAQs", href: "#" },
  { label: "Privacy Policy", href: "#" },
  { label: "Terms", href: "#" },
];

const MOBILE_LEGAL = [
  { label: "Help Center", href: "#" },
  { label: "FAQs", href: "#" },
  { label: "Privacy Policy", href: "#" },
  { label: "Terms", href: "#" },
];

const MOBILE_LINK = "font-figtree text-[14px] leading-[20px] font-medium text-[#030303]";
const MOBILE_HEADING = "font-figtree text-[14px] leading-[18px] font-medium text-[#931023]";

// Phone footer — Figma node 4322:82899 (390px). Desktop footer is untouched.
function MobileFooter() {
  const groups = [
    { title: "Company", links: LINK_GROUPS[0].links.filter((l) => ["About Us", "Become a vendor", "Blog"].includes(l.label)) },
    { title: "Plan an Event", links: LINK_GROUPS[1].links },
  ];
  return (
    <footer className="flex w-full flex-col gap-6 bg-[#FFFAF1] px-5 pt-8 pb-7 md:hidden">
      <Link href="/" className="flex w-[165px] items-start gap-1.5">
        <img src="/images/customer/logo-mark-footer.svg" alt="Eventory" width={44} height={44} className="size-11 shrink-0" />
        <span className="flex min-w-0 flex-col">
          <span className="text-[24px] leading-[26px] font-semibold tracking-[-0.72px] text-brand-primary" style={{ fontFamily: "var(--font-lora)" }}>
            Eventory
          </span>
          <span className="font-figtree text-[12px] leading-[18px] text-[#030303]">Make it Happen</span>
        </span>
      </Link>

      <div className="flex flex-col gap-8">
        <div className="flex gap-4">
          {groups.map((g) => (
            <div key={g.title} className="flex min-w-0 flex-1 flex-col gap-1">
              <h3 className={MOBILE_HEADING}>{g.title}</h3>
              <div className="flex flex-col">
                {g.links.map((l) => (
                  <Link key={l.label} href={l.href} prefetch={false} className={`${MOBILE_LINK} py-2.5`}>
                    {l.label}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-1">
          <h3 className={MOBILE_HEADING}>Contacts</h3>
          <div className="flex items-center">
            <a href="tel:+918800725840" data-track-location="footer" className={`${MOBILE_LINK} min-w-0 flex-1 pt-[7px] pb-1.5 whitespace-nowrap`}>
              +91 8800725840
            </a>
            <a href="mailto:Contact@eventory.in" className={`${MOBILE_LINK} min-w-0 flex-1 py-1.5 whitespace-nowrap`}>
              Contact@eventory.in
            </a>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div className="flex gap-2.5">
          {SOCIALS.map(({ icon, label, href }) => (
            <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className="block">
              <img src={icon} alt="" width={40} height={40} />
            </a>
          ))}
        </div>
        <Image src="/images/customer/footer-startup-india.png" alt="Startup India" width={188} height={45} className="h-auto w-[124px]" />
      </div>

      <div className="flex flex-col gap-4">
        <div className="h-px w-full bg-[#FFEDCC]" />
        <div className="flex flex-wrap gap-x-3">
          {MOBILE_LEGAL.slice(0, 1).map((l) => (
            <Link key={l.label} href={l.href} prefetch={false} className={`${MOBILE_LINK} py-2 whitespace-nowrap`}>
              {l.label}
            </Link>
          ))}
          <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN_HELP_EVENT))} className={`${MOBILE_LINK} py-2`}>
            Contacts
          </button>
          {MOBILE_LEGAL.slice(1).map((l) => (
            <Link key={l.label} href={l.href} prefetch={false} className={`${MOBILE_LINK} py-2 whitespace-nowrap`}>
              {l.label}
            </Link>
          ))}
        </div>
        <p className="font-figtree text-[13px] leading-5 font-medium whitespace-nowrap text-brand-primary">
          ©Eventory 2026 - 2028 - All Rights Reserved
        </p>
      </div>
    </footer>
  );
}

export default function Footer() {
  return (
    <>
    <MobileFooter />
    <footer className="hidden w-full bg-[#FFFAF1] px-6 pt-16 pb-8 text-brand-950 md:block lg:px-8">
      <div className="mx-auto mb-16 flex max-w-7xl flex-col justify-between gap-12 md:flex-row lg:gap-24">
        {/* Logo and Tagline — centered at every breakpoint per the design */}
        <Link href="/" className="flex max-w-[220px] flex-col items-center gap-4">
          <div className="flex flex-col items-center gap-1">
            {/* Same source as the navbar's own logo (Navbar.tsx's Logo()) — a
                plain <img>, not next/image: local SVGs are blocked by
                next/image by default (dangerouslyAllowSVG isn't set). */}
            <img src="/images/customer/logo-mark-footer.svg" alt="Eventory" width={96} height={96} className="opacity-90" />
            <h2
              className="text-center text-[40px] leading-[100%] font-semibold tracking-[-1.2px] text-brand-primary"
              style={{ fontFamily: "var(--font-lora)" }}
            >
              Eventory
            </h2>
          </div>
          <p className="text-center font-figtree text-[20px] leading-[20px] font-medium whitespace-nowrap text-[#030303]">
            Make it Happen
          </p>
        </Link>

        {/* Links Grid */}
        <div className="grid flex-1 grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-12">
          {LINK_GROUPS.map((group) => (
            <div key={group.title} className="flex flex-col gap-3">
              <h3 className="font-figtree text-[14px] leading-[18px] font-medium text-[#790B1A]">
                {group.title}
              </h3>
              {group.links.map((link) => (
                <Link
                  key={link.label}
                  href={link.href}
                  // Performance: don't prefetch footer pages. Prefetching /about-us
                  // made every page quietly download its ~5 MB of images (the hero
                  // photo is preloaded) right as the footer scrolled into view,
                  // competing with the page's own LCP image.
                  prefetch={false}
                  className="font-figtree text-[14px] leading-[20px] font-medium text-[#030303] transition-colors hover:text-brand-primary"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          ))}

          {/* Contacts Column */}
          <div className="flex flex-col gap-3">
            <h3 className="font-figtree text-[14px] leading-[18px] font-medium text-[#790B1A]">
              Contacts
            </h3>
            <a
              href="mailto:Contact@eventory.in"
              className="font-figtree text-[14px] leading-[20px] font-medium text-[#030303] transition-colors hover:text-brand-primary"
            >
              Contact@eventory.in
            </a>
            <a
              href="tel:+918800725840"
              data-track-location="footer"
              className="font-figtree text-[14px] leading-[20px] font-medium text-[#030303] transition-colors hover:text-brand-primary"
            >
              +91 8800725840
            </a>
          </div>

          {/* Follow Us Column */}
          <div className="flex flex-col gap-3">
            <h3 className="font-figtree text-[14px] leading-[18px] font-medium text-[#790B1A]">
              Follow Us
            </h3>
            <div className="flex space-x-3">
              {SOCIALS.map(({ icon, label, href }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="block transition-opacity hover:opacity-80"
                >
                  {/* Plain <img>, same reasoning as the navbar logo above — these are local SVGs. */}
                  <img src={icon} alt="" width={40} height={40} />
                </a>
              ))}
            </div>

            {/* Startup India recognition badge */}
            <Image
              src="/images/customer/footer-startup-india.png"
              alt="Startup India"
              width={188}
              height={45}
              className="mt-8 h-auto w-[141px]"
            />
          </div>
        </div>
      </div>

      {/* Divider */}
      <div className="mx-auto mb-6 max-w-7xl border-t border-brand-950/10" />

      {/* Bottom Bar */}
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 font-figtree text-sm font-medium md:flex-row">
        <p className="text-brand-primary">
          ©Eventory 2026 - 2028 - All Rights Reserved
        </p>
        <div className="flex flex-wrap justify-center gap-x-6 gap-y-2">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event(OPEN_HELP_EVENT))}
            className="text-[#030303] transition-colors hover:text-brand-primary"
          >
            Contacts
          </button>
          {BOTTOM_LINKS.map((link) => (
            <Link
              key={link.label}
              href={link.href}
              prefetch={false}
              className="text-[#030303] transition-colors hover:text-brand-primary"
            >
              {link.label}
            </Link>
          ))}
        </div>
      </div>
    </footer>
    </>
  );
}
