"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { XCircle } from "lucide-react";
import CollapsibleSection from "./CollapsibleSection";
import SetupArticleCard, { type SetupArticleCardProps, type SetupRequest } from "./SetupArticleCard";
import AddOnRow from "./AddOnRow";
import AllPoliciesContent from "./AllPoliciesContent";
import PriceBreakdownContent from "./PriceBreakdownContent";
import VendorNoteSection from "./VendorNoteSection";
import type { BookingAddon } from "../types";
import { getPackageDetail } from "@/features/customer-package-detail/services/getPackageDetail";
import type { IncludedItemLine, PackageDetail } from "@/features/customer-package-detail/types";
import { formatPrice } from "@/features/customer-cart/utils/currency";
import { formatShortDate, getCancellationTiers } from "@/features/customer-package-detail/utils/cancellationPolicy";
import type { RawCustomizeRequest } from "@/lib/customerCheckoutApi";

const FALLBACK_IMAGE = "/images/customer/packages-pics.png";
const MODAL_ICON_DIR = "/images/customer/booking-summary/modal";

// Figma icon assets (3642:125095). The calendar/map/event svgs are cropped
// glyphs that Figma insets inside a 14px box, so they're positioned the same.
const ICON_INSET: Record<string, string> = {
  calendar: "10.42% 8.33% 8.33% 8.33%",
  map: "8.33% 16.67% 8.34% 16.67%",
  event: "8.33%",
};

function HeaderIcon({ src, size }: { src: string; size: number }) {
  const inset = ICON_INSET[src];
  return (
    <span aria-hidden="true" className="relative inline-block shrink-0 overflow-hidden" style={{ width: size, height: size }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- tiny static svg from Figma */}
      <img
        src={`${MODAL_ICON_DIR}/${src}.svg`}
        alt=""
        className={inset ? "absolute block max-w-none" : "block h-full w-full"}
        style={inset ? { inset } : undefined}
      />
    </span>
  );
}

function HeaderMeta({ icon, text }: { icon: string; text: string }) {
  return (
    <span className="flex items-center gap-1.5 font-figtree text-[12px] leading-[18px] text-[#3F3F47]">
      <HeaderIcon src={icon} size={icon === "sun" ? 18 : 14} />
      {text}
    </span>
  );
}

// colours on both the original catalog item and a real request are colour
// ids (see PDP's toggleColour) — resolved to their display labels via the
// item's own colourOptions, same as everywhere else this project shows a
// picked colour.
function colourLabels(ids: string[] | undefined, line: IncludedItemLine | undefined): string {
  if (!ids?.length) return "";
  return ids.map((id) => line?.colourOptions?.find((c) => c.id === id)?.label ?? id).join(", ");
}

// Diffs a real customize request against the setup's own original catalog
// item to build the old-value/new-value attributes SetupArticleCard shows —
// "change" gets a strikethrough old value, "add" shows only the new value
// (there's no "old" for a brand-new item), matching PDP's own workshop UI.
function buildRequestAttributes(request: RawCustomizeRequest, original: IncludedItemLine | undefined) {
  const attributes: { label: string; oldValue?: string; newValue: string }[] = [];
  const isChange = request.requestType === "change";
  if (request.type) {
    attributes.push({
      label: original?.typeLabel || "Type",
      oldValue: isChange ? original?.type : undefined,
      newValue: request.type,
    });
  }
  if (request.colours?.length) {
    attributes.push({
      label: "Colour",
      oldValue: isChange ? colourLabels(original?.colours, original) || undefined : undefined,
      newValue: request.colours.join(", "),
    });
  }
  if (request.volume) {
    attributes.push({
      label: "Volume",
      oldValue: isChange ? original?.volume : undefined,
      newValue: request.volume,
    });
  }
  return attributes;
}

