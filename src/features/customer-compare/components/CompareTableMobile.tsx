"use client";

import { Fragment, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronDown, Star, X } from "lucide-react";
import { formatPrice } from "@/features/customer-vendors/utils/currency";
import type { AddonItem, IncludedItemEntry } from "@/features/customer-package-detail/types";
import type { CompareCellValue, CompareRow, CompareSection, ComparePackageColumn } from "../types";

/**
 * Phone layout of the comparison (Figma 3834:66021): one horizontally
 * scrolling table with a 104px label column that stays pinned on the left
 * ("Hide labels" collapses it) and a 168px column per package.
 */
const LABEL_W = 104;
const COL_W = 168;
const BORDER = "border-[#F4F4F5]";
const CELL = `flex shrink-0 flex-col gap-1 border-b border-r ${BORDER} px-2.5 py-3`;

function detailValue(entry: IncludedItemEntry, label: string) {
  return entry.details.find((d) => d.label.toLowerCase() === label.toLowerCase())?.value;
}

function SetupCardMobile({ entry }: { entry: IncludedItemEntry }) {
  const [open, setOpen] = useState(false);
  const setupType = detailValue(entry, "Setup type");
  const meta = [setupType && `Setup Type: ${setupType}`, entry.items.length ? `Item count: ${entry.items.length}` : ""]
    .filter(Boolean)
    .join(" · ");
  const theme = entry.themeOptions?.join(", ") ?? detailValue(entry, "Theme");
  return (
    <div className="flex w-full flex-col gap-0.5 rounded-lg border border-[#E4E4E7] bg-white p-2">
      <p className="text-[12px] leading-[18px] font-semibold text-[#030303]">{entry.title}</p>
      {meta && <p className="text-[11px] leading-4 text-[#71717B]">{meta}</p>}
      {theme && <p className="text-[11px] leading-4 font-medium text-[#B91D34]">{theme}</p>}
      {entry.price > 0 && <p className="text-[12px] leading-[18px] font-bold text-[#030303]">{formatPrice(entry.price)}</p>}
      {entry.items.length > 0 && (
        <>
          {open && (
            <ul className="mt-1 flex flex-col gap-1">
              {entry.items.map((line) => (
                <li key={line.id} className="text-[11px] leading-4 text-[#3F3F47]">
                  {line.label}
                  {line.qty > 1 ? ` × ${line.qty}` : ""}
                </li>
              ))}
            </ul>
          )}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            className="flex items-center gap-0.5 pt-1.5 text-[11px] leading-4 font-semibold text-[#B91D34]"
          >
            {open ? "Hide items" : `Show ${entry.items.length} items`}
            <ChevronDown className={`size-3 transition-transform ${open ? "rotate-180" : ""}`} />
          </button>
        </>
      )}
    </div>
  );
}

function AddonCardMobile({ addon }: { addon: AddonItem }) {
  return (
    <div className="flex w-[147px] flex-col overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white">
      <div className="relative h-24 w-full bg-[#F4F4F5]">
        {addon.image && <Image src={addon.image} alt={addon.title} fill sizes="147px" className="object-cover" />}
        {addon.category && (
          <span className="absolute top-2 left-2 rounded-full bg-[#FDEEF0] px-2 py-[3px] text-[11px] font-semibold tracking-[0.33px] whitespace-nowrap text-[#B4112A] uppercase">
            {addon.category}
          </span>
        )}
      </div>
      <div className="flex flex-col gap-2 p-2">
        <div className="flex flex-col gap-0.5">
          <p className="truncate text-[14px] leading-5 text-[#222]">{addon.title}</p>
          {addon.subCategory && <p className="truncate text-[12px] text-[#71717B]">{addon.subCategory}</p>}
        </div>
        <div className="border-t border-dashed border-[#E4E4E7] pt-2">
          <p className="flex items-baseline gap-0.5 text-[14px] leading-5 font-semibold text-[#030303]">
            {formatPrice(addon.price)}
            {addon.unitLabel && <span className="text-[11px] font-medium text-[#3F3F47]">{addon.unitLabel}</span>}
          </p>
        </div>
      </div>
    </div>
  );
}

