"use client";

import { useRef } from "react";
import CarouselDots from "@/features/customer-events/components/CarouselDots";
import type { PromoBanner } from "../types";
import PromoBannerCard from "./PromoBannerCard";

// Phone: a snap-scroll row with pagination dots, like the events page's
// trending banners (Figma 3641:63417). From sm up it is the plain wrapping
// flex row it always was — PM request, 2026-10-23: "get rid of left/right
// move buttons"; each card has a fixed 424.808x206.75 size (PM spec) and
// simply wraps if the row gets too narrow, rather than scrolling or clipping.
export default function PromoBannerCarousel({ banners }: { banners: PromoBanner[] }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  // max-w is 1440 (= 1312 content + 64px gutter on each side via lg:px-16),
  // so the content area itself is exactly 1312px wide at desktop.
  return (
    <>
      <div
        ref={scrollRef}
        className="mx-auto flex w-full max-w-[1440px] snap-x snap-mandatory scroll-px-4 gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:snap-none sm:flex-wrap sm:justify-center sm:gap-5 sm:overflow-visible sm:px-6 lg:flex-nowrap lg:justify-start lg:px-16 [&::-webkit-scrollbar]:hidden"
      >
        {banners.map((banner, i) => (
          <PromoBannerCard key={banner.id} banner={banner} seed={i} />
        ))}
      </div>
      <CarouselDots scrollRef={scrollRef} count={banners.length} />
    </>
  );
}
