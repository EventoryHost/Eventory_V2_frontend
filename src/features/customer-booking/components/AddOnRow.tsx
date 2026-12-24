"use client";

import { useState } from "react";
import Image from "next/image";
import IncludedItemImageModal from "@/features/customer-package-detail/components/IncludedItemImageModal";

export type AddOnRowProps = {
  image: string;
  name: string;
  quantity: number;
  price: string;
  category?: string;
  attributes?: { label: string; value: string }[];
  /** "card" = compact row in the summary card; "modal" = the larger row in the details modal (Figma 3642:125311). */
  variant?: "card" | "modal";
};

// Same layout as cart's AddedAddonRow — image left, title/category/color
// middle, price right — just without the increment/decrement/delete
// controls, since booking summary is read-only (editing happens back in
// cart/PDP, not here).
export default function AddOnRow({
  image,
  name,
  quantity,
  price,
  category = "",
  attributes = [],
  variant = "card",
}: AddOnRowProps) {
  const [isZoomed, setIsZoomed] = useState(false);
  const isModal = variant === "modal";

  return (
    <div className="flex items-start gap-3">
      <button
        type="button"
        onClick={() => setIsZoomed(true)}
        aria-label={`View larger image of ${name}`}
        className={`relative shrink-0 overflow-hidden bg-neutral-subtle ${isModal ? "h-[84px] w-[84px] rounded-xl" : "h-[76px] w-[76px] rounded-lg"}`}
      >
        <Image src={image} alt={name} fill sizes={isModal ? "84px" : "76px"} className="object-cover" />
      </button>

      <IncludedItemImageModal isOpen={isZoomed} onClose={() => setIsZoomed(false)} image={image} alt={name} />

      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h5 className="truncate font-figtree text-[14px] leading-5 font-semibold text-[#030303]">
              {name} <span className="text-[#3F3F47]">×{quantity}</span>
            </h5>
            {category && (
              <p className="truncate font-figtree text-[12px] leading-5 text-[#71717B]">{category}</p>
            )}
          </div>
          <p className="shrink-0 font-figtree text-[16px] leading-5 font-semibold text-[#030303]">{price}</p>
        </div>
        {isModal &&
          attributes.map((attribute) => (
            <span
              key={attribute.label}
              className="w-full rounded-xl bg-[#F4F4F5] px-3 py-2 font-figtree text-[12px] leading-[18px] font-semibold text-[#030303]"
            >
              {attribute.label}: {attribute.value}
            </span>
          ))}
        {!isModal &&
          attributes.map((attribute) => (
          <span
            key={attribute.label}
            className="inline-flex w-fit items-center gap-1.5 rounded-md bg-[#F4F4F5] py-1 pr-2 pl-1.5 font-figtree text-[12px] leading-4 font-medium text-[#030303]"
          >
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 rounded-full bg-[#9F9FA9]"
              style={{ backgroundColor: attribute.value }}
            />
            {attribute.value}
          </span>
          ))}
      </div>
    </div>
  );
}