function CellContent({ cell }: { cell: CompareCellValue }): ReactNode {
  switch (cell.kind) {
    case "text":
      return (
        <p className={`text-[12px] leading-[18px] ${cell.tone === "success" ? "font-semibold text-[#008236]" : "text-[#030303]"}`}>
          {cell.text}
        </p>
      );
    case "list":
      return (
        <ul className="flex list-disc flex-col gap-1 pl-4">
          {cell.items.map((item, i) => (
            <li key={`${item}-${i}`} className="text-[12px] leading-[18px] text-[#030303]">
              {item}
            </li>
          ))}
        </ul>
      );
    case "note":
      return (
        <div className="flex w-full flex-col gap-0.5 rounded-lg border border-[#E4E4E7] bg-[#EFF6FF] p-2">
          <p className="text-[11px] leading-4 font-bold text-[#1447E6]">✎ YOUR NOTES</p>
          <p className={`text-[12px] leading-[18px] ${cell.text ? "text-[#030303]" : "text-[#71717B]"}`}>
            {cell.text || "Tap to add a note"}
          </p>
        </div>
      );
    case "images":
      return (
        <div className="flex items-start gap-3">
          {cell.images.map((src, i) => {
            const overlay = i === cell.images.length - 1 && cell.extraCount > 0;
            return (
              <div key={src} className="relative size-16 shrink-0 overflow-hidden rounded-[10px] bg-[#F4F4F5]">
                <Image src={src} alt="" fill sizes="64px" className="object-cover" />
                {overlay && (
                  <span className="absolute inset-0 flex items-center justify-center bg-black/60 text-[14px] font-semibold text-white">
                    {cell.extraCount}+
                  </span>
                )}
              </div>
            );
          })}
        </div>
      );
    case "setups":
      return (
        <div className="flex w-full flex-col gap-2">
          {cell.setups.map((entry) => (
            <SetupCardMobile key={entry.id} entry={entry} />
          ))}
        </div>
      );
    case "addons":
      return (
        <div className="flex flex-col gap-2">
          {cell.addons.map((addon) => (
            <AddonCardMobile key={addon.id} addon={addon} />
          ))}
          {cell.extraCount > 0 && <p className="text-[14px] leading-5 font-semibold text-brand-primary">+{cell.extraCount} More</p>}
        </div>
      );
    default:
      return <p className="text-[12px] leading-[18px] text-[#9F9FA9]">—</p>;
  }
}

function PackageHeadCell({ column, onRemove }: { column: ComparePackageColumn; onRemove: (id: string) => void }) {
  return (
    <div
      className={`flex shrink-0 flex-col justify-end gap-1.5 border-r ${BORDER} bg-white px-2.5 py-3`}
      style={{ width: COL_W }}
    >
      <div className="relative h-28 w-full overflow-hidden rounded-xl bg-[#F4F4F5]">
        {column.image && <Image src={column.image} alt={column.title} fill sizes="168px" className="object-cover" />}
        <button
          type="button"
          onClick={() => onRemove(column.packageId)}
          aria-label={`Remove ${column.title} from the comparison`}
          className="absolute top-1.5 right-1.5 flex size-6 items-center justify-center rounded-full bg-white/95 text-[#030303] shadow-[0_1px_3px_rgba(0,0,0,0.2)] print:hidden"
        >
          <X className="size-3.5" />
        </button>
      </div>
      <span
        className="flex h-6 w-fit items-center gap-2 rounded-[52px] py-1 pr-3 pl-1"
        style={{ background: `linear-gradient(to right, #ffffff, ${column.categoryGradientFrom ?? "#FFE5E9"} 80%)` }}
      >
        {column.categoryIcon && <Image src={column.categoryIcon} alt="" width={16} height={16} className="size-4 object-contain" />}
        <span className="text-[11px] leading-4 font-bold tracking-[-0.11px] whitespace-nowrap text-[#3C060D]">
          {column.categoryLabel.toUpperCase()}
        </span>
      </span>
      <p className="text-[14px] leading-5 font-semibold text-[#030303]">
        {column.title}
        {column.variantLabel && <span className="text-[#71717B]"> · {column.variantLabel}</span>}
      </p>
      {column.vendorName && <p className="text-[12px] leading-[18px] text-[#3F3F47]">By {column.vendorName}</p>}
      {column.reviewCount > 0 && (
        <p className="flex items-center gap-1 text-[12px] leading-[18px] text-[#71717B]">
          <Star className="size-3 fill-[#BB4D00] text-[#BB4D00]" />
          {column.rating} from {column.reviewCount} reviews
        </p>
      )}
      <div className="flex flex-col">
        <p className="text-[11px] leading-4 font-medium text-[#9F9FA9]">STARTING FROM</p>
        <p className="text-[16px] leading-6 font-bold text-[#030303]">{formatPrice(column.price)}</p>
      </div>
      <Link
        href={column.href}
        className="flex min-h-9 w-full items-center justify-center rounded-full bg-[#FEF5F7] p-2 text-[12px] leading-[18px] font-semibold whitespace-nowrap text-[#B91D34]"
      >
        View package Details
      </Link>
    </div>
  );
}

