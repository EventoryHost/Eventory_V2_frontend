"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { SERVICE_AREAS } from "../data/serviceAreas";

// Two color themes, same interactive component — About Us's "We are live
// in 200+ Localities" (Figma node 2438:22406) is functionally identical to
// this section, just pink-tinted instead of cream, so it reuses this
// rather than duplicating the expand/collapse logic.
const VARIANTS = {
  cream: { border: "border-[#FFEDCC]", bg: "bg-[#FFF8EB]", pillBorder: "border-[#E4E4E7]" },
  pink: { border: "border-[#FDEEF0]", bg: "bg-[#FFF5F6]", pillBorder: "border-[#F9BDC5]" },
};

// Phone design (Figma 4187:38126) shows the first few localities and a
// "+N more" pill that reveals the rest; from sm up every locality shows.
const MOBILE_LIMIT = 6;

export default function LocalitiesSection({ variant = "cream" }: { variant?: keyof typeof VARIANTS }) {
  const [expanded, setExpanded] = useState(SERVICE_AREAS[0].area);
  const [showAll, setShowAll] = useState(false);
  const activeDistrict = SERVICE_AREAS.find((d) => d.area === expanded);
  const theme = VARIANTS[variant];

  return (
    <section className="w-full bg-white px-4 pb-16 sm:px-6 lg:px-16">
      <div className={`mx-auto max-w-[1312px] rounded-[20px] border sm:rounded-[32px] ${theme.border} ${theme.bg} px-4 py-6 sm:px-8 sm:py-12`}>
        <div className="flex max-w-[400px] flex-col gap-2">
          <p className="flex flex-wrap items-center gap-1 font-figtree text-[14px] leading-[20px]">
            <span className="font-normal text-[#3F3F47]">Available in</span>
            <span className="font-semibold text-[#D92640] sm:text-[#EA1D3B]">Delhi, Ghaziabad, Gurugram, Noida</span>
            <span className="font-normal text-[#3F3F47]">now</span>
          </p>
          <p className="font-figtree text-[20px] leading-7 font-semibold text-[#030303] sm:text-[24px] sm:leading-[32px]">
            We are live in 200+ Localities
          </p>
        </div>

        <div className="mt-5 flex flex-wrap items-center sm:gap-x-3 sm:gap-y-2">
          {SERVICE_AREAS.map((district, i) => {
            const isActive = district.area === expanded;
            return (
              <div key={district.area} className="flex items-center sm:gap-3">
                {i > 0 && <span className="hidden font-figtree text-[12px] text-[#71717B] sm:inline">|</span>}
                <button
                  type="button"
                  onClick={() => {
                    setExpanded(isActive ? "" : district.area);
                    setShowAll(false);
                  }}
                  className={`flex items-center gap-1.5 px-2 py-1.5 font-figtree text-[14px] leading-[20px] font-normal whitespace-nowrap transition sm:gap-1 sm:p-0 sm:font-medium ${
                    isActive ? "text-[#030303]" : "text-[#9F9FA9] hover:text-[#030303] sm:text-[#71717B]"
                  }`}
                >
                  {district.area}
                  <ChevronDown className={`h-3.5 w-3.5 shrink-0 sm:h-5 sm:w-5 transition-transform ${isActive ? "rotate-180" : ""}`} />
                </button>
              </div>
            );
          })}
        </div>

        {activeDistrict && (
          <div className="mt-4 flex flex-wrap items-start gap-2 py-1 sm:mt-5 sm:py-0">
            {activeDistrict.localities.length > 0 ? (
              <>
              {activeDistrict.localities.map((locality, i) => (
                <span
                  key={`${locality}-${i}`}
                  className={`${i >= MOBILE_LIMIT && !showAll ? "hidden sm:flex" : "flex"} items-center rounded-full border ${theme.pillBorder} bg-white px-3 py-1.5 font-figtree text-[14px] leading-[20px] font-normal whitespace-nowrap text-black sm:px-2 sm:py-0.5 sm:font-medium`}
                >
                  {locality}
                </span>
              ))}
              {!showAll && activeDistrict.localities.length > MOBILE_LIMIT && (
                <button
                  type="button"
                  onClick={() => setShowAll(true)}
                  className={`flex items-center rounded-full border ${theme.pillBorder} bg-white px-3 py-1.5 font-figtree text-[14px] leading-[20px] font-semibold whitespace-nowrap text-[#D92640] sm:hidden`}
                >
                  +{activeDistrict.localities.length - MOBILE_LIMIT} more
                </button>
              )}
              </>
            ) : (
              <span className="font-figtree text-[14px] leading-[20px] text-[#71717B]">Localities coming soon</span>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
