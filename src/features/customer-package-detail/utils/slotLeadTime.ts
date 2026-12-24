import type { RawPackageSlotsResponse } from "@/lib/customerPackageDetailApi";

/** A slot can only be booked if it starts at least this many hours from now. */
export const MIN_SLOT_LEAD_HOURS = 7;

/** Local start of a slot ("HH:MM - HH:MM", 24h) on a "YYYY-MM-DD" date, or null if unparseable. */
function slotStart(dateIso: string, value: string): Date | null {
  const day = dateIso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  const time = value.match(/^(\d{1,2}):(\d{2})/);
  if (!day || !time) return null;
  return new Date(Number(day[1]), Number(day[2]) - 1, Number(day[3]), Number(time[1]), Number(time[2]));
}

/**
 * Applies the minimum lead time to the slots the backend returned: slots
 * starting sooner than MIN_SLOT_LEAD_HOURS become unavailable (the picker
 * dims them). When that leaves the day with nothing bookable, the whole day
 * is reported unavailable so the picker hides its chips and asks for
 * another date.
 */
export function applySlotLeadTime(
  data: RawPackageSlotsResponse,
  dateIso: string,
  now: Date = new Date()
): RawPackageSlotsResponse {
  if (!data.dayAvailable || data.slots.length === 0) return data;
  const cutoff = now.getTime() + MIN_SLOT_LEAD_HOURS * 60 * 60 * 1000;
  const slots = data.slots.map((slot) => {
    const start = slotStart(dateIso, slot.value);
    return start && start.getTime() < cutoff ? { ...slot, available: false } : slot;
  });
  const hadOpenSlot = data.slots.some((slot) => slot.available);
  const hasOpenSlot = slots.some((slot) => slot.available);
  // Only blame the lead time when it is what closed the day; a day that was
  // already fully booked keeps the backend's own reason.
  if (hadOpenSlot && !hasOpenSlot) return { ...data, slots, dayAvailable: false, reason: "TOO_SOON" };
  return { ...data, slots };
}
