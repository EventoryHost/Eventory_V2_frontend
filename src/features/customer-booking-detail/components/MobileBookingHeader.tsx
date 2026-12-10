"use client";

import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { OPEN_HELP_EVENT } from "@/features/customer-help/helpContext";
import type { BookingDetailView } from "../types";
import { buildEvents, dayMonth, eventSpan, istMidnight, weekday } from "../utils/eventDay";
import { formatBookedOn } from "../utils/eventTiming";

const IST = "Asia/Kolkata";
const part = (ms: number, options: Intl.DateTimeFormatOptions) =>
  new Date(ms).toLocaleString("en-IN", { timeZone: IST, ...options });

/** "01:30 PM", as the design sets it. */
const paddedClock = (ms: number) => part(ms, { hour: "2-digit", minute: "2-digit", hour12: true }).toUpperCase();

/** "6 hrs" / "1 hr" / "6h 30m" */
function hoursLabel(ms: number) {
  const minutes = Math.round(ms / 60000);
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (m) return h ? `${h}h ${m}m` : `${m}m`;
  return `${h} ${h === 1 ? "hr" : "hrs"}`;
}

/** The event's name (every part of it, "Birthday & Mehndi") and its span, as the desktop header reads them. */
function eventFacts(view: BookingDetailView) {
  const events = buildEvents(view.eventBookings);
  const span = eventSpan(events);
  const title = events.length > 1 ? events.map((e) => e.name).join(" & ") : (events[0]?.name ?? view.eventTitle);
  const start = span?.start ?? new Date(view.eventDate).getTime();
  const end = span?.end ?? start;
  const hasTimes = Boolean(span) && view.eventBookings.some((b) => b.startTime);
  return { title, start, end, hasTimes };
}

/**
 * The phone/tablet top bar (Figma 4409:136851): back to Your bookings, the
 * event and its booking reference, and "?" for Help. It stands in for the
 * site header below 1024px (the layout hides that on this page).
 */
export function MobileTopBar({ view }: { view: BookingDetailView | null }) {
  const facts = view ? eventFacts(view) : null;
  const when = facts && Number.isFinite(facts.start) ? `${dayMonth(facts.start)}, ${weekday(facts.start)}` : null;

  return (
    <header className="sticky top-0 z-30 border-b border-[#E4E4E7] bg-white lg:hidden">
      <div className="mx-auto flex min-h-[71px] w-full items-center gap-3 px-4 py-3 sm:px-6">
        <Link
          href="/account/bookings"
          aria-label="Back to your bookings"
          className="-ml-2 grid size-8 shrink-0 place-items-center rounded-full text-[#030303] transition-colors hover:bg-[#F4F4F5]"
        >
          <ChevronLeft className="h-4 w-4" strokeWidth={2} />
        </Link>
        <div className="flex min-w-0 flex-1 flex-col">
          <h1 className="truncate text-[20px] font-semibold leading-7 text-[#030303]">{facts?.title ?? "Booking Details"}</h1>
          {view && (
            <p className="truncate text-[12px] leading-[18px] text-[#71717B]">
              Booking {view.reference}
              {when ? ` · ${when}` : ""}
            </p>
          )}
        </div>
        <button
          type="button"
          aria-label="Help"
          onClick={() => window.dispatchEvent(new CustomEvent(OPEN_HELP_EVENT))}
          className="grid size-8 shrink-0 place-items-center rounded-full border border-[#E4E4E7] text-[14px] font-medium leading-5 text-[#71717B] transition-colors hover:bg-[#F4F4F5]"
        >
          ?
        </button>
      </div>
    </header>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 text-[14px] leading-5">
      <dt className="w-[84px] shrink-0 text-[#71717B]">{label}</dt>
      <dd className="min-w-0 flex-1 break-words text-[#030303]">{children}</dd>
    </div>
  );
}

/**
 * "Event details" (Figma 4409:136888): the phone/tablet form of the desktop
 * event header — date, time, guests, venue, booking ID and booked-on as rows.
 */
export function EventDetailsCard({ view }: { view: BookingDetailView }) {
  const { start, end, hasTimes } = eventFacts(view);
  const valid = Number.isFinite(start);
  const multiDay = valid && istMidnight(end - 1) > istMidnight(start);
  // dayMonth, not ICU's month: en-IN writes "Sept".
  const longDate = (ms: number) => `${part(ms, { weekday: "long" })}, ${dayMonth(ms)}`;
  const date = !valid ? null : multiDay ? `${weekday(start)}, ${dayMonth(start)} – ${weekday(end - 1)}, ${dayMonth(end - 1)}` : longDate(start);
  const endsNextDay = hasTimes && istMidnight(end) > istMidnight(start);
  const bookedOn = formatBookedOn(view.bookedOn);

  return (
    <section aria-labelledby="event-details-title" className="flex flex-col gap-3.5 rounded-2xl border border-[#E4E4E7] bg-white p-4">
      <h2 id="event-details-title" className="text-[16px] font-semibold leading-6 text-[#030303]">
        Event details
      </h2>
      <dl className="flex flex-col gap-3.5">
        {date && <Row label="Date">{date}</Row>}
        {hasTimes && (
          <Row label="Time">
            {paddedClock(start)} – {paddedClock(end)}
            {endsNextDay && !multiDay ? ` (${weekday(end)})` : ""} · {hoursLabel(end - start)}
          </Row>
        )}
        {view.guestsLabel && <Row label="Guests">{view.guestsLabel}</Row>}
        {view.location && <Row label="Venue">{view.location}</Row>}
        <Row label="Booking ID">{view.reference}</Row>
        {bookedOn && <Row label="Booked on">{bookedOn}</Row>}
      </dl>
    </section>
  );
}
