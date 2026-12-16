// Booking details the customer has already given, remembered in this browser so
// every package page opens with them filled in:
//  - the event date (from the landing search, or the last date picked on a
//    package page - whichever was set most recently),
//  - event type, guest count and location from the last package page.
// The time slot is remembered too, but a package only uses it if it offers that exact slot.

const STORAGE_KEY = "eventory_booking_prefs";

export interface BookingPrefs {
  date?: string; // YYYY-MM-DD
  eventType?: string;
  guestCount?: string;
  /** Only a location the customer typed or picked - never the auto-detected one. */
  location?: string;
  startTime?: string;
  endTime?: string;
}

function todayIso() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

export function getBookingPrefs(): BookingPrefs {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}") as BookingPrefs;
    const prefs: BookingPrefs = {};
    // A saved date that has already passed is no use as a default.
    if (typeof parsed.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(parsed.date) && parsed.date >= todayIso()) {
      prefs.date = parsed.date;
    }
    if (typeof parsed.eventType === "string" && parsed.eventType) prefs.eventType = parsed.eventType;
    if (typeof parsed.guestCount === "string" && parsed.guestCount) prefs.guestCount = parsed.guestCount;
    if (typeof parsed.location === "string" && parsed.location) prefs.location = parsed.location;
    if (typeof parsed.startTime === "string" && typeof parsed.endTime === "string" && parsed.startTime && parsed.endTime) {
      prefs.startTime = parsed.startTime;
      prefs.endTime = parsed.endTime;
    }
    return prefs;
  } catch {
    return {};
  }
}

/** Merges the given fields into the saved ones. Empty values are ignored, so clearing a field never wipes what was saved. */
export function saveBookingPrefs(update: BookingPrefs) {
  try {
    const next: BookingPrefs = { ...getBookingPrefs() };
    for (const key of Object.keys(update) as (keyof BookingPrefs)[]) {
      const value = update[key];
      if (value) next[key] = value;
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // localStorage unavailable - nothing to remember.
  }
}

/** Removes one saved field (used when the customer clears it on purpose). */
export function clearBookingPref(key: keyof BookingPrefs) {
  try {
    const next: BookingPrefs = { ...getBookingPrefs() };
    delete next[key];
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // localStorage unavailable - nothing to clear.
  }
}

// The landing page's three search fields, remembered so they are still filled
// in on the next visit. The date lives in the shared booking prefs above, so a
// date picked on a package page shows up here too.
const LANDING_KEY = "eventory_landing_search";

export interface LandingSearch {
  eventType?: string;
  eventTypeLabel?: string;
  vendorService?: string;
}

export function getLandingSearch(): LandingSearch {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(LANDING_KEY) ?? "{}") as LandingSearch;
    const out: LandingSearch = {};
    for (const key of ["eventType", "eventTypeLabel", "vendorService"] as const) {
      if (typeof parsed[key] === "string" && parsed[key]) out[key] = parsed[key];
    }
    return out;
  } catch {
    return {};
  }
}

/** Replaces the saved landing fields (an empty field is forgotten). */
export function saveLandingSearch(value: LandingSearch) {
  try {
    window.localStorage.setItem(LANDING_KEY, JSON.stringify(value));
  } catch {
    // localStorage unavailable - nothing to remember.
  }
}