function mapSetups(detail: PackageDetail, customizeRequests: RawCustomizeRequest[]): SetupArticleCardProps[] {
  return detail.includedItems.map((entry) => ({
    image: entry.image || FALLBACK_IMAGE,
    title: entry.title,
    price: entry.price ? formatPrice(entry.price) : "",
    // Same "+N more" expand data PDP's What's Included section already
    // carries on each detail (Decorating/Structures Included/Theme/Setup
    // type) — this used to only keep {label, value} and silently drop
    // moreCount/allValues, so the expand control never had anything to work
    // with here even though the same real data was right there.
    details: entry.details
      .filter((d) => d.value && d.value !== "—")
      .map((d) => ({ label: d.label, value: d.value, moreCount: d.moreCount, allValues: d.allValues })),
    items: [
      ...entry.items.map((line) => {
        const request = customizeRequests.find((r) => r.setupId === entry.id && r.itemId === line.id);
        const requests: SetupRequest[] = [];
        if (request?.requestType === "remove") {
          requests.push({ status: "removal", label: line.label });
        } else if (request) {
          requests.push({
            status: request.requestType === "add" ? "adding" : "change",
            attributes: buildRequestAttributes(request, line),
          });
        }
        return {
          name: line.label,
          quantity: request?.quantity ?? line.qty,
          subtitle: [line.category, line.type, colourLabels(line.colours, line)].filter(Boolean).join(" · "),
          requests,
        };
      }),
      // Brand-new items added via the workshop have no catalog line to
      // start from — they only exist as a request.
      ...customizeRequests
        .filter(
          (r) =>
            r.setupId === entry.id &&
            r.requestType === "add" &&
            !entry.items.some((line) => line.id === r.itemId)
        )
        .map((request) => ({
          name: request.label,
          quantity: request.quantity ?? 1,
          subtitle: "",
          requests: [{ status: "adding" as const, attributes: buildRequestAttributes(request, undefined) }],
        })),
    ],
  }));
}

export type ServiceDetailsModalProps = {
  isOpen: boolean;
  onClose: () => void;
  packageId?: string;
  sessionId?: string;
  lineId?: string;
  /** Original CartItem._id — what the PDP's editItemId prefill needs (lineId is a different, checkout-session-only id). */
  cartItemId?: string | null;
  vendorName: string;
  serviceName: string;
  packageTier: string;
  date: string;
  /** Raw ISO event date — the refund windows under "All policies" are counted back from it. */
  eventDateIso?: string;
  time: string;
  location: string;
  eventType?: string;
  price: string;
  addons?: BookingAddon[];
  note?: string;
  noteAttachments?: string[];
  customizeRequests?: RawCustomizeRequest[];
  onNoteSaved?: () => void;
};

