"use client";

import Image from "next/image";
import { ChevronRight } from "lucide-react";
import type { BookingDetailView, BookingJourneyStep, BookingJourneyVendor } from "../types";
import {
  type EDEvent,
  buildEvents,
  clock,
  eventCharges,
  dayMonth,
  duration,
  eventSpan,
  eventState,
  eventTasks,
  isEventDayPhase,
  istMidnight,
  relativeClock,
  vendorProgress,
  vendorUpdates,
  weekday,
  weekdayDayMonth,
} from "../utils/eventDay";
import { EventStateIcon, RailDone, RailNext, RailNow } from "./event-day/glyphs";
import VendorCard from "./event-day/VendorCard";
import type { ChargeActions } from "./event-day/ExtraCharges";

type RailState = "done" | "now" | "next";

/** "12:30 AM (Sun)" when the end falls on a later day than the start, else "5:30 PM". */
const endClock = (start: number, end: number) =>
  istMidnight(end) > istMidnight(start) ? `${clock(end)} (${weekday(end)})` : clock(end);

/** One entry of the timeline rail (Figma "Timeline 2" › Entry). */
function Entry({
  rail,
  last,
  title,
  date,
  children,
}: {
  rail: RailState;
  last?: boolean;
  title: React.ReactNode;
  date?: string | null;
  children?: React.ReactNode;
}) {
  return (
    <li className="flex gap-3">
      <div className="flex w-7 shrink-0 flex-col items-center gap-1 self-stretch">
        {rail === "done" ? <RailDone /> : rail === "now" ? <RailNow /> : <RailNext />}
        {!last && <span aria-hidden className={`w-0.5 flex-1 rounded-full ${rail === "done" ? "bg-[#F0596F]" : "bg-[#E4E4E7]"}`} />}
      </div>
      <div className={`flex min-w-0 flex-1 flex-col gap-2 ${last ? "" : "pb-5"}`}>
        <div className="flex min-h-6 items-center justify-between gap-3">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h3 className={`text-[16px] font-semibold leading-6 ${rail === "next" ? "text-[#71717B]" : "text-[#030303]"}`}>{title}</h3>
          </div>
          {date && <span className="shrink-0 text-[12px] leading-[18px] text-[#71717B]">{date}</span>}
        </div>
        {children}
      </div>
    </li>
  );
}

const Desc = ({ children }: { children: React.ReactNode }) => (
  <p className="text-[14px] leading-5 text-[#3F3F47]">{children}</p>
);
const Meta = ({ children }: { children: React.ReactNode }) => (
  <p className="text-[12px] leading-[18px] text-[#71717B]">{children}</p>
);

const BADGE: Record<NonNullable<BookingJourneyVendor["badge"]>["tone"], string> = {
  confirmed: "text-[#008236] bg-[#F0FDF4]",
  pending: "text-[#BB4D00] bg-[#FFFBEB]",
  declined: "text-[#C81E0D] bg-[#FEF2F2]",
};

