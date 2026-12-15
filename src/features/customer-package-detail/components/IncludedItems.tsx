"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { OPEN_CUSTOMISE_EVENT } from "@/features/customer-help/helpContext";
import { ChevronRight, XCircle } from "lucide-react";
import type { IncludedItemEntry, IncludedItemLine } from "../types";
import { formatPrice } from "../utils/formatPrice";
import { splitExclusions } from "../utils/splitExclusions";
import type { UseCustomizeWorkshopResult } from "../hooks/useCustomizeWorkshop";
import PlaceholderMedia from "./PlaceholderMedia";
import SectionHeading from "./SectionHeading";
import ItemColourBadge from "./ItemColourBadge";
import CustomizeWorkshopModal from "./CustomizeWorkshopModal";
import IncludedItemImageModal from "./IncludedItemImageModal";

export default function IncludedItems({
  items,
  notIncluded = [],
  workshop,
}: {
  items: IncludedItemEntry[];
  /** Real, vendor-authored exclusions (step2_productsAndPricing.notIncluded) — the footer bar only renders when there's something real to reveal. */
  notIncluded?: string[];
  /** Lifted to PackageDetailPage so StickyBookingCard's add-to-cart call can also read workshop.requests — this used to be owned entirely inside this component, which meant the customize-items requests never reached the cart payload at all. */
  workshop: UseCustomizeWorkshopResult;
}) {
  const [activeSetupId, setActiveSetupId] = useState<string | null>(null);
  const activeSetup = items.find((setup) => setup.id === activeSetupId) ?? null;

  // Help panel's "Open customise editor" (Figma 5.3) — opens the first
  // setup's editor, the same one its own Customise button opens.
  useEffect(() => {
    const open = () => {
      if (!items[0]) return;
      document.getElementById("included")?.scrollIntoView({ behavior: "smooth", block: "start" });
      setActiveSetupId(items[0].id);
    };
    window.addEventListener(OPEN_CUSTOMISE_EVENT, open);
    return () => window.removeEventListener(OPEN_CUSTOMISE_EVENT, open);
  }, [items]);
  const [isExclusionsOpen, setIsExclusionsOpen] = useState(false);
  const [expandedImageSetupId, setExpandedImageSetupId] = useState<string | null>(null);
  const expandedImageSetup = items.find((setup) => setup.id === expandedImageSetupId) ?? null;
  // Keyed by `${setupId}-${detailLabel}` — which "+N more" rows (e.g. this
  // setup's "Structures Included") are currently expanded to show every
  // value instead of just the first + a count.
  // Mobile: which setups have their full items list open (collapsed shows the first 3).
  const [expandedItemSetupIds, setExpandedItemSetupIds] = useState<Set<string>>(new Set());
  const [expandedDetailKeys, setExpandedDetailKeys] = useState<Set<string>>(new Set());

  function toggleItemsExpanded(setupId: string) {
    setExpandedItemSetupIds((prev) => {
      const next = new Set(prev);
      if (next.has(setupId)) next.delete(setupId);
      else next.add(setupId);
      return next;
    });
  }

  function toggleDetailExpanded(key: string) {
    setExpandedDetailKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  // Vendors sometimes pack several bullet lines into one array entry
  // (`"•Cake table \n•Fairy lights \n•Led age letter"`) instead of pressing
  // Enter between them on the vendor form, which would've split them into
  // separate array elements. Flatten on "\n" and strip any "•" the vendor
  // already typed, so each line still renders as its own bullet regardless
  // of which way the vendor entered it.
  const flatExclusions = splitExclusions(notIncluded);

  // Any setup with at least one real item has something to open "Customize
  // items" on — the heading flags that up front rather than the customer
  // discovering it setup by setup.
  const hasCustomizableItems = items.some((setup) => setup.items.length > 0);

  // "Check Exclusions" bar (Figma node 3233:26310) — the footer of the same
  // card as the setups, not a separate card below it. Renders nothing when the
  // vendor listed no exclusions.
  function exclusionsFooter(extraClassName = "", compact = false) {
    if (flatExclusions.length === 0) return null;
    return (
      <div className={`border-t border-[#E4E4E7] bg-[#FAFAFA] ${extraClassName}`}>
        <button
          type="button"
          onClick={() => setIsExclusionsOpen((open) => !open)}
          aria-expanded={isExclusionsOpen}
          className={`flex w-full items-center gap-1 text-left ${compact ? "px-3 py-2.5" : "px-7 py-2"}`}
        >
          <span
            className={`font-figtree font-medium ${compact ? "text-[14px] text-[#B4112A]" : "text-[16px] leading-6 text-[#B91D34]"}`}
          >
            Check Exclusions
          </span>
          <img
            src="/images/customer/package-detail/arrow-right.svg"
            alt=""
            className={`shrink-0 transition-transform ${compact ? "h-4 w-4" : "h-5 w-5"} ${isExclusionsOpen ? "rotate-90" : ""}`}
          />
        </button>

        {isExclusionsOpen && (
          <div className={`border-t border-[#E4E4E7] py-4 ${compact ? "px-3" : "px-7"}`}>
            <p className="mb-3 font-figtree text-[12px] leading-[20px] font-medium tracking-[0.03em] text-[#71717B]">
              EXCLUSIONS ({flatExclusions.length})
            </p>
            <div className="flex flex-col gap-2">
              {flatExclusions.map((exclusion, i) => (
                <div key={i} className="flex items-start gap-2">
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#B4112A]" strokeWidth={1.5} />
                  <span className="font-figtree text-[14px] leading-[20px] text-[#3F3F47]">{exclusion}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // The checklist itself stays as the vendor listed it, but the colour badge
  // beside each item has to follow what the customer picked in the modal
  // (vendor-palette pick in the item details, or custom colours in Customize
  // items), which lives only in the workshop's own state.
  function withLiveColours(setupId: string, line: IncludedItemLine): IncludedItemLine {
    const live = workshop.itemsBySetup[setupId]?.find((item) => item.id === line.id);
    return live ? { ...line, colours: live.colours, customColours: live.customColours } : line;
  }

  return (
    <section id="included" className="border-t border-black/5 pt-5 md:pt-8">
      <div className="hidden md:block">
        <SectionHeading>
          What&apos;s Included
          {items.length > 0 && <span> · {items.length} setup{items.length === 1 ? "" : "s"}</span>}
          {hasCustomizableItems && (
            <span className="ml-1 inline-flex items-center gap-1.5 rounded-full border border-[#F0596F]/30 bg-[#FFF0F2] px-2.5 py-1 font-figtree text-[11px] font-semibold text-[#F0596F]">
              {/* Figma node 3233:25607 — palette icon. */}
              <span
                aria-hidden
                className="h-3.5 w-3.5 shrink-0 bg-current"
                style={{
                  WebkitMask: "url(/images/customer/package-detail/customizable-palette.svg) center / contain no-repeat",
                  mask: "url(/images/customer/package-detail/customizable-palette.svg) center / contain no-repeat",
                }}
              />
              Customizable
            </span>
          )}
        </SectionHeading>
      </div>

      {/* Mobile header (Figma node 3642:97078): accent bar, 18px title and a Customisable tag. */}
      <div className="mb-3 flex items-start gap-1 md:hidden">
        <h2 className="flex items-center gap-2.5 font-figtree text-[18px] font-semibold text-[#222]">
          <span className="h-[22px] w-1 rounded-[2px] bg-[#F0596F]" />
          What&apos;s Included
        </h2>
        {hasCustomizableItems && (
          <span className="flex items-center gap-1.5 rounded-full bg-[#FEF5F7] px-2.5 py-1 font-figtree text-[12px] leading-4 font-medium whitespace-nowrap text-[#B4112A]">
            <span
              aria-hidden
              className="h-3.5 w-3.5 shrink-0 bg-current"
              style={{
                WebkitMask: "url(/images/customer/package-detail/customizable-palette.svg) center / contain no-repeat",
                mask: "url(/images/customer/package-detail/customizable-palette.svg) center / contain no-repeat",
              }}
            />
            Customisable
          </span>
        )}
      </div>

      {/* Desktop/tablet layout — unchanged. */}
      <div className="hidden overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white md:block">
        <div className="flex flex-col p-4">
          {items.map((setup, i) => {
            // Not "how many items are customisable" — how many the customer
            // has actually changed via "View setup" so far. Live off the
            // workshop's own request list, so it starts unshown and grows as
            // the customer customizes, rather than a fixed count baked in
            // at load.
            const requestCount = workshop.requests.filter((r) => r.setupId === setup.id).length;
            // The checklist stays exactly as the vendor listed it — customer
            // edits made in "Customize items" are requests, shown only in the
            // modal's "Your requests" list and the customisations chip below,
            // never applied to this list.
            const liveItems = setup.items;
            return (
            <div
              key={setup.id}
              className={`flex flex-col gap-4 py-4 first:pt-0 last:pb-0 ${
                i > 0 ? "border-t border-[#E4E4E7]" : ""
              }`}
            >
              {/* Top: image + info + View setup */}
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                {setup.image ? (
                  <button
                    type="button"
                    onClick={() => setExpandedImageSetupId(setup.id)}
                    aria-label={`View larger image of ${setup.title}`}
                    className="relative h-[178px] w-full shrink-0 overflow-hidden rounded-xl sm:w-[216px]"
                  >
                    <Image src={setup.image} alt={setup.title} fill sizes="(min-width: 640px) 216px, 100vw" className="object-cover" />
                  </button>
                ) : (
                  <div className="relative h-[178px] w-full shrink-0 overflow-hidden rounded-xl sm:w-[216px]">
                    <PlaceholderMedia seed={i} className="absolute inset-0" />
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <h3 className="font-figtree text-[18px] font-medium leading-[26px] tracking-[-0.02em] text-[#3F3F47]">
                    {setup.title}
                  </h3>

                  {/* Vendor-authored free text — only Decorator/PAV/DJArtist
                      have this field on their schema at all (see
                      getPackageDetail.ts's mapIncludedItems*), so it's
                      simply absent for other vendor types rather than a
                      placeholder standing in for it. */}
                  {setup.description && (
                    <ul className="mt-1 flex flex-col gap-0.5">
                      {setup.description
                        .split("\n")
                        .map((line) => line.trim())
                        .filter(Boolean)
                        .map((line, j) => (
                          <li
                            key={j}
                            className="font-figtree text-[13px] leading-4.5 text-[#71717B]"
                          >
                            {line}
                          </li>
                        ))}
                    </ul>
                  )}

                  <div className="mt-2 flex flex-col gap-1">
                    {setup.details.map((detail) => {
                      const key = `${setup.id}-${detail.label}`;
                      const isExpanded = expandedDetailKeys.has(key);
                      return (
                        <p key={detail.label} className="font-figtree text-[12px] leading-[16px] text-[#71717B]">
                          {detail.label}:{" "}
                          <span className="text-[#3F3F47]">
                            {isExpanded && detail.allValues ? detail.allValues.join(", ") : detail.value}
                            {detail.moreCount ? (
                              <>
                                {!isExpanded && ", "}
                                <button
                                  type="button"
                                  onClick={() => toggleDetailExpanded(key)}
                                  className="underline"
                                >
                                  {isExpanded ? "Show less" : `+${detail.moreCount} more`}
                                </button>
                              </>
                            ) : null}
                          </span>
                        </p>
                      );
                    })}
                  </div>

                  <div className="mt-3 font-figtree text-[18px] font-bold text-brand-950">
                    {formatPrice(setup.price)}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveSetupId(setup.id)}
                  className="flex shrink-0 items-center gap-1.5 self-start rounded-2xl border border-[#F0596F] bg-white py-[9px] pr-[13px] pl-[9px] font-figtree text-[12px] font-semibold text-[#F0596F] transition hover:bg-black/5"
                >
                  {/* Figma node 3233:25879 — "View & Customise", the icon
                      file has a hard-coded dark fill, so it's used as a CSS
                      mask over currentColor to pick up the button's pink. */}
                  <span
                    aria-hidden
                    className="h-4 w-4 shrink-0 bg-current"
                    style={{
                      WebkitMask: "url(/images/customer/package-detail/view-customise.svg) center / contain no-repeat",
                      mask: "url(/images/customer/package-detail/view-customise.svg) center / contain no-repeat",
                    }}
                  />
                  View & Customise
                </button>
              </div>

              {liveItems.length > 0 && (
                <>
                  <hr className="border-dashed border-black/10" />

                  {/* Bottom: items checklist + customisations chip */}
                  <div className="flex flex-col justify-between gap-4 pb-3 sm:flex-row">
                    <div className="flex-1">
                      <p className="mb-3 font-figtree text-[12px] leading-[20px] font-medium tracking-[0.03em] text-[#71717B]">
                        ITEMS ({liveItems.length} Items)
                      </p>
                      <div className="grid grid-cols-1 gap-x-8 gap-y-2 sm:grid-cols-2">
                        {liveItems.map((line) => (
                          <div
                            key={line.id}
                            className={`flex items-start gap-2 ${line.removalRequested ? "text-neutral-tertiary line-through" : ""}`}
                          >
                            {/* Figma node 3233:25983 — the filled pink check
                                circle, replacing the generic green outline
                                lucide icon. */}
                            <span className="flex h-5 shrink-0 items-center">
                              <img
                                src="/images/customer/package-detail/item-check-circle.svg"
                                alt=""
                                className={`h-3.5 w-3.5 shrink-0 ${line.removalRequested ? "opacity-40 grayscale" : ""}`}
                              />
                            </span>
                            {/* Inline flow: the badges continue on the last line of the name instead of starting a new row. */}
                            <span className="min-w-0 flex-1">
                            <span
                              className={`font-figtree text-[14px] leading-5 ${line.removalRequested ? "" : "text-[#3F3F47]"}`}
                            >
                              {/* Volume (Low/Medium/High density) only
                                  applies to Flowers (2026-10-04) and
                                  replaces the concept of a countable
                                  quantity for that item, so "× N" is
                                  dropped whenever it applies — same rule as
                                  SetupDetailPanel/CustomizeWorkshopModal. */}
                              {line.label}
                              {!(line.category === "Flowers" && line.volume) && (
                                <>
                                  {" "}
                                  <span className="whitespace-nowrap">×&nbsp;{line.qty}</span>
                                </>
                              )}
                            </span>
                            <span className="ml-2 inline-flex flex-wrap items-center gap-1.5 align-middle empty:hidden">
                              {!line.removalRequested && <ItemColourBadge item={withLiveColours(setup.id, line)} />}
                              {line.isNew && (
                              <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 no-underline">
                                New
                              </span>
                            )}
                            </span>
                          </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {requestCount > 0 && (
                      <div className="shrink-0">
                        <span className="inline-flex h-8 min-h-8 w-[139px] items-center justify-center rounded-full bg-[#FFFBEB] px-4 font-figtree text-[13px] font-medium text-amber-700">
                          {requestCount} customisation{requestCount === 1 ? "" : "s"}
                        </span>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
            );
          })}
        </div>
        {exclusionsFooter()}
      </div>

      {/* Mobile layout (Figma node 3642:97078) — one block per setup: a small
          image beside the setup type, name and price, a three-column attributes
          strip, the items checklist (first three, then "Show all"), and a
          full-width "View & Customize" pill; "Check Exclusions" closes the card. */}
      <div className="flex flex-col overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white md:hidden">
        <div className="flex flex-col px-3">
          {items.map((setup, i) => {
            const requestCount = workshop.requests.filter((r) => r.setupId === setup.id).length;
            const liveItems = setup.items;
            const itemsOpen = expandedItemSetupIds.has(setup.id);
            const shownItems = itemsOpen ? liveItems : liveItems.slice(0, 3);
            const setupType = setup.details.find((d) => d.label === "Setup type")?.value;
            // Attributes strip: Decorating, Theme, Setup type — whichever the vendor filled in.
            const attributes = ["Decorating", "Theme", "Setup type"]
              .map((label) => setup.details.find((d) => d.label === label))
              .filter((d): d is NonNullable<typeof d> => Boolean(d));
            return (
              <div
                key={setup.id}
                className={`flex flex-col gap-2 py-3 ${i > 0 ? "border-t border-[#E4E4E7]" : ""}`}
              >
                <div className="flex h-[74px] items-center gap-3">
                  {setup.image ? (
                    <button
                      type="button"
                      onClick={() => setExpandedImageSetupId(setup.id)}
                      aria-label={`View larger image of ${setup.title}`}
                      className="relative h-[74px] w-[95px] shrink-0 overflow-hidden rounded-xl"
                    >
                      <Image src={setup.image} alt={setup.title} fill sizes="95px" className="object-cover" />
                    </button>
                  ) : (
                    <div className="relative h-[74px] w-[95px] shrink-0 overflow-hidden rounded-xl">
                      <PlaceholderMedia seed={i} className="absolute inset-0" />
                    </div>
                  )}
                  <div className="flex min-w-0 flex-1 flex-col justify-center gap-1">
                    <div className="flex flex-col">
                      {setupType && (
                        <span className="font-figtree text-[12px] leading-[18px] text-[#71717B]">{setupType} setup</span>
                      )}
                      <p className="font-figtree text-[16px] leading-6 font-medium text-[#030303]">{setup.title}</p>
                    </div>
                    <p className="font-figtree text-[16px] leading-6 font-semibold text-[#030303]">
                      {formatPrice(setup.price)}
                    </p>
                  </div>
                </div>

                {attributes.length > 0 && (
                  <div className="flex items-stretch rounded-xl bg-[#FAFAFA] py-3">
                    {attributes.map((detail, index) => {
                      const key = `${setup.id}-${detail.label}-m`;
                      const isExpanded = expandedDetailKeys.has(key);
                      return (
                        <div
                          key={detail.label}
                          className={`flex min-w-0 flex-1 flex-col gap-0.5 px-3 ${index < attributes.length - 1 ? "border-r border-[#E4E4E7]" : ""}`}
                        >
                          <span className="font-figtree text-[12px] leading-[18px] text-[#71717B]">{detail.label}</span>
                          <p className="font-figtree text-[14px] leading-5 font-medium text-[#030303]">
                            {isExpanded && detail.allValues ? detail.allValues.join(", ") : detail.value}
                            {detail.moreCount ? (
                              <>
                                {!isExpanded && " "}
                                <button type="button" onClick={() => toggleDetailExpanded(key)} className="underline">
                                  {isExpanded ? "Show less" : `+${detail.moreCount}`}
                                </button>
                              </>
                            ) : null}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}

                {liveItems.length > 0 && (
                  <div className="flex flex-col gap-2.5">
                    <div className="flex items-center gap-2">
                      <p className="font-figtree text-[12px] leading-[18px] font-medium text-[#71717B]">
                        ITEMS ({liveItems.length})
                      </p>
                      {requestCount > 0 && (
                        <span className="rounded-full bg-[#FEF3E2] px-2.5 py-1 font-figtree text-[11px] font-medium text-[#C2410C]">
                          {requestCount} customisation{requestCount === 1 ? "" : "s"} requested
                        </span>
                      )}
                    </div>
                    <div className="flex flex-col gap-2.5">
                      {shownItems.map((line) => (
                        <div
                          key={line.id}
                          className={`flex items-start gap-2 ${line.removalRequested ? "text-neutral-tertiary line-through" : ""}`}
                        >
                          <span className="flex h-5 shrink-0 items-center">
                            <img
                              src="/images/customer/package-detail/item-check-circle.svg"
                              alt=""
                              className={`h-3.5 w-3.5 shrink-0 ${line.removalRequested ? "opacity-40 grayscale" : ""}`}
                            />
                          </span>
                          {/* Inline flow: the badges continue on the last line of the name instead of starting a new row. */}
                            <span className="min-w-0 flex-1">
                            <span
                              className={`font-figtree text-[14px] leading-5 ${line.removalRequested ? "" : "text-[#3F3F47]"}`}
                            >
                            {line.label}
                              {!(line.category === "Flowers" && line.volume) && (
                                <>
                                  {" "}
                                  <span className="whitespace-nowrap">×&nbsp;{line.qty}</span>
                                </>
                              )}
                            </span>
                            <span className="ml-2 inline-flex flex-wrap items-center gap-1.5 align-middle empty:hidden">
                              {!line.removalRequested && <ItemColourBadge item={withLiveColours(setup.id, line)} />}
                              {line.isNew && (
                            <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 no-underline">
                              New
                            </span>
                          )}
                            </span>
                          </span>
                        </div>
                      ))}
                      {liveItems.length > 3 && (
                        <button
                          type="button"
                          onClick={() => toggleItemsExpanded(setup.id)}
                          aria-expanded={itemsOpen}
                          className="flex w-fit items-center gap-1 font-figtree text-[14px] leading-5 font-medium text-[#3F3F47]"
                        >
                          {itemsOpen ? "Show fewer items" : `Show all ${liveItems.length} items`}
                          <ChevronRight className={`h-4 w-4 transition-transform ${itemsOpen ? "-rotate-90" : ""}`} />
                        </button>
                      )}
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setActiveSetupId(setup.id)}
                  className="flex w-full items-center justify-center gap-1.5 rounded-full border border-[#F0596F] bg-white px-3.5 py-2 font-figtree text-[14px] leading-5 font-medium text-[#F0596F]"
                >
                  <span
                    aria-hidden
                    className="h-3.5 w-3.5 shrink-0 bg-current"
                    style={{
                      WebkitMask: "url(/images/customer/package-detail/view-customise.svg) center / contain no-repeat",
                      mask: "url(/images/customer/package-detail/view-customise.svg) center / contain no-repeat",
                    }}
                  />
                  View & Customize
                </button>
              </div>
            );
          })}
        </div>
        {exclusionsFooter("", true)}
      </div>

      {activeSetup && (
        <CustomizeWorkshopModal
          setup={activeSetup}
          items={workshop.itemsBySetup[activeSetup.id] ?? []}
          workshop={workshop}
          onClose={() => setActiveSetupId(null)}
        />
      )}

      <IncludedItemImageModal
        isOpen={expandedImageSetup !== null}
        onClose={() => setExpandedImageSetupId(null)}
        image={expandedImageSetup?.image ?? null}
        alt={expandedImageSetup?.title ?? ""}
      />
    </section>
  );
}
