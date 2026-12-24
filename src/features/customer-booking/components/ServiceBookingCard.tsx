"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Calendar,
  Clock,
  MapPin,
  Tag,
  Pencil,
  ChevronRight,
  ChevronDown,
  BadgeCheck,
} from "lucide-react";
import ServiceDetailsModal from "./ServiceDetailsModal";
import AddOnRow from "./AddOnRow";
import type { BookingAddon } from "../types";
import type { RawCustomizeRequest } from "@/lib/customerCheckoutApi";

const FALLBACK_IMAGE = "/images/customer/packages-pics.png";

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

  return (
    <div className="flex w-full max-w-[799px] flex-col overflow-hidden rounded-[24px] border border-[#E4E4E7] bg-white">
      <div className="flex flex-col gap-4 sm:h-[246px] sm:flex-row">
        <div className="relative h-[220px] w-full shrink-0 sm:h-full sm:w-[226px]">
          <Image src={image} alt={serviceName} fill className="object-cover" />
        </div>

        <div className="flex flex-1 flex-col justify-center gap-2 p-6 sm:overflow-hidden sm:py-4 sm:pr-6 sm:pl-0">
          <div className="flex items-start justify-between gap-4">
            <div
              className="flex w-fit shrink-0 items-center gap-2 rounded-[52px] pt-1 pr-3 pb-1 pl-1"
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
              <span className="font-figtree text-[12px] font-semibold text-brand-950 uppercase whitespace-nowrap">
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
              className="flex shrink-0 items-center gap-1.5 font-figtree text-[14px] font-semibold leading-[22px] text-[#3F3F47]"
            >
              <Pencil size={14} />
              Edit Package
            </Link>
          </div>

          <div className="flex flex-wrap items-baseline gap-1">
            <span className="font-figtree text-[16px] font-medium leading-none text-[#030303]">
              {serviceName}
            </span>
            <span className="font-figtree text-[16px] font-medium leading-none text-[#71717B]">
              &middot; {packageTier}
            </span>
          </div>

          {vendorName && (
            <span className="flex items-center gap-1.5 font-figtree text-[14px] leading-5 text-[#3F3F47]">
              By {vendorName}
              <BadgeCheck size={18} className="fill-[#155DFC] text-white" aria-label="Verified vendor" />
            </span>
          )}

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <span className="flex items-center gap-2 font-figtree text-[14px] font-normal leading-[22px] text-[#3F3F47]">
              <Calendar size={16} className="text-[#9F9FA9]" />
              {date}
            </span>
            <span className="flex items-center gap-2 font-figtree text-[14px] font-normal leading-[22px] text-[#3F3F47]">
              <Clock size={16} className="text-[#9F9FA9]" />
              {time}
            </span>
            <span className="flex items-center gap-2 font-figtree text-[14px] font-normal leading-[22px] text-[#3F3F47]">
              <MapPin size={16} className="text-[#9F9FA9]" />
              {location}
            </span>
          </div>

          {eventType && (
            <span className="flex items-center gap-2 font-figtree text-[14px] font-normal leading-[22px] text-[#3F3F47]">
              <Tag size={16} className="text-[#9F9FA9]" />
              {eventType}
            </span>
          )}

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

          <p className="font-figtree text-[20px] font-bold leading-[32px] tracking-[-0.01em] text-[#030303]">
            {price}
          </p>

          <button
            type="button"
            onClick={() => setIsDetailsOpen(true)}
            className="flex w-fit items-center gap-1 font-figtree text-[14px] font-medium text-[#030303] underline"
          >
            View full details
            <ChevronRight size={14} />
          </button>
        </div>
      </div>

      <div className="border-t border-[#E4E4E7] bg-[#FAFAFA]">
        <button
          type="button"
          onClick={() => setIsAddonsOpen((v) => !v)}
          disabled={addons.length === 0}
          aria-expanded={isAddonsOpen}
          className="flex min-h-[44px] w-full items-center justify-between px-5 disabled:opacity-50"
        >
          <span className="whitespace-pre font-figtree text-[14px] leading-5 font-semibold text-[#111827]">
            {addons.length > 0 ? `Added Add-ons  (${addons.length})` : "Add-ons"}
          </span>
          <ChevronDown
            size={18}
            className={`text-[#3F3F47] transition-transform ${isAddonsOpen ? "rotate-180" : ""}`}
          />
        </button>

        {isAddonsOpen && addons.length > 0 && (
          <div className="flex flex-col gap-3 px-5 pb-5 pt-2">
            {addons.map((addon, index) => (
              <div key={addon.id} className="flex flex-col gap-3">
                {index > 0 && <hr className="border-[#E4E4E7]" />}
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
