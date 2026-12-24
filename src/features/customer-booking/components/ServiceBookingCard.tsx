"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Pencil } from "lucide-react";
import ServiceDetailsModal from "./ServiceDetailsModal";
import AddOnRow from "./AddOnRow";
import type { BookingAddon } from "../types";
import type { RawCustomizeRequest } from "@/lib/customerCheckoutApi";

const FALLBACK_IMAGE = "/images/customer/packages-pics.png";
const ICON_DIR = "/images/customer/booking-summary/card";

export type ServiceBookingCardProps = {
  packageId?: string;
  sessionId?: string;
  lineId?: string;
  /** The CartItem._id this line came from — what "Edit Package" needs (lineId is a different, checkout-session-only id). Null/undefined if this session wasn't created from the cart. */
  cartItemId?: string | null;
  image: string;
  categoryLabel: string;
  categoryIcon: string;
  categoryGradientFrom: string;
  vendorName: string;
  serviceName: string;
  packageTier: string;
  date: string;
  eventDateIso?: string;
  time: string;
  location: string;
  eventType?: string;
  cancellationNote: string;
  /** Which refund tier cancellationNote reflects — same three-tier color coding as cart's PackageInfo.tsx. Null when the note is an availability/bookability warning instead (already red via isBookable). */
  cancellationTierStatus?: "full" | "half" | "none" | null;
  isBookable?: boolean;
  price: string;
  addons?: BookingAddon[];
  note?: string;
  noteAttachments?: string[];
  customizeRequests?: RawCustomizeRequest[];
  onUpdated?: () => void;
};

/** Figma's Linear icon set — 18px glyphs, one svg each. */
function Icon({ name, size = 18 }: { name: string; size?: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- tiny static svg from Figma
    <img
      src={`${ICON_DIR}/${name}.svg`}
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      className="shrink-0"
      style={{ width: size, height: size }}
    />
  );
}

function MetaItem({ icon, text }: { icon: string; text: string }) {
  return (
    <span className="flex min-w-0 items-center gap-2 font-figtree text-[14px] leading-[22px] font-normal text-[#3F3F47]">
      <Icon name={icon} />
      <span className="truncate">{text}</span>
    </span>
  );
}

/** Thin vertical rule between two meta items — phones only (Figma 3642:129770). */
function MetaDivider() {
  return <span aria-hidden="true" className="h-3 w-px shrink-0 bg-[#E4E4E7] sm:hidden" />;
}

