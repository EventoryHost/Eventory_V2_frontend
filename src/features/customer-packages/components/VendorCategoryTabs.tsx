"use client";

import Image from "next/image";
import type { VendorCategory } from "../types";
import { CATEGORY_META } from "@/lib/categoryMeta";

// Figma: https://www.figma.com/design/fKzA9Z3TJHMEL93WM31azx/Customer-Side---Final-Dev?node-id=116-799
// Real per-category icon art (CATEGORY_META — the same icons the landing
// page's "Browse our Vendors" and ProductCard's category badge already use)
// in place of the plain emoji glyph this previously rendered; every label
// now stays solid black regardless of active state, with only the pink
// underline bar (now 6px, rounded top corners only) marking which tab is
// selected, matching the Figma states exactly.
export default function VendorCategoryTabs({
  categories,
  activeId,
  onSelect,
}: {
  categories: VendorCategory[];
  activeId: string;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="border-b border-[#F4F4F5] bg-white px-3 pt-2 sm:mx-6 sm:rounded-t-3xl sm:border-b-0 sm:px-4 sm:py-6 lg:mx-auto lg:w-fit lg:rounded-t-[64px] lg:rounded-b-none lg:border lg:border-b-0 lg:border-black/5 lg:px-12 lg:py-6 lg:shadow-[0px_4px_20px_rgba(0,0,0,0.04)]">
      <div className="flex gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:justify-center sm:gap-10 sm:px-2 lg:gap-12">
        {categories.map((category) => {
          const isActive = category.id === activeId;
          const icon = CATEGORY_META[category.id]?.icon;
          // Same "lead with what actually has real package depth" treatment
          // as the landing page's Browse our Vendors section — Decorator is
          // the only category with real Live packages right now, so every
          // other tab renders dimmed (still fully clickable) until they have
          // comparable volume. A dimmed tab that's actually being viewed
          // stays at full opacity — dimming is about which tab to lead with,
          // not about hiding the one the customer is currently looking at.
          const isDimmed = category.id !== "decorator" && !isActive;
          return (
            <button
              key={category.id}
              type="button"
              onClick={() => onSelect(category.id)}
              aria-pressed={isActive}
              className={`flex shrink-0 cursor-pointer flex-col items-center gap-1 px-2.5 transition-opacity sm:gap-2 sm:px-0 ${
                isDimmed ? "sm:opacity-45 sm:hover:opacity-75" : ""
              }`}
            >
              {icon ? (
                <Image src={icon} alt="" width={56} height={56} className="size-[36px] object-contain sm:size-[56px]" />
              ) : (
                <span className="text-[22px] leading-none sm:text-[28px]">{category.icon}</span>
              )}
              <span
                className={`font-figtree text-[12px] leading-[18px] whitespace-nowrap text-[#030303] sm:text-[18px] sm:leading-normal sm:font-semibold sm:text-brand-950 ${
                  isActive ? "font-semibold" : "font-medium"
                }`}
              >
                {category.label}
              </span>
              <span
                className={`h-[3px] w-full rounded-[2px] transition-colors sm:h-[6px] sm:rounded-[6px] sm:rounded-b-none ${
                  isActive ? "bg-brand-primary" : "bg-transparent"
                }`}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
