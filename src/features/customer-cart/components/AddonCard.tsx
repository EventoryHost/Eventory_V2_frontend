"use client";

import { useState } from "react";
import Image from "next/image";
import { Plus } from "lucide-react";
import type { RecommendedAddon } from "../types";
import { formatPrice } from "../utils/currency";
import AddonDetailsModal from "./AddonDetailsModal";

export default function AddonCard({
  addon,
  onAdd,
}: {
  addon: RecommendedAddon;
  onAdd: (addon: RecommendedAddon) => void;
}) {
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const subLine = [addon.subCategory, addon.qtyLabel].filter(Boolean).join(" · ");

  return (
    <>
      <div
        className="group w-[234px] shrink-0 cursor-pointer overflow-hidden rounded-2xl border lg:w-full md:rounded-xl border border-neutral-subtle bg-white transition-shadow hover:shadow-md"
        onClick={() => setIsDetailsOpen(true)}
      >
        <div className="relative aspect-[234/120] w-full bg-neutral-subtle md:aspect-[234/155] lg:aspect-square">
          {addon.image && <Image src={addon.image} alt={addon.title} fill sizes="200px" className="object-cover" />}
          <span className="absolute top-2 left-2 rounded bg-brand-subtle px-2 py-0.5 font-figtree text-[10px] font-bold text-brand-primary uppercase shadow-sm">
            {addon.category}
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsDetailsOpen(true);
            }}
            aria-label={`View ${addon.title} add-on`}
            className="absolute right-2 bottom-2 flex h-8 w-8 items-center justify-center rounded-full bg-brand-primary text-white shadow-md transition-transform group-hover:scale-110"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
        <div className="p-3">
          <h4 className="truncate font-figtree text-[14px] font-semibold text-neutral-primary">
            {addon.title}
          </h4>
          {subLine && (
            <p className="mb-2 truncate font-figtree text-[12px] text-neutral-tertiary">{subLine}</p>
          )}
          <div className="border-t border-neutral-subtle pt-2">
            <p className="font-figtree text-[14px] font-bold text-neutral-primary">
              {formatPrice(addon.price)}{" "}
              <span className="font-figtree text-[10px] font-normal text-neutral-tertiary">
                {addon.unitLabel}
              </span>
            </p>
          </div>
        </div>
      </div>

      <AddonDetailsModal
        addon={addon}
        isOpen={isDetailsOpen}
        onClose={() => setIsDetailsOpen(false)}
        onAdd={onAdd}
      />
    </>
  );
}
