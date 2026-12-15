"use client";

import { CalendarDays, FileText, MapPin, MoveRight, Users } from "lucide-react";
import type { BookingDetailView } from "../types";
import { buildEvents, eventSpan, istMidnight } from "../utils/eventDay";
import { formatBookedOn } from "../utils/eventTiming";

const IST = "Asia/Kolkata";
const part = (ms: number, options: Intl.DateTimeFormatOptions) =>
  new Date(ms).toLocaleString("en-IN", { timeZone: IST, ...options });

/** "01 : 30 PM", as the design sets it. */
function spacedClock(ms: number) {
  const [hm, meridiem] = part(ms, { hour: "2-digit", minute: "2-digit", hour12: true }).split(" ");
  const [h, m] = hm.split(":");
  return `${h} : ${m} ${meridiem.toUpperCase()}`;
}

/** "6hrs" / "6h 30m" */
function spanLabel(ms: number) {
  const minutes = Math.round(ms / 60000);
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h}h ${m}m` : `${h}hrs`;
}

/**
 * The calendar-leaf date badge (Figma "Date badge"): month band, day — or a
 * day range when the event runs over two dates — and weekday(s).
 */
function DateBadge({ start, end }: { start: number; end: number }) {
  const multiDay = istMidnight(end - 1) > istMidnight(start);
  const day = (ms: number) => part(ms, { day: "numeric" });
  const wk = (ms: number) => part(ms, { weekday: "short" });
  const lastDay = end - 1;
  return (
    <div aria-hidden className="relative h-[110px] w-[88px] shrink-0">
      <div className="absolute left-0 top-[6px] h-[104px] w-[88px] overflow-hidden rounded-[14px] border border-[#D9D9D9] bg-white">
        <div className="flex h-7 items-center justify-center bg-[#931023]">
          <span className="text-[12px] font-bold text-[#FAFAFA]">{part(start, { month: "short" }).toUpperCase()}</span>
        </div>
        <p className="mt-[8px] text-center text-[28px] font-bold leading-none text-[#1A1A1A]">
          {multiDay ? `${day(start)}-${day(lastDay)}` : day(start)}
        </p>
        <p className="mt-[9px] text-center text-[12px] text-[#70707A]">
          {multiDay ? `${wk(start)}-${wk(lastDay)}` : wk(start)}
        </p>
      </div>
      <span className="absolute left-[22px] top-0 h-4 w-2 rounded-[4px] border-[1.5px] border-white bg-[#333]" />
      <span className="absolute left-[58px] top-0 h-4 w-2 rounded-[4px] border-[1.5px] border-white bg-[#333]" />
    </div>
  );
}

function MetaItem({ icon: Icon, children }: { icon: typeof Users; children: React.ReactNode }) {
  return (
    <span className="flex min-w-0 items-center gap-1.5 text-[14px] font-medium leading-5 text-[#71717B]">
      <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.5} />
      <span className="truncate">{children}</span>
    </span>
  );
}

/**
 * The event summary under the page title (Figma 3990:21399): date badge,
 * the event's name and time span, and its meta. For an event of several
 * parts (Birthday & Mehndi) it covers the whole span — first start to last
 * end — and names every part.
 */
export default function EventSummaryHeader({ view }: { view: BookingDetailView }) {
  const events = buildEvents(view.eventBookings);
  const span = eventSpan(events);
  const title = events.length > 1 ? events.map((e) => e.name).join(" & ") : events[0]?.name ?? view.eventTitle;
  const start = span?.start ?? new Date(view.eventDate).getTime();
  const end = span?.end ?? start;
  const hasTimes = Boolean(span) && view.eventBookings.some((b) => b.startTime);
  const bookedOn = formatBookedOn(view.bookedOn);

  return (
    <div className="flex items-start gap-3 sm:items-center">
      <DateBadge start={start} end={end} />

      <div className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-col gap-2">
          <h2 className="text-[20px] font-semibold leading-7 text-[#030303]">{title}</h2>
          {hasTimes && (
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-3 text-[16px] font-semibold leading-6 text-[#3F3F47]">
                <span>{spacedClock(start)}</span>
                <MoveRight aria-label="to" className="h-4 w-[22px] text-[#3F3F47]" strokeWidth={1.25} />
                <span>{spacedClock(end)}</span>
              </div>
              <span className="rounded-[58px] bg-[#F4F4F5] px-2.5 py-[3px] text-[12px] font-medium leading-[18px] tracking-[0.24px] text-[#3F3F47]">
                {spanLabel(end - start)}
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-[18px] gap-y-2">
          {view.guestsLabel && <MetaItem icon={Users}>{view.guestsLabel}</MetaItem>}
          {bookedOn && <MetaItem icon={CalendarDays}>Booked on {bookedOn}</MetaItem>}
          {view.location && <MetaItem icon={MapPin}>{view.location}</MetaItem>}
          <MetaItem icon={FileText}>{view.reference}</MetaItem>
        </div>
      </div>
    </div>
  );
}
