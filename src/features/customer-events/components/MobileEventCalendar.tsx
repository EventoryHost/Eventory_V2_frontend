"use client";

import { useState } from "react";
import EventCalendar from "./EventCalendar";

const WEEKDAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

function isSameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

const DAY_MONTH = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long" });
const WEEKDAY_SHORT = new Intl.DateTimeFormat("en-GB", { weekday: "short" });

export type MobileEventCalendarProps = {
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
};

/**
 * Phone calendar — Figma 3641:63160 (top bar, "closed" state) + 3641:63165
 * (shrunk calendar: the selected day's week as a single row). Tapping the bar
 * opens the full month grid; picking a day closes it again.
 */
export default function MobileEventCalendar({ selectedDate, onSelectDate }: MobileEventCalendarProps) {
  const [expanded, setExpanded] = useState(false);

  const today = new Date();
  const label = `${isSameDay(selectedDate, today) ? "Today" : WEEKDAY_SHORT.format(selectedDate)}, ${DAY_MONTH.format(selectedDate)}`;

  const weekStart = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate() - selectedDate.getDay());
  const week = Array.from({ length: 7 }, (_, i) => new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + i));

  return (
    <div className="flex flex-col">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className="flex w-full items-center justify-between px-4 py-1"
      >
        <span className="flex items-center gap-2">
          <span className="font-figtree text-[20px] leading-7 font-semibold text-[#030303]">{label}</span>
          {/* Plain <img>: local SVGs are blocked by next/image (same as the navbar logo). */}
          <img
            src="/images/customer/events/calendar-arrow-down.svg"
            alt=""
            width={18}
            height={18}
            className={expanded ? "rotate-180" : undefined}
          />
        </span>
        <img src="/images/customer/events/calendar-open.svg" alt="" width={24} height={24} />
      </button>

      {expanded ? (
        <div className="px-4 pt-3">
          <EventCalendar
            selectedDate={selectedDate}
            onSelectDate={(d) => {
              onSelectDate(d);
              setExpanded(false);
            }}
          />
        </div>
      ) : (
        <div className="flex flex-col gap-3 border-b border-[#E4E4E7] bg-white px-4 pt-2 pb-3">
          <div className="grid grid-cols-7 gap-2">
            {WEEKDAYS.map((d) => (
              <span key={d} className="text-center font-figtree text-[12px] leading-5 font-semibold text-[#9F9FA9]">
                {d}
              </span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-2">
            {week.map((d) => {
              const selected = isSameDay(d, selectedDate);
              return (
                <button
                  key={d.toISOString()}
                  type="button"
                  onClick={() => onSelectDate(d)}
                  aria-pressed={selected}
                  className={`h-[72px] rounded-xl border pt-3 text-center font-figtree text-[16px] leading-6 font-medium ${
                    selected
                      ? "border-brand-primary bg-brand-primary text-white"
                      : "border-[#E4E4E7] bg-white text-[#3F3F47]"
                  }`}
                >
                  {d.getDate()}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