export default function ServiceDetailsModal({
  isOpen,
  onClose,
  packageId,
  sessionId,
  lineId,
  cartItemId,
  vendorName,
  serviceName,
  packageTier,
  date,
  eventDateIso,
  time,
  location,
  eventType,
  price,
  addons = [],
  note = "",
  noteAttachments = [],
  customizeRequests = [],
  onNoteSaved,
}: ServiceDetailsModalProps) {
  const [detail, setDetail] = useState<PackageDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !packageId) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    getPackageDetail(packageId)
      .then((result) => {
        if (!cancelled) setDetail(result);
      })
      .catch(() => {
        if (!cancelled) setError("Couldn't load the full package details right now.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, packageId]);

  if (!isOpen) return null;

  const setups = detail ? mapSetups(detail, customizeRequests) : [];
  // Same flattening as the PDP's "Check Exclusions" (IncludedItems.tsx) —
  // vendors sometimes pack several bullet lines into one array entry
  // ("•Cake table \n•Fairy lights \n•Led age letter") instead of one entry
  // per line, so this splits on "\n" and strips any "•" already typed.
  const notIncluded = (detail?.notIncluded ?? []).flatMap((exclusion) =>
    exclusion
      .split("\n")
      .map((line) => line.trim().replace(/^•\s*/, ""))
      .filter(Boolean)
  );
  const policies = detail?.policies ?? [];

  const tiers = eventDateIso ? getCancellationTiers(eventDateIso) : null;
  const cancellationTiers = tiers
    ? { freeUntil: formatShortDate(tiers.fullRefundCutoff), halfUntil: formatShortDate(tiers.halfRefundCutoff) }
    : null;

  // Team & equipment is already folded into each entry.price by
  // getPackageDetail.ts's distributeTeamAndEquipmentCharge (PM instruction:
  // no explicit line for it anywhere customer-facing) — itemsSubtotal
  // already carries the full charge, so it's not added again here.
  const itemsSubtotal = detail ? detail.includedItems.reduce((sum, entry) => sum + entry.price, 0) : 0;
  const addonsSubtotal = addons.reduce((sum, addon) => sum + addon.amount * addon.quantity, 0);
  const breakdownSubtotal = itemsSubtotal + addonsSubtotal;
  const gstPercent = detail?.pricing.gstPercent ?? 0;
  const gstAmount = Math.round((breakdownSubtotal * gstPercent) / 100);
  const breakdownTotal = breakdownSubtotal + gstAmount;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto sm:p-4 md:p-8">
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="relative z-10 flex min-h-full w-full flex-col bg-white sm:min-h-0 sm:max-w-[640px] sm:rounded-[24px] sm:shadow-xl">
        <div className="flex flex-col gap-2 border-b border-[#E4E4E7] px-7 pt-5 pb-[21px]">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="font-figtree text-[12px] font-normal leading-[18px] text-[#71717B]">
                {vendorName}
              </span>
              <h2 className="font-figtree text-[18px] font-semibold leading-[28px] tracking-[-0.27px] text-[#030303]">
                {serviceName}
                {packageTier ? <> &middot; {packageTier}</> : null}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-[#F4F4F5]"
            >
              <HeaderIcon src="close" size={16} />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <HeaderMeta icon="calendar" text={date} />
            <HeaderMeta icon="sun" text={time} />
            <HeaderMeta icon="map" text={location} />
            {eventType && <HeaderMeta icon="event" text={eventType} />}
          </div>

          <div className="flex items-center justify-between pt-1.5">
            <span className="font-figtree text-[18px] font-semibold leading-[20px] text-[#030303]">
              {price}
            </span>

            <Link
              href={
                packageId && cartItemId
                  ? `/packages/${packageId}?editItemId=${cartItemId}&returnTo=/booking-summary`
                  : "/cart"
              }
              className="flex items-center gap-1.5 font-figtree text-[14px] font-semibold leading-[22px] text-brand-primary"
            >
              <HeaderIcon src="edit" size={16} />
              Edit Package
            </Link>
          </div>
        </div>

        <div className="flex flex-col px-4 sm:px-7">
          {loading && (
            <p className="py-8 text-center font-figtree text-[13px] text-[#71717B]">
              Loading package details…
            </p>
          )}

          {error && (
            <p className="py-8 text-center font-figtree text-[13px] text-[#E7000B]">{error}</p>
          )}

          {!loading && !error && detail && (
            <>
              <CollapsibleSection
                label="Setups"
                count={`${setups.length} setup${setups.length === 1 ? "" : "s"}`}
                defaultOpen
              >
                <div className="flex flex-col gap-4">
                  {setups.map((article, i) => (
                    <SetupArticleCard key={i} {...article} />
                  ))}
                </div>
              </CollapsibleSection>

              <CollapsibleSection label="Add-ons" count={`${addons.length}`} defaultOpen>
                <div className="flex flex-col gap-5">
                  {addons.map((addon) => (
                    <AddOnRow
                      key={addon.id}
                      variant="modal"
                      image={addon.image || FALLBACK_IMAGE}
                      name={addon.name}
                      quantity={addon.quantity}
                      price={addon.price}
                      category={[addon.category, addon.subCategory].filter(Boolean).join(" · ")}
                      attributes={addon.color ? [{ label: "Color", value: addon.color }] : []}
                    />
                  ))}
                </div>
              </CollapsibleSection>

              <CollapsibleSection label="Not included" count={`${notIncluded.length}`}>
                <div className="flex flex-col gap-2 rounded-2xl bg-[#F4F4F5] p-4">
                  {notIncluded.map((name, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#B4112A]" strokeWidth={1.5} />
                      <span className="font-figtree text-[14px] leading-[20px] text-[#3F3F47]">{name}</span>
                    </div>
                  ))}
                </div>
              </CollapsibleSection>

              {sessionId && lineId && (
                <CollapsibleSection label="Vendor Notes" defaultOpen>
                  <VendorNoteSection
                    sessionId={sessionId}
                    lineId={lineId}
                    initialNote={note}
                    initialAttachments={noteAttachments}
                    onSaved={onNoteSaved}
                  />
                </CollapsibleSection>
              )}

              <CollapsibleSection label="Pricing Breakdown" defaultOpen>
                <PriceBreakdownContent
                  basePackage={formatPrice(itemsSubtotal)}
                  addonCount={addons.length}
                  addonsTotal={formatPrice(addonsSubtotal)}
                  subtotal={formatPrice(breakdownSubtotal)}
                  gstPercent={gstPercent}
                  gstAmount={formatPrice(gstAmount)}
                  total={formatPrice(breakdownTotal)}
                />
              </CollapsibleSection>

              <CollapsibleSection label="All policies" count={`${policies.length + (cancellationTiers ? 1 : 0)}`} defaultOpen>
                <AllPoliciesContent policies={policies} cancellationTiers={cancellationTiers} />
              </CollapsibleSection>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
