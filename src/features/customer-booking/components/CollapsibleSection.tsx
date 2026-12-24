"use client";

import { useState } from "react";
import type { ReactNode } from "react";

export type CollapsibleSectionProps = {
  label: string;
  count?: string;
  /** Sections open by default in the Figma modal (setups, add-ons, notes, pricing, policies). */
  defaultOpen?: boolean;
  children?: ReactNode;
};

export default function CollapsibleSection({
  label,
  count,
  defaultOpen = false,
  children,
}: CollapsibleSectionProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className={`w-full max-w-[586px] border-b border-[#E4E4E7] ${isOpen ? "pb-[21px]" : ""}`}>
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-expanded={isOpen}
        className="flex min-h-12 w-full items-center justify-between py-4"
      >
        <span className="flex items-baseline gap-2">
          <span className="font-figtree text-[15px] font-semibold leading-[22.5px] text-[#030303]">
            {label}
          </span>
          {count && (
            <span className="font-figtree text-[15px] font-normal leading-[22.5px] text-[#71717B]">
              ({count})
            </span>
          )}
        </span>
        {/* eslint-disable-next-line @next/next/no-img-element -- tiny static svg from Figma */}
        <img
          src="/images/customer/booking-summary/modal/chevron.svg"
          alt=""
          width={18}
          height={18}
          className={`h-[18px] w-[18px] transition-transform ${isOpen ? "rotate-180" : ""}`}
        />
      </button>

      {isOpen && <div>{children}</div>}
    </div>
  );
}
