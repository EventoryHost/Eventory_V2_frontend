"use client";

import { useState } from "react";
import EventCalendar from "./EventCalendar";
import MobileEventCalendar from "./MobileEventCalendar";
import UpcomingEventList from "./UpcomingEventList";

function tomorrow(): Date {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(0, 0, 0, 0);
  return d;
}

/** Owns the selected-day state shared between the calendar and the event list beside it, so clicking a day updates which events the list shows. */
export default function EventCalendarSection() {
  const [selectedDate, setSelectedDate] = useState<Date>(tomorrow);

  return (
    <>
      {/* Phone: collapsible week strip (Figma 3641:63160/63165). md+: the full month grid. */}
      <div className="-mx-4 md:hidden">
        <MobileEventCalendar selectedDate={selectedDate} onSelectDate={setSelectedDate} />
      </div>
      <div className="hidden md:contents">
        <EventCalendar selectedDate={selectedDate} onSelectDate={setSelectedDate} />
      </div>
      <UpcomingEventList date={selectedDate} />
    </>
  );
}
