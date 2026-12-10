"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import type { FilterSectionConfig, SelectedFilters } from "../types";

/** Static Figma assets; plain img because next/image blocks local SVGs. */
function Img({ name, size, className }: { name: string; size: number; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/images/customer/listing/${name}.svg`} alt="" width={size} height={size} className={className} />;
}

/**
 * Phone/tablet filter sheet (Figma 3641:73195 / 73350 / 73429): a rail of
 * filter groups on the left (with a count badge and a summary of what is
 * picked) and the active group's options on the right.
 */
export default function MobileFilterDrawer({
  isOpen,
  onClose,
  sections,
  selected,
  onToggleOption,
  onClear,
  resultCount,
  subject = "Vendors",
}: {
  isOpen: boolean;
  onClose: () => void;
  sections: FilterSectionConfig[];
  selected: SelectedFilters;
  onToggleOption: (sectionId: string, optionId: string) => void;
  onClear: () => void;
  resultCount: number;
  /** Plural noun in "Filter {subject} by" and the match count. */
  subject?: string;
}) {
  const [activeId, setActiveId] = useState<string | null>(null);
  if (typeof document === "undefined") return null;

  const visible = sections.filter((section) => section.options.length > 0);
  const active = visible.find((section) => section.id === activeId) ?? visible[0];
  const countOf = (section: FilterSectionConfig) =>
    section.options.filter((option) => (selected[section.id] ?? []).includes(option.id)).length;
  const totalSelected = visible.reduce((sum, section) => sum + countOf(section), 0);

  function clearActive() {
    if (!active) return;
    (selected[active.id] ?? []).forEach((id) => onToggleOption(active.id, id));
  }

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[9999] flex flex-col justify-end lg:hidden">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.45 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-[#030303]"
            onClick={onClose}
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Filters"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 300 }}
            className="relative flex h-[calc(100dvh-100px)] max-h-[744px] w-full flex-col overflow-hidden rounded-t-[24px] bg-white shadow-[0_-8px_30px_rgba(3,3,3,0.12)]"
          >
            <div className="flex justify-center pt-2">
              <div className="h-1 w-10 rounded-[2px] bg-[#e4e4e7]" />
            </div>

            <div className="flex items-center gap-3 px-4 pt-3 pb-4">
              <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-[#fef5f7]">
                <Img name="sheet-filter" size={20} />
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <p className="flex gap-1 font-figtree text-[20px] leading-7 font-semibold whitespace-nowrap">
                  <span className="text-brand-primary">Filter</span>
                  <span className="text-[#030303]">{subject} by</span>
                </p>
                <p className="font-figtree text-[12px] leading-[18px] text-[#71717b]">
                  {resultCount} {subject.toLowerCase()} match · {totalSelected} selected
                </p>
              </div>
              <button type="button" aria-label="Close filters" onClick={onClose} className="shrink-0">
                <Img name="sheet-close" size={28} />
              </button>
            </div>

            <div className="flex min-h-0 flex-1 border-t border-[#f4f4f5]">
              <div className="w-[136px] shrink-0 overflow-y-auto bg-[#fafafa] py-1.5">
                {visible.map((section) => {
                  const isActive = section.id === active?.id;
                  const count = countOf(section);
                  const summary = section.options
                    .filter((option) => (selected[section.id] ?? []).includes(option.id))
                    .map((option) => option.label)
                    .join(", ");
                  return (
                    <button
                      key={section.id}
                      type="button"
                      onClick={() => setActiveId(section.id)}
                      className={`relative flex w-full flex-col items-start gap-0.5 py-3.5 pr-9 pl-4 text-left ${isActive ? "bg-white" : ""}`}
                    >
                      {isActive && <span className="absolute top-2.5 left-0 h-10 w-[3px] rounded-r-[3px] bg-brand-primary" />}
                      <span
                        className={`w-full font-figtree text-[14px] leading-5 ${isActive ? "font-semibold text-[#030303]" : "font-medium text-[#3f3f47]"}`}
                      >
                        {section.title}
                      </span>
                      {count > 0 && (
                        <>
                          <span className="w-full truncate font-figtree text-[11px] leading-4 font-medium text-[#b91d34]">{summary}</span>
                          <span className="absolute top-3.5 left-[108px] flex min-w-[18px] items-center justify-center rounded-full bg-brand-primary px-[5px] font-figtree text-[11px] leading-4 font-semibold text-white">
                            {count}
                          </span>
                        </>
                      )}
                    </button>
                  );
                })}
              </div>

              {active && (
                <div className="flex min-w-0 flex-1 flex-col overflow-y-auto px-4 pt-4 pb-3">
                  <div className="flex items-center justify-between font-figtree font-semibold">
                    <p className="text-[16px] leading-6 text-[#030303]">{active.title}</p>
                    <button type="button" onClick={clearActive} className="text-[12px] leading-[18px] text-[#d92640]">
                      Clear
                    </button>
                  </div>
                  <p className="font-figtree text-[12px] leading-[18px] text-[#9f9fa9]">Select all that apply</p>
                  <div className="h-2 shrink-0" />
                  {active.options.map((option, index) => {
                    const checked = (selected[active.id] ?? []).includes(option.id);
                    return (
                      <button
                        key={option.id}
                        type="button"
                        role="checkbox"
                        aria-checked={checked}
                        onClick={() => onToggleOption(active.id, option.id)}
                        className={`flex min-h-12 w-full items-center gap-3 py-2 text-left ${index < active.options.length - 1 ? "border-b border-[#f4f4f5]" : ""}`}
                      >
                        <Img name={checked ? "check-on" : "check-off"} size={20} className="shrink-0" />
                        <span
                          className={`min-w-0 flex-1 font-figtree text-[14px] leading-5 ${checked ? "font-medium text-[#030303]" : "text-[#3f3f47]"}`}
                        >
                          {option.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex items-center gap-3 border-t border-[#f4f4f5] bg-white px-4 pt-3 pb-4">
              <button
                type="button"
                onClick={onClear}
                className="shrink-0 rounded-xl border border-[#e4e4e7] px-7 py-3 font-figtree text-[16px] leading-6 text-[#030303]"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={onClose}
                className="min-w-0 flex-1 rounded-xl bg-brand-primary px-7 py-3 font-figtree text-[16px] leading-6 text-white transition-opacity hover:opacity-90"
              >
                Show {resultCount} results
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
