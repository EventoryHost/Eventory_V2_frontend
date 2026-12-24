"use client";

import { useState } from "react";
import type { ColourOption, WorkshopCategoryDef } from "../types";
import { quantityStepFor, stepQuantity } from "../utils/quantityStep";
import {
  COLOUR_PALETTE,
  VOLUME_OPTIONS,
  WORKSHOP_CATEGORIES,
  WORKSHOP_CATEGORY_IMAGES,
} from "../data/workshopCategories";

/**
 * Phone "Add an item" flow: category sheet (Figma 3868:27129) -> new item form,
 * with a type picker (3868:27209) and a colour picker (3868:27266). Nothing is
 * added to the setup until "Add item" is pressed. Laptop keeps its own
 * CategoryGrid in CustomizeWorkshopModal.tsx.
 */

export type NewItemDraft = {
  type?: string;
  colourIds: string[];
  qty: number;
  volume?: string;
};

const ICON = "/images/customer/package-detail";
const SECTION_LABEL = "pt-5 pb-2 font-figtree text-[11px] leading-4 font-medium text-[#71717B] uppercase";

function swatchStyle(swatch: string): React.CSSProperties {
  return swatch === "multicolor"
    ? { background: "conic-gradient(from 90deg, #F6B8B8, #C5A9F8, #9DDBBB, #F8B1F0, #F2D2B2, #EEE5A3, #B1E5EF, #F6B8B8)" }
    : { backgroundColor: swatch };
}

/** Bottom sheet: scrim, grab handle, title row with the round close button. */
function Sheet({
  title,
  subtitle,
  heightClass,
  onClose,
  footer,
  children,
}: {
  title: string;
  subtitle?: string;
  heightClass: string;
  onClose: () => void;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="absolute inset-0 z-30 flex flex-col justify-end" role="dialog" aria-label={title}>
      <button type="button" aria-label="Close" tabIndex={-1} onClick={onClose} className="absolute inset-0 bg-[#030303]/45" />
      <div
        className={`relative flex max-h-[calc(100%-40px)] flex-col overflow-hidden rounded-t-3xl bg-white shadow-[0px_-8px_30px_0px_rgba(3,3,3,0.12)] ${heightClass}`}
      >
        <div className="flex shrink-0 justify-center pt-2">
          <div className="h-1 w-10 rounded-sm bg-[#E4E4E7]" />
        </div>
        <div className="flex shrink-0 items-center gap-3 border-b border-[#F4F4F5] px-4 py-3">
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <p className="font-figtree text-[20px] leading-7 font-semibold text-[#030303]">{title}</p>
            {subtitle && <p className="font-figtree text-[12px] leading-[18px] text-[#71717B]">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element -- static local icon */}
            <img src={`${ICON}/sheet-close.svg`} alt="" width={28} height={28} />
          </button>
        </div>
        {children}
        {footer}
      </div>
    </div>
  );
}

function SearchInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <input
      type="search"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      aria-label={placeholder}
      className="w-full shrink-0 rounded-full border border-[#E4E4E7] px-4 py-3 font-figtree text-[14px] leading-5 text-[#030303] placeholder:text-[#9F9FA9] focus:border-[#030303] focus:outline-none"
    />
  );
}

function TypePicker({
  options,
  onPick,
  onClose,
}: {
  options: string[];
  onPick: (type: string) => void;
  onClose: () => void;
}) {
  const [search, setSearch] = useState("");
  const matches = options.filter((option) => option.toLowerCase().includes(search.trim().toLowerCase()));

  return (
    <Sheet title="Select type" heightClass="h-[620px]" onClose={onClose}>
      <div className="flex min-h-0 flex-1 flex-col gap-1 px-4 pt-2">
        <SearchInput value={search} onChange={setSearch} placeholder="Search" />
        <div className="min-h-0 flex-1 overflow-y-auto pb-4">
          {matches.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => onPick(option)}
              className="flex w-full border-b border-[#F4F4F5] px-1 py-3.5 text-left font-figtree text-[16px] leading-6 text-[#030303]"
            >
              {option}
            </button>
          ))}
          {matches.length === 0 && <p className="px-1 py-3.5 font-figtree text-[14px] text-[#71717B]">No matches</p>}
        </div>
      </div>
    </Sheet>
  );
}

