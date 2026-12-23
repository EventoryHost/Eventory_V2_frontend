"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import ContactUsModal from "./ContactUsModal";
import ContactSuccessModal from "./ContactSuccessModal";
import { getVendorsTotalCount } from "@/lib/customerDiscoveryApi";

// Static fallback shown until the real count loads (or if the request fails).
const FALLBACK_TOTAL_VENDORS = "4503";

export default function HeroSection() {
  const [isContactOpen, setIsContactOpen] = useState(false);
  const [successName, setSuccessName] = useState<string | null>(null);
  const [totalVendors, setTotalVendors] = useState(FALLBACK_TOTAL_VENDORS);

  useEffect(() => {
    let cancelled = false;
    // Real bug fixed (PM reported 2026-11-02): this used to read
    // browseVendors' `.total` off a `?limit=1` call, which only counts
    // vendors visible to customers (excludes deactivated/Unlive/under-50%-
    // complete ones) — not "every vendor Eventory has signed up", which is
    // what this stat is meant to show off. GET /customer/vendors/total-count
    // is unfiltered.
    getVendorsTotalCount()
      .then((response) => {
        if (!cancelled) setTotalVendors(response.total.toLocaleString("en-IN"));
      })
      .catch(() => {
        // Keep the static fallback on failure.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    // w-full bg-white overrides the customer layout's bg-customer-bg
    // (#FAF9F6, a pale cream) that would otherwise show through this
    // section specifically, since it previously had no background of its
    // own. No bottom padding on the inner row — the next section (Why
    // Choose Eventory) starts flush against wherever the hero image ends,
    // with zero gap. Top alignment is lg:items-start (not centered/bottom)
    // specifically so the image's own top offset below can be set
    // precisely, independent of the text column's height.
    <section className="w-full bg-white">
      <div className="mx-auto flex max-w-[1760px] flex-col items-center gap-6 sm:gap-10 sm:pl-16 lg:flex-row lg:items-start lg:justify-between lg:gap-10">
        <div className="flex w-full max-w-[520px] shrink-0 flex-col items-start gap-6 px-4 pt-6 sm:w-auto sm:px-0 sm:pt-14 sm:text-center lg:pt-20 lg:text-left">
          <div className="flex flex-col items-start gap-3">
            {/* Gradient border via a two-layer trick: the outer layer IS the
                gradient "border" (1px padding reveals it), the inner layer
                holds the actual pink→white background at radius-1. Plain
                `border` + `border-image` ignores border-radius in most
                browsers, so it can't be used for a rounded gradient border. */}
            <div className="rounded-[49px] bg-[linear-gradient(90deg,_#FFE0E4_0%,_#FFFFFF_100%)] p-px">
              <div className="flex items-center gap-1 rounded-[48px] bg-[linear-gradient(90deg,_#FFF0F2_0%,_#FFFFFF_100%)] px-[9px] py-[7px]">
                <span className="font-figtree text-[12px] leading-[18px] font-semibold tracking-[-0.48px] text-[#030303] sm:text-[14px] sm:leading-[16px] sm:tracking-[-0.56px]">
                  Total Number of Vendors on Eventory:
                </span>
                <span className="font-figtree text-[12px] leading-[18px] font-bold tracking-[-0.48px] text-[#D92640] sm:text-[14px] sm:leading-[16px] sm:tracking-[-0.56px]">
                  {totalVendors}
                </span>
              </div>
            </div>

            <div className="flex flex-col items-start gap-1">
              <h1 className="font-figtree text-[28px] leading-[1.05] font-medium tracking-[-0.56px] text-[#49040E] sm:tracking-[-1.8px] sm:text-[#1E0306] sm:text-[36px] sm:text-[44px] lg:text-[56px]">
                Where Inquiries turn into{" "}
                <span className="italic" style={{ fontFamily: "var(--font-lora)", color: "#F0596F" }}>
                  memories
                </span>
                .
              </h1>

              <p className="font-figtree text-[14px] leading-5 font-normal tracking-[-0.28px] text-[#636363] sm:text-[16px] sm:leading-[1.35] sm:tracking-[-0.32px]">
                Get verified leads, manage every inquiry in one place, and turn them into confirmed events.
              </p>
            </div>
          </div>

          <div className="flex w-full items-center gap-3 sm:w-auto sm:flex-wrap sm:justify-center lg:justify-start">
            <Link
              href="/register"
              className="flex h-12 min-w-0 flex-1 items-center justify-center sm:h-11 sm:w-[140px] sm:flex-none rounded-[52px] bg-[#F0596F] font-figtree text-[16px] font-semibold text-white transition sm:text-[15px] hover:bg-rose-600"
            >
              Register Now
            </Link>
            <button
              type="button"
              onClick={() => setIsContactOpen(true)}
              className="flex h-12 min-w-0 flex-1 items-center justify-center rounded-[52px] bg-[#FEF5F7] font-figtree text-[16px] sm:h-11 sm:w-[123px] sm:flex-none sm:bg-[#FDEEF0] sm:text-[15px] font-semibold text-[#F0596F] transition hover:bg-[#FBE0E5]"
            >
              Contact Us
            </button>
          </div>
        </div>

        {/* Figma node 2438:21553 — the same 6-vendor cutout as the About Us
            hero, but rendered large and filling the row's remaining width
            (flex-1, no max-w cap) instead of boxed down small. The
            container is locked to the image's own aspect ratio (2752x1536,
            matching Figma's 1097x612 box almost exactly) so object-cover
            never needs to crop anything. lg:mt-[20px] = the navbar's own
            fixed height + gap, so the image's top edge sits just below the
            navbar on desktop — mobile/tablet stack it below the text
            instead, so this offset doesn't apply there. */}
        <div className="relative aspect-[2752/1536] w-full flex-1 lg:mt-[20px]">
          <Image
            src="/images/customer/about-us-hero-vendors.png"
            alt="Six Eventory vendors — a chef, an event planner, a DJ, a makeup artist, a florist, and a photographer — each holding tools of their trade"
            fill
            sizes="(min-width: 1024px) 60vw, 100vw"
            className="object-cover"
            priority
          />
        </div>

        <ContactUsModal
          isOpen={isContactOpen}
          onClose={() => setIsContactOpen(false)}
          onSubmitted={(name) => {
            setIsContactOpen(false);
            setSuccessName(name);
          }}
        />
        <ContactSuccessModal
          isOpen={successName !== null}
          onClose={() => setSuccessName(null)}
          name={successName ?? ""}
        />
      </div>
    </section>
  );
}