function MobileRow({ row, columns, showLabels }: { row: CompareRow; columns: number; showLabels: boolean }) {
  return (
    <div className="flex">
      {showLabels && (
        <div
          className={`sticky left-0 z-10 flex shrink-0 flex-col border-b border-r ${BORDER} bg-white py-3 pr-2.5 pl-4`}
          style={{ width: LABEL_W }}
        >
          {row.label && (
            <span className={`text-[12px] leading-[18px] ${row.labelTone === "danger" ? "text-[#C81E0D]" : "text-[#71717B]"}`}>
              {row.label}
            </span>
          )}
        </div>
      )}
      {row.cells.slice(0, columns).map((cell, i) => {
        const winner = row.winner?.index === i;
        return (
          <div key={i} className={CELL} style={{ width: COL_W }}>
            {winner ? (
              <div className="flex flex-wrap items-center gap-1.5">
                <CellContent cell={cell} />
                <span className="rounded-full border border-[#B91D34] px-2 py-0.5 text-[11px] leading-4 font-bold text-brand-primary">
                  {row.winner!.badge}
                </span>
              </div>
            ) : (
              <CellContent cell={cell} />
            )}
          </div>
        );
      })}
    </div>
  );
}

export default function CompareTableMobile({
  columns,
  sections,
  onRemove,
}: {
  columns: ComparePackageColumn[];
  sections: CompareSection[];
  onRemove: (packageId: string) => void;
}) {
  const [showLabels, setShowLabels] = useState(true);
  const width = (showLabels ? LABEL_W : 0) + columns.length * COL_W;

  return (
    <div className="overflow-x-auto">
      <div style={{ minWidth: Math.max(width, 0) }} className="w-max min-w-full">
        <div className="flex items-stretch">
          {showLabels && (
            <div
              className={`sticky left-0 z-10 flex shrink-0 flex-col justify-end border-r ${BORDER} bg-white py-3 pr-2.5 pl-4`}
              style={{ width: LABEL_W }}
            >
              <button
                type="button"
                onClick={() => setShowLabels(false)}
                className="w-fit rounded-full border border-[#E4E4E7] px-2.5 py-1 text-[11px] leading-4 font-semibold whitespace-nowrap text-[#3F3F47]"
              >
                Hide labels
              </button>
            </div>
          )}
          {columns.map((column) => (
            <PackageHeadCell key={column.packageId} column={column} onRemove={onRemove} />
          ))}
        </div>

        {!showLabels && (
          <button
            type="button"
            onClick={() => setShowLabels(true)}
            className="sticky left-4 my-2 ml-4 rounded-full border border-[#E4E4E7] px-2.5 py-1 text-[11px] leading-4 font-semibold text-[#3F3F47]"
          >
            Show labels
          </button>
        )}

        {sections.map((section) => (
          <Fragment key={section.id}>
            <div className="bg-[#FAFAFA] px-4 py-2.5">
              <p className="sticky left-4 w-fit text-[12px] leading-[18px] font-semibold whitespace-nowrap text-[#3F3F47]">
                {section.title}
              </p>
            </div>
            {section.rows.map((row) => (
              <MobileRow key={row.id} row={row} columns={columns.length} showLabels={showLabels} />
            ))}
          </Fragment>
        ))}
      </div>
    </div>
  );
}