function ColourPicker({
  selectedIds,
  onToggle,
  onClose,
}: {
  selectedIds: string[];
  onToggle: (id: string) => void;
  onClose: () => void;
}) {
  const [search, setSearch] = useState("");
  const matches = COLOUR_PALETTE.filter((c) => c.label.toLowerCase().includes(search.trim().toLowerCase()));

  return (
    <Sheet
      title="Pick your colours"
      subtitle={`${selectedIds.length} selected`}
      heightClass="h-[700px]"
      onClose={onClose}
      footer={
        <div className="shrink-0 border-t border-[#F4F4F5] bg-white px-4 pt-3 pb-[34px]">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl bg-[#F0596F] px-7 py-3 font-figtree text-[16px] leading-6 text-white"
          >
            Done
          </button>
        </div>
      }
    >
      <div className="flex min-h-0 flex-1 flex-col gap-1 px-4 pt-2">
        <SearchInput value={search} onChange={setSearch} placeholder="Search colours" />
        <div className="min-h-0 flex-1 overflow-y-auto">
          {matches.map((colour) => {
            const selected = selectedIds.includes(colour.id);
            return (
              <button
                key={colour.id}
                type="button"
                aria-pressed={selected}
                onClick={() => onToggle(colour.id)}
                className="flex w-full items-center gap-3 border-b border-[#F4F4F5] px-1 py-3 text-left"
              >
                <span className="size-[22px] shrink-0 rounded-full border border-black/5" style={swatchStyle(colour.swatch)} />
                <span
                  className={`min-w-0 flex-1 font-figtree text-[16px] leading-6 text-[#030303] ${selected ? "font-semibold" : ""}`}
                >
                  {colour.label}
                </span>
                {selected && (
                  // eslint-disable-next-line @next/next/no-img-element -- static local icon
                  <img src={`${ICON}/picker-check.svg`} alt="" width={20} height={20} className="shrink-0" />
                )}
              </button>
            );
          })}
          {matches.length === 0 && <p className="px-1 py-3 font-figtree text-[14px] text-[#71717B]">No matches</p>}
        </div>
      </div>
    </Sheet>
  );
}

function SelectField({ text, filled, onClick }: { text: string; filled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-haspopup="dialog"
      className={`flex w-full shrink-0 items-center justify-between gap-3 rounded-xl border p-3.5 text-left ${
        filled ? "border-[#030303]" : "border-[#E4E4E7]"
      }`}
    >
      <span className={`min-w-0 truncate font-figtree text-[16px] leading-6 ${filled ? "text-[#030303]" : "text-[#9F9FA9]"}`}>
        {text}
      </span>
      {/* eslint-disable-next-line @next/next/no-img-element -- static local icon */}
      <img src={`${ICON}/customize-m-chevron.svg`} alt="" width={18} height={18} className="shrink-0" />
    </button>
  );
}

function NewItemForm({
  category,
  onBack,
  onAdd,
}: {
  category: WorkshopCategoryDef;
  onBack: () => void;
  onAdd: (draft: NewItemDraft) => void;
}) {
  // Volume replaces quantity for Flowers only, same rule as existing items.
  const isFlowers = category.label === "Flowers";
  const [type, setType] = useState<string>();
  const [otherType, setOtherType] = useState("");
  const [colourIds, setColourIds] = useState<string[]>([]);
  const [qty, setQty] = useState(1);
  const [volume, setVolume] = useState(isFlowers ? VOLUME_OPTIONS[1] : undefined);
  const [picker, setPicker] = useState<"type" | "colour" | null>(null);

  const finalType = type === "Other" ? otherType.trim() : type;
  const needsType = category.typeOptions.length > 0;
  const ready = (!needsType || Boolean(finalType)) && colourIds.length > 0;
  const selectedColours = colourIds
    .map((id) => COLOUR_PALETTE.find((c) => c.id === id))
    .filter((c): c is ColourOption => Boolean(c));

  const toggleColour = (id: string) =>
    setColourIds((prev) => (prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]));

  return (
    <div className="absolute inset-0 z-20 flex flex-col bg-white pt-[env(safe-area-inset-top)]">
      <div className="flex shrink-0 items-center gap-3 border-b border-[#F4F4F5] py-3 pr-4 pl-2">
        <button type="button" onClick={onBack} aria-label="Back to categories" className="flex size-11 shrink-0 items-center justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element -- static local icon */}
          <img src={`${ICON}/customize-m-back.svg`} alt="" width={24} height={24} />
        </button>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h2 className="font-figtree text-[20px] leading-7 font-semibold text-[#030303]">New item</h2>
          <p className="font-figtree text-[12px] leading-[18px] text-[#71717B]">{category.label} · set it up the way you want</p>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pb-4">
        {needsType && (
          <>
            <p className={SECTION_LABEL}>Type</p>
            <SelectField text={type ?? "Select type"} filled={Boolean(type)} onClick={() => setPicker("type")} />
            {type === "Other" && (
              <input
                type="text"
                value={otherType}
                onChange={(event) => setOtherType(event.target.value)}
                placeholder="Enter type"
                aria-label="Enter type"
                className="mt-2 w-full shrink-0 rounded-xl border border-[#E4E4E7] p-3.5 font-figtree text-[16px] leading-6 text-[#030303] focus:border-[#030303] focus:outline-none"
              />
            )}
          </>
        )}

        <p className={`${SECTION_LABEL} !normal-case`}>COLOURS · pick as many as you like</p>
        <SelectField text="Pick your colours" filled={false} onClick={() => setPicker("colour")} />
        {selectedColours.length > 0 && (
          <div className="flex flex-wrap items-center gap-3 pt-3">
            {selectedColours.map((colour) => (
              <button
                key={colour.id}
                type="button"
                onClick={() => toggleColour(colour.id)}
                aria-label={`Remove ${colour.label}`}
                className="flex items-center gap-1.5 rounded-full border border-[#F0596F] px-2.5 py-1.5 font-figtree text-[14px] leading-5 font-medium text-[#030303]"
              >
                <span className="size-3.5 shrink-0 rounded-full" style={swatchStyle(colour.swatch)} />
                {colour.label}
                {/* eslint-disable-next-line @next/next/no-img-element -- static local icon */}
                <img src={`${ICON}/customize-m-close-circle.svg`} alt="" width={16} height={16} />
              </button>
            ))}
            <button type="button" onClick={() => setColourIds([])} className="font-figtree text-[14px] leading-5 font-semibold text-[#B91D34]">
              Clear all
            </button>
          </div>
        )}

        {isFlowers ? (
          <>
            <p className={SECTION_LABEL}>Volume</p>
            <div className="flex flex-wrap gap-2">
              {VOLUME_OPTIONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={volume === option}
                  onClick={() => setVolume(option)}
                  className={`rounded-full border px-4 py-2 font-figtree text-[14px] leading-5 ${
                    volume === option ? "border-[#F0596F] bg-[#FEF5F7] font-medium text-[#B91D34]" : "border-[#E4E4E7] text-[#030303]"
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <p className={SECTION_LABEL}>Quantity</p>
            <div className="flex items-center gap-4">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQty((q) => stepQuantity(q, -1, quantityStepFor(category.label), 1))}
                className="flex size-10 items-center justify-center rounded-full border border-[#E4E4E7] font-figtree text-[16px] font-medium text-[#030303]"
              >
                −
              </button>
              <span aria-live="polite" className="min-w-4 text-center font-figtree text-[16px] leading-6 font-semibold text-[#030303]">
                {qty}
              </span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQty((q) => stepQuantity(q, 1, quantityStepFor(category.label), 1))}
                className="flex size-10 items-center justify-center rounded-full border border-[#E4E4E7] font-figtree text-[16px] font-medium text-[#030303]"
              >
                +
              </button>
            </div>
          </>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-3 border-t border-[#F4F4F5] bg-white px-4 pt-3 pb-[34px]">
        <p className="min-w-0 flex-1 font-figtree text-[14px] leading-5 font-medium text-[#71717B]">
          {ready ? "Ready to add" : "Choose a type and colours"}
        </p>
        <button
          type="button"
          disabled={!ready}
          onClick={() => onAdd({ type: finalType, colourIds, qty, volume })}
          className="shrink-0 rounded-xl bg-[#F0596F] px-7 py-3 font-figtree text-[16px] leading-6 whitespace-nowrap text-white disabled:opacity-45"
        >
          Add item
        </button>
      </div>

      {picker === "type" && (
        <TypePicker
          options={category.typeOptions}
          onClose={() => setPicker(null)}
          onPick={(picked) => {
            setType(picked);
            setPicker(null);
          }}
        />
      )}
      {picker === "colour" && (
        <ColourPicker selectedIds={colourIds} onToggle={toggleColour} onClose={() => setPicker(null)} />
      )}
    </div>
  );
}

export default function NewItemFlow({
  onClose,
  onAdd,
}: {
  onClose: () => void;
  onAdd: (category: WorkshopCategoryDef, draft: NewItemDraft) => void;
}) {
  const [category, setCategory] = useState<WorkshopCategoryDef | null>(null);

  if (category) {
    return <NewItemForm category={category} onBack={() => setCategory(null)} onAdd={(draft) => onAdd(category, draft)} />;
  }

  return (
    <Sheet title="New item" subtitle="Choose an item of your choice in the setup" heightClass="h-[640px]" onClose={onClose}>
      <div className="grid min-h-0 flex-1 auto-rows-[84px] grid-cols-2 content-start gap-3 overflow-y-auto p-4">
        {WORKSHOP_CATEGORIES.map((option) => (
          <button
            key={option.id}
            type="button"
            onClick={() => setCategory(option)}
            className="relative overflow-hidden rounded-[9.27px] border-[0.77px] border-[#E4E4E7] bg-white text-left"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- decorative circle from the design */}
            <img src={`${ICON}/new-item-card-circle.svg`} alt="" width={132} height={132} className="absolute top-[18px] left-[65px] max-w-none" />
            {WORKSHOP_CATEGORY_IMAGES[option.id] && (
              // eslint-disable-next-line @next/next/no-img-element -- same category art the laptop grid uses
              <img src={WORKSHOP_CATEGORY_IMAGES[option.id]} alt="" className="absolute right-0 bottom-0 size-[68px] object-contain object-bottom mix-blend-multiply" />
            )}
            <span className="absolute top-3 left-3.5 max-w-[80px] font-figtree text-[13.4px] leading-[21.6px] font-medium text-black">
              {option.label}
            </span>
          </button>
        ))}
      </div>
    </Sheet>
  );
}
