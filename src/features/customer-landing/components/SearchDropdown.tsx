"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

export interface SearchDropdownOption {
  value: string;
  label: string;
  /** Optional per-option icon (e.g. a vendor category's logo, same source as the landing page's "Choose vendor service" rows) — shown on both the trigger (once selected) and the option row. */
  icon?: string;
}

/**
 * Custom-styled single-select used inside EventSearchCard. A native
 * <select>'s option-list can't be styled cross-browser (hover/selected
 * backgrounds, custom row spacing) — this reimplements it as a button +
 * absolutely-positioned option list so the Figma row spec can be matched
 * exactly.
 */
export default function SearchDropdown({
  label,
  value,
  onChange,
  options,
  placeholder,
  matchTriggerWidth = false,
  triggerId,
  variant = "filled",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: SearchDropdownOption[];
  placeholder: string;
  /**
   * The hero search bar's columns are wide enough that the popup's own
   * 314px min-width never mattered, but a narrower host (e.g. a half-width
   * column in a sidebar grid) needs the popup capped to its trigger's own
   * width instead, or it overflows sideways past the column.
   */
  matchTriggerWidth?: boolean;
  /** Passed to the trigger button — lets callers `getElementById(...).focus()` it, e.g. to draw attention after a "fill this in" CTA. */
  triggerId?: string;
  /** "filled" is the hero search bar's grey pill; "outlined" is a 44px bordered field with a 14px medium label above it; "pdp" is the package page booking card's field + list (Figma 4315:79660 / 4335:86531). */
  variant?: "filled" | "outlined" | "pdp";
}) {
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

  const selectedOption = options.find((option) => option.value === value);
  const hasSelection = Boolean(selectedOption);
  const selectedLabel = selectedOption?.label ?? placeholder;
  const isOutlined = variant === "outlined";
  const isPdp = variant === "pdp";

  return (
    <div ref={containerRef} className="relative flex-1">
      <label
        className={
          isOutlined || isPdp
            ? "mb-1.5 block font-figtree text-[14px] leading-[16.5px] font-medium tracking-[-0.01em] text-[#3F3F47]"
            : "mb-2 block text-[14px] font-semibold text-brand-950"
        }
      >
        {label}
      </label>
      <button
        id={triggerId}
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
        className={
          isPdp
            ? `flex w-full cursor-pointer items-center gap-4 rounded-xl border border-[#E4E4E7] bg-white px-3.5 py-3 text-left font-figtree text-[14px] leading-5 outline-none ${
                hasSelection ? "text-[#030303]" : "text-[#9F9FA9]"
              }`
            : isOutlined
            ? `flex h-11 w-full items-center justify-between rounded-2xl border border-[#E4E4E7] bg-white px-4 text-left text-[14px] outline-none ${
                hasSelection ? "text-[#3F3F47]" : "text-[#9F9FA9]"
              }`
            : "flex w-full items-center justify-between rounded-full bg-[#F4F4F5] px-5 py-3 text-left text-[14px] text-[#71717B] outline-none"
        }
      >
        <span className={`flex min-w-0 items-center gap-2 ${isPdp ? "flex-1" : ""}`}>
          {selectedOption?.icon && (
            <img src={selectedOption.icon} alt="" className="h-5 w-5 shrink-0 object-contain" />
          )}
          <span className="truncate">{selectedLabel}</span>
        </span>
        {isPdp ? (
          <img
            src="/images/customer/package-detail/arrow-down.svg"
            alt=""
            width={20}
            height={20}
            className={`shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`}
          />
        ) : (
          <ChevronDown size={16} className={`shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`} />
        )}
      </button>

      {isOpen && (
        <div
          role={isPdp ? "listbox" : undefined}
          className={
            isPdp
              ? "absolute top-full left-0 z-20 mt-1.5 max-h-[329px] w-full overflow-y-auto rounded-xl bg-white shadow-[0px_0px_2.5px_0px_rgba(0,0,0,0.12)]"
              : `absolute top-full left-0 z-20 mt-2 max-h-[329px] w-full overflow-y-auto rounded-2xl bg-white shadow-[0_4px_24px_rgba(0,0,0,0.12)] ${
                  matchTriggerWidth ? "" : "min-w-[314px]"
                }`
          }
        >
          {options.map((option) => {
            const isSelected = option.value === value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => {
                  onChange(option.value);
                  setIsOpen(false);
                }}
                role={isPdp ? "option" : undefined}
                aria-selected={isPdp ? isSelected : undefined}
                className={isPdp
                  ? `flex w-full cursor-pointer items-center justify-between p-3 text-left font-figtree text-[14px] leading-5 font-medium transition-colors ${
                      isSelected ? "bg-[#FEF5F7] text-[#D92640]" : "text-[#030303] hover:bg-[#F4F4F5]"
                    }`
                  : `flex h-[47px] w-full items-center justify-center gap-2 border-b border-[#E4E4E7] px-4 py-3.5 text-center font-figtree text-[16px] leading-[18px] font-medium tracking-[0.01em] transition-colors last:border-b-0 ${
                  isSelected
                    ? "bg-brand-primary text-white"
                    : "text-[#9F9FA9] hover:bg-[#F4F4F5]"
                }`}
              >
                {option.icon && <img src={option.icon} alt="" className="h-5 w-5 shrink-0 object-contain" />}
                {option.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