/** The per-vendor rows under "N of M vendors confirmed" while vendors are still answering. */
function VendorRows({ vendors, onReviewProposal }: { vendors: BookingJourneyVendor[]; onReviewProposal: (ref: string) => void }) {
  return (
    <ul className="mt-1 flex flex-col overflow-hidden rounded-xl border border-[#E4E4E7]">
      {vendors.map((v, i) => (
        <li key={v.id} className={`flex items-center gap-3 px-3 py-2.5 ${i ? "border-t border-[#E4E4E7]" : ""}`}>
          <div className="relative size-10 shrink-0 overflow-hidden rounded-lg border border-[#E4E4E7] bg-[#F4F4F5]">
            {v.image && <Image src={v.image} alt="" fill sizes="40px" className="object-cover" />}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[14px] font-semibold leading-5 text-[#030303]">{v.packageName}</p>
            <p className="truncate text-[12px] leading-[18px] text-[#71717B]">{v.vendorName}</p>
          </div>
          {v.action?.proposalFor ? (
            <button
              type="button"
              onClick={() => onReviewProposal(v.action!.proposalFor!)}
              className="shrink-0 rounded-full border border-[#D92640] px-3 py-1.5 text-[12px] font-semibold text-[#D92640] hover:bg-[#FEF2F3]"
            >
              {v.action.label}
            </button>
          ) : (
            v.badge && (
              <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wide ${BADGE[v.badge.tone]}`}>{v.badge.label}</span>
            )
          )}
        </li>
      ))}
    </ul>
  );
}

/** One event's strip: state icon, name and window, and where it stands (Figma "ED / Event group"). */
function EventStrip({ event, now, multi }: { event: EDEvent; now: number; multi: boolean }) {
  const { state, progress } = eventState(event, now);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-start gap-3">
        <span className="shrink-0">
          <EventStateIcon state={state} />
        </span>
        <div className="min-w-0 flex-1">
          <h4 className="text-[14px] font-semibold leading-5 text-[#030303]">{event.name}</h4>
          <p className="text-[12px] leading-[18px] text-[#3F3F47]">
            {clock(event.start)} – {endClock(event.start, event.end)} · {duration(event.end - event.start)}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 text-[12px] leading-[18px] text-[#3F3F47]">
          {state === "upcoming" && (
            <span className="rounded-full border border-[#E4E4E7] px-3 py-1 font-semibold">Starts {clock(event.start)}</span>
          )}
          {state === "live" && (
            <>
              <span className="hidden sm:inline">Started at {clock(event.start)}</span>
              <span className="inline-flex h-[26px] items-center gap-1.5 rounded-full bg-[#FEF5F7] px-3 font-medium text-[#B91D34]">
                <i aria-hidden className="size-1.5 rounded-full bg-[#F0596F]" />
                Live
              </span>
            </>
          )}
          {state === "ended" && <span>{multi ? `${event.name} ended` : "Event ended"} at {relativeClock(event.end, now)}</span>}
        </div>
      </div>
      <div className="pl-8">
        <div
          role="progressbar"
          aria-label={`${event.name} progress`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress * 100)}
          className="h-[3px] overflow-hidden rounded-full bg-[#F4F4F5]"
        >
          <i className="block h-full rounded-full bg-[#F0596F]" style={{ width: `${(progress * 100).toFixed(1)}%` }} />
        </div>
      </div>
    </div>
  );
}

/**
 * The Timeline card (Figma "Timeline 2"): booking started → vendors
 * confirmed → getting event-ready → event day. From the event day on, the
 * last entry opens into the live view: one section per event with its
 * vendors' cards, and the "Needs you" / "Waiting on vendor" pills.
 */
export default function TimelineCard({
  view,
  now,
  onReviewProposal,
  onInvoice,
  invoiceBusy,
  onRaiseQuery,
  chargeActions,
  compact = false,
}: {
  view: BookingDetailView;
  now: number;
  onReviewProposal: (reference: string) => void;
  onInvoice: () => void;
  invoiceBusy?: boolean;
  onRaiseQuery: (reference: string) => void;
  chargeActions: ChargeActions;
  /** Phone/tablet (Figma 4409:136999): the timeline sits on the page, not in a card. */
  compact?: boolean;
}) {
  const step = (id: string) => view.journey.find((s) => s.id === id);
  const started = step("started");
  const confirmed = step("confirmed");
  const events = buildEvents(view.eventBookings);
  const span = eventSpan(events);
  const phase = isEventDayPhase(events, now);
  const confirmedDone = confirmed?.state === "done";
  const allCompleted = view.eventBookings.length > 0 && view.eventBookings.every((b) => b.status === "Completed");
  const tasks = phase ? eventTasks(view.eventBookings, now) : null;
  const byRef = new Map(view.eventBookings.map((b) => [b.bookingId, b]));
  const charges = phase ? eventCharges(view.eventBookings).all.filter((c) => c.charge.status !== "Withdrawn") : [];
  const fmtDate = (iso?: string) => (iso ? dayMonth(new Date(iso).getTime()) : null);
  const railOf = (s?: BookingJourneyStep): RailState => (s?.state === "done" ? "done" : s?.state === "current" ? "now" : "next");

  return (
    <section
      aria-labelledby="timeline-title"
      className={`flex flex-col gap-4 ${compact ? "" : "rounded-2xl border border-[#E4E4E7] bg-white px-4 py-6 sm:px-6 sm:py-7"}`}
    >
      <h2 id="timeline-title" className="text-[20px] font-semibold leading-7 text-[#030303]">
        Timeline
      </h2>

      <ol className="flex flex-col gap-1">
        <Entry rail="done" title="Booking started" date={fmtDate(started?.date)}>
          {started && <Desc>{started.description}</Desc>}
          <button
            type="button"
            onClick={onInvoice}
            disabled={invoiceBusy}
            className="flex items-center gap-1 self-start text-[14px] font-medium leading-5 text-[#D92640] hover:underline disabled:opacity-60"
          >
            {invoiceBusy ? "Preparing invoice…" : "View invoice"}
            <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </Entry>

        {confirmed && (
          <Entry rail={railOf(confirmed)} title={confirmed.title} date={fmtDate(confirmed.date)}>
            <Desc>{confirmed.description}</Desc>
            {confirmed.vendors?.length ? (
              <VendorRows vendors={confirmed.vendors} onReviewProposal={onReviewProposal} />
            ) : (
              <Meta>
                {view.packages.length} {view.packages.length === 1 ? "vendor" : "vendors"}
              </Meta>
            )}
          </Entry>
        )}

        <Entry rail={phase ? "done" : confirmedDone ? "now" : "next"} title="Getting event-ready" date={phase ? null : "Until your event day"}>
          <Desc>Tastings, trials and final coordination with each vendor.</Desc>
        </Entry>

        {phase && span ? (
          <li className="flex flex-col gap-5 px-0.5">
            <div className="flex items-center gap-3">
              <span className="shrink-0">{allCompleted ? <RailDone /> : <RailNow />}</span>
              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                <h3 className="text-[16px] font-semibold leading-6 text-[#030303]">Event day</h3>
                {tasks && tasks.needsYou > 0 && !allCompleted && (
                  <span className="rounded-full border border-[#BB4D00] bg-[#FFFBEB] px-2 py-1 text-[12px] font-semibold leading-[18px] text-[#BB4D00]">
                    Needs you · {tasks.needsYou}
                  </span>
                )}
                {tasks && tasks.waitingOnVendor > 0 && (
                  <span className="rounded-full border border-[#E4E4E7] px-2 py-1 text-[12px] font-semibold leading-[18px] text-[#3F3F47]">
                    Waiting on vendor · {tasks.waitingOnVendor}
                  </span>
                )}
              </div>
              <span className="shrink-0 text-[12px] leading-[18px] text-[#3F3F47]">{weekdayDayMonth(span.start)}</span>
            </div>

            <div id="event-day" className="flex scroll-mt-24 flex-col gap-8 lg:pl-8">
              {events.map((event) => (
                <section key={event.id} aria-label={event.name} className="flex flex-col gap-4">
                  <EventStrip event={event} now={now} multi={events.length > 1} />
                  <div className="flex flex-col gap-4 pt-2 lg:pl-8">
                    {event.vendors.map((ref) => {
                      const booking = byRef.get(ref);
                      if (!booking) return null;
                      const progress = vendorProgress(booking, now);
                      return (
                        <VendorCard
                          key={ref}
                          booking={booking}
                          progress={progress}
                          updates={vendorUpdates(booking)}
                          now={now}
                          canRaiseQuery={booking.status === "Confirmed" && progress.state !== "upcoming"}
                          onRaiseQuery={onRaiseQuery}
                          charges={charges.filter((c) => c.ref === ref)}
                          chargeActions={chargeActions}
                        />
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          </li>
        ) : (
          <Entry rail="next" last title="Event day" date={span ? weekdayDayMonth(span.start) : fmtDate(view.eventDate)}>
            <Desc>Your celebration.</Desc>
            {span && (
              <Meta>
                {clock(span.start)} → {endClock(span.start, span.end)}
                {view.location ? ` · ${view.location}` : ""}
              </Meta>
            )}
          </Entry>
        )}
      </ol>
    </section>
  );
}
