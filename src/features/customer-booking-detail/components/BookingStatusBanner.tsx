"use client";

import Image from "next/image";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { BookingBanner } from "../utils/bookingBanner";
import type { EDBannerArt } from "../utils/eventDay";

/** Banner illustrations: the pre-event set (node 1644:10229) and the event-day set. */
export const BANNER_ART: Record<BookingBanner["variant"] | EDBannerArt, string> = {
  confirming: "/images/customer/booking-confirming.png",
  "advance-due": "/images/customer/booking-advance-due.png",
  proposal: "/images/customer/booking-proposal.png",
  "requests-open": "/images/customer/booking-requests-open.png",
  complete: "/images/customer/booking-complete.png",
  "setup-in-progress": "/images/customer/booking-ed-setup-in-progress.png",
  "event-started": "/images/customer/booking-ed-event-started.png",
  "event-ended": "/images/customer/booking-ed-event-ended.png",
  "cant-do-event": "/images/customer/booking-ed-cant-do-event.png",
  "final-payment": "/images/customer/booking-ed-final-payment.png",
  "all-set": "/images/customer/booking-ed-all-set.png",
  "event-complete": "/images/customer/booking-ed-event-complete.png",
};

export interface StatusBannerAction {
  label: string;
  /** "link" = the design's red "View ›"; "primary"/"secondary" = pill buttons. */
  style: "link" | "primary" | "secondary";
  href?: string;
  onClick?: () => void;
  /** Rendered inert with this as its tooltip — a CTA with nothing behind it yet. */
  disabledReason?: string;
}

/**
 * The status banner under the event header (Figma "Component 42"): one
 * illustration, one line of state, one line of what's next, and at most one
 * action. Which banner shows is decided elsewhere (bookingBanner.ts before
 * the event day, eventDay.ts on it); this only renders it.
 */
export default function BookingStatusBanner({
  art,
  title,
  description,
  action,
  isBusy,
  error,
  compact = false,
}: {
  art: keyof typeof BANNER_ART;
  title: string;
  description: string;
  action?: StatusBannerAction | null;
  isBusy?: boolean;
  error?: string | null;
  /** Phone/tablet (Figma 4409:136878): the action sits under the text, not beside it. */
  compact?: boolean;
}) {
  if (compact) {
    return (
      <div className="flex flex-col gap-2">
        <section aria-label="Booking status" aria-live="polite" className="flex items-center gap-3 rounded-2xl border border-[#E4E4E7] bg-white p-3">
          <Image src={BANNER_ART[art]} alt="" width={68} height={57} className="h-[57px] w-[68px] shrink-0 object-contain" />
          <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
            <div className="flex flex-col">
              <p className="text-[20px] leading-7 text-[#030303]">{title}</p>
              <p className="text-[14px] font-medium leading-[21px] text-[#71717B]">{description}</p>
            </div>
            {action && <BannerAction action={action} isBusy={isBusy} compact />}
          </div>
        </section>
        {error && (
          <p role="alert" className="text-[12px] leading-4 text-[#C81E0D]">
            {error}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <section
        aria-label="Booking status"
        aria-live="polite"
        className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E4E4E7] bg-white px-3 py-4 sm:min-h-[98px]"
      >
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <Image src={BANNER_ART[art]} alt="" width={68} height={57} className="h-[57px] w-[68px] shrink-0 object-contain" />
          <div className="flex min-w-0 flex-col gap-1.5">
            <p className="text-[18px] font-semibold leading-[1.35] tracking-[-0.2px] text-[#030303] sm:text-[20px]">{title}</p>
            <p className="text-[14px] font-medium leading-[21px] text-[#71717B]">{description}</p>
          </div>
        </div>

        {action && <BannerAction action={action} isBusy={isBusy} />}
      </section>

      {error && (
        <p role="alert" className="text-[12px] leading-4 text-[#C81E0D]">
          {error}
        </p>
      )}
    </div>
  );
}

function BannerAction({ action, isBusy, compact }: { action: StatusBannerAction; isBusy?: boolean; compact?: boolean }) {
  const label = isBusy ? "Opening…" : action.label;
  const content =
    action.style === "link" ? (
      <>
        {label}
        <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
      </>
    ) : (
      label
    );
  const className =
    compact && action.style === "link"
      ? "flex items-center gap-1 text-[14px] leading-5 text-[#F0596F] hover:underline"
      : action.style === "link"
      ? "flex shrink-0 items-center gap-1 rounded-full px-3 text-[14px] font-medium leading-5 text-[#D92640] hover:underline"
      : action.style === "primary"
        ? "shrink-0 rounded-full bg-brand-primary px-5 py-2 text-[14px] font-semibold leading-5 text-white transition-colors hover:bg-[#E14E64] disabled:opacity-60"
        : "shrink-0 rounded-full border border-[#D92640] px-5 py-2 text-[14px] font-medium leading-5 text-[#D92640] transition-colors hover:bg-[#FEF2F3] disabled:opacity-60";

  if (action.disabledReason) {
    return (
      <span title={action.disabledReason} aria-disabled className={`${className} cursor-default opacity-60`}>
        {content}
      </span>
    );
  }
  if (action.href) {
    return (
      <Link href={action.href} className={className}>
        {content}
      </Link>
    );
  }
  return (
    <button type="button" onClick={action.onClick} disabled={isBusy} className={className}>
      {content}
    </button>
  );
}
