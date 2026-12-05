import UpcomingEventListItem, {
  type UpcomingEventListItemProps,
} from "./UpcomingEventListItem";
import {
  getEventImage,
  getFixedEventsOnDate,
  getSeasonalEventsInMonth,
} from "@/lib/eventCalendarData";

const MOBILE_WEEKDAY = new Intl.DateTimeFormat("en-GB", { weekday: "short" });
const MOBILE_DAY_MONTH = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long" });
const DATE_FORMAT = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long" });

function vendorServicesDescription(name: string, vendorServices: string[]): string {
  if (vendorServices.length === 0) {
    return `Discover top-rated vendors for ${name} celebrations near you.`;
  }
  return `Top services booked for ${name}: ${vendorServices.join(", ")}.`;
}

export type UpcomingEventListProps = {
  /** The calendar day currently selected — the list shows events relevant to it. */
  date: Date;
};

export default function UpcomingEventList({ date }: UpcomingEventListProps) {
  const fixedEvents = getFixedEventsOnDate(date);
  const seasonalEvents = fixedEvents.length === 0 ? getSeasonalEventsInMonth(date.getMonth() + 1) : [];

  const events: UpcomingEventListItemProps[] = [
    ...fixedEvents.map((e) => ({
      image: getEventImage(e.name),
      title: e.name,
      description: vendorServicesDescription(e.name, e.vendorServices),
      href: `/packages/browse?q=${encodeURIComponent(e.name)}`,
    })),
    ...seasonalEvents.map((e) => ({
      image: getEventImage(e.name),
      title: e.name,
      description: `Typically happens ${e.rangeLabel} — explore vendors who specialize in ${e.name.toLowerCase()} planning.`,
      href: `/packages/browse?q=${encodeURIComponent(e.name)}`,
    })),
  ];

  return (
    <div className="flex w-full max-w-[646px] flex-col gap-3 md:gap-4">
      <div className="flex items-center justify-between px-1 md:hidden">
        <p className="font-figtree text-[16px] leading-6 font-semibold text-[#030303]">{MOBILE_WEEKDAY.format(date)}, {MOBILE_DAY_MONTH.format(date)}</p>
        <p className="font-figtree text-[14px] leading-5 text-[#71717B]">
          {events.length} {events.length === 1 ? "event" : "events"}
        </p>
      </div>
      <h3 className="hidden font-figtree text-[16px] font-semibold text-body-secondary md:block">
        {fixedEvents.length > 0
          ? `Events on ${DATE_FORMAT.format(date)}`
          : seasonalEvents.length > 0
            ? `Nothing on ${DATE_FORMAT.format(date)} — but this season is popular for`
            : `No major events on ${DATE_FORMAT.format(date)}`}
      </h3>

      {events.length > 0 ? (
        events.map((event, i) => <UpcomingEventListItem key={i} {...event} />)
      ) : (
        <UpcomingEventListItem
          image="/images/customer/events/upcoming.jpg"
          title="Plan something anyway"
          description="Browse packages from verified vendors near you for this date."
          href="/packages/browse"
        />
      )}
    </div>
  );
}