export default function ServiceBookingCard({
  packageId,
  sessionId,
  lineId,
  cartItemId,
  image,
  categoryLabel,
  categoryIcon,
  categoryGradientFrom,
  vendorName,
  serviceName,
  packageTier,
  date,
  eventDateIso,
  time,
  location,
  eventType,
  cancellationNote,
  cancellationTierStatus = null,
  isBookable = true,
  price,
  addons = [],
  note = "",
  noteAttachments = [],
  customizeRequests = [],
  onUpdated,
}: ServiceBookingCardProps) {
  const [isAddonsOpen, setIsAddonsOpen] = useState(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const showAddons = isAddonsOpen && addons.length > 0;

  return (
    <div className="flex w-full max-w-[799px] flex-col overflow-hidden rounded-[24px] border border-[#E4E4E7] bg-white">
      <div className="flex flex-col sm:h-[246px] sm:flex-row sm:gap-4">
        <div className="relative h-[160px] w-full shrink-0 sm:h-full sm:w-[226px]">
          <Image src={image} alt={serviceName} fill sizes="(min-width: 640px) 226px, 100vw" className="object-cover" />
        </div>

        <div className="flex flex-1 flex-col sm:justify-center sm:gap-2 sm:overflow-hidden sm:py-4 sm:pr-6">
          {/* Phone: badge + Edit Package, then title/vendor in one padded block. */}
          <div className="flex flex-col gap-1 p-3 pb-0 sm:gap-2 sm:p-0">
            <div className="flex items-center justify-between gap-4 sm:items-start">
              <div
                className="flex h-6 w-fit shrink-0 items-center gap-2 rounded-[52px] py-1 pr-3 pl-1"
                style={{
                  background: `linear-gradient(to right, #ffffff, ${categoryGradientFrom} 80%)`,
                }}
              >
                <Image
                  src={categoryIcon}
                  alt={categoryLabel}
                  width={16}
                  height={16}
                  className="h-4 w-4 rounded-full object-contain"
                />
                <span className="font-figtree text-[12px] leading-[18px] font-bold tracking-[-0.01em] whitespace-nowrap text-brand-950 uppercase">
                  {categoryLabel}
                </span>
              </div>

              <Link
                // Same editItemId pattern cart's own "Edit Package" uses
                // (getCartPageData.ts's href) — reopens the PDP prefilled from
                // this exact line instead of just dumping the customer on
                // /cart with nothing pre-selected. returnTo sends "Save
                // changes" back to Booking Summary instead of /cart.
                href={
                  packageId && cartItemId
                    ? `/packages/${packageId}?editItemId=${cartItemId}&returnTo=/booking-summary`
                    : "/cart"
                }
                className="flex shrink-0 items-center gap-1.5 py-1 font-figtree text-[14px] leading-[22px] font-semibold text-[#3F3F47] max-sm:underline"
              >
                <Pencil size={14} className="max-sm:hidden" />
                Edit Package
              </Link>
            </div>

            <div className="flex flex-col gap-1 sm:gap-2">
              <p className="font-figtree text-[16px] leading-6 font-medium text-[#030303] sm:leading-none">
                {serviceName}
                {packageTier && <span className="text-[#71717B]"> &middot; {packageTier}</span>}
              </p>

              {vendorName && (
                <span className="flex items-center gap-1.5 font-figtree text-[14px] leading-5 text-[#3F3F47]">
                  By {vendorName}
                  <Icon name="verified" />
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-2 px-3 pt-1 pb-3 sm:gap-2 sm:p-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-2 sm:gap-x-6">
              <MetaItem icon="calendar" text={date} />
              <MetaDivider />
              <MetaItem icon="sun" text={time} />
              <span aria-hidden="true" className="basis-full sm:hidden" />
              <MetaItem icon="map" text={location} />
              {eventType && (
                <>
                  <MetaDivider />
                  <span aria-hidden="true" className="hidden basis-full sm:block" />
                  <MetaItem icon="event" text={eventType} />
                </>
              )}
            </div>

            <p
              className={`font-figtree text-[14px] font-medium leading-[22px] ${
                !isBookable
                  ? "text-[#B91C1C]"
                  : cancellationTierStatus === "half"
                    ? "text-amber-600"
                    : cancellationTierStatus === "none"
                      ? "text-red-600"
                      : "text-[#008236]"
              }`}
            >
              {cancellationNote}
            </p>
          </div>

          <div className="flex flex-col gap-3 pb-2 sm:gap-2 sm:p-0">
            <p className="px-3 font-figtree text-[20px] leading-7 font-bold text-[#030303] sm:px-0 sm:leading-[32px] sm:tracking-[-0.01em]">
              {price}
            </p>

            <button
              type="button"
              onClick={() => setIsDetailsOpen(true)}
              className="mx-3 flex w-fit items-center gap-1 font-figtree text-[14px] leading-5 font-medium text-[#030303] underline sm:mx-0"
            >
              View full details
              <Icon name="arrow-right" size={14} />
            </button>
          </div>
        </div>
      </div>

      <div className="border-t border-[#E4E4E7] bg-[#FAFAFA]">
        <button
          type="button"
          onClick={() => setIsAddonsOpen((v) => !v)}
          disabled={addons.length === 0}
          aria-expanded={isAddonsOpen}
          className={`flex min-h-11 w-full items-center justify-between disabled:opacity-50 ${
            showAddons ? "px-3 pt-3 sm:px-5 sm:pt-0" : "px-5 py-3 sm:py-0"
          }`}
        >
          <span className="whitespace-pre font-figtree text-[14px] leading-5 font-semibold text-[#111827]">
            {addons.length > 0 ? `Added Add-ons  (${addons.length})` : "Add-ons"}
          </span>
          <span className={`transition-transform ${isAddonsOpen ? "rotate-180" : ""}`}>
            <Icon name="chevron-down" size={20} />
          </span>
        </button>

        {showAddons && (
          <div className="flex flex-col gap-4 p-3 sm:gap-3 sm:px-5 sm:pt-2 sm:pb-5">
            {addons.map((addon, index) => (
              <div key={addon.id} className="flex flex-col gap-4 sm:gap-3">
                {index > 0 && <hr className="border-[#F4F4F5] sm:border-[#E4E4E7]" />}
                <AddOnRow
                  image={addon.image || FALLBACK_IMAGE}
                  name={addon.name}
                  quantity={addon.quantity}
                  price={addon.price}
                  category={[addon.category, addon.subCategory].filter(Boolean).join(" · ") || undefined}
                  attributes={addon.color ? [{ label: "Color", value: addon.color }] : undefined}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      <ServiceDetailsModal
        packageId={packageId}
        sessionId={sessionId}
        lineId={lineId}
        cartItemId={cartItemId}
        vendorName={vendorName}
        serviceName={serviceName}
        packageTier={packageTier}
        date={date}
        eventDateIso={eventDateIso}
        time={time}
        location={location}
        eventType={eventType}
        price={price}
        addons={addons}
        note={note}
        noteAttachments={noteAttachments}
        customizeRequests={customizeRequests}
        onNoteSaved={onUpdated}
        isOpen={isDetailsOpen}
        onClose={() => setIsDetailsOpen(false)}
      />
    </div>
  );
}
