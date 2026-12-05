/**
 * Booking Details — the event-day engine.
 *
 * Everything the page shows about the event itself (its event sections,
 * each vendor's progress and updates, the banner, the "Needs you" / "Waiting
 * on vendor" counts and the combined payment plan) is DERIVED here from the
 * event's bookings and one clock, so those parts can never contradict each
 * other. Same idea as the design prototype's engine, fed by real data only:
 *
 *   vendor progress   checkedInAt → setupCompletedAt → the booked slot → teardownCompletedAt
 *   vendor updates    setupPhotos, day-request replies, the customer's own requests/queries
 *   payments          every active booking's paymentMilestones, merged by due day
 *
 * Pure: no React, no fetch, no Date.now(). Imports nothing at runtime, so it
 * runs under `node --test` (see eventDay.test.ts). All calendar maths is in
 * IST, the timezone every slot ("HH:MM") is stored in.
 */

// ─── input ──────────────────────────────────────────────────────────────────

export interface EDMilestone {
  _id: string;
  title: string;
  amount: number;
  dueDate: string | null;
  status: "Pending" | "PaymentDue" | "Received";
  receivedDate?: string | null;
  /** Set on the milestone collecting an approved extra charge (EDExtraCharge.milestoneId). */
  extraChargeId?: string | null;
}

/**
 * An event-day extra charge the vendor raised (backend Booking.extraCharges,
 * customer view). Only an Approved one is money the customer owes — through
 * its own milestone; Pending ones wait for the customer, OnHold / Removed /
 * Withdrawn are never paid.
 */
export interface EDExtraCharge {
  _id: string;
  title: string;
  reason: string | null;
  proofPhotos: string[];
  /** Before GST. */
  amount: number;
  taxRatePct: number;
  taxIncluded: boolean;
  tax: number;
  /** What the customer approves and pays. */
  total: number;
  status: "Pending" | "Approved" | "OnHold" | "Removed" | "Withdrawn";
  raisedBy: "Vendor" | "Admin";
  raisedAt: string;
  decidedBy: "Customer" | "Admin" | "Vendor" | null;
  decidedAt: string | null;
  heldAt: string | null;
  holdTicket: string | null;
  milestoneId: string | null;
  paid: boolean;
}

export interface EDDayRequest {
  _id: string;
  text: string;
  addedAt: string;
  status: "Pending" | "Updated";
  update: { message: string | null; photos: string[]; sentAt: string } | null;
}

export interface EDIssue {
  _id: string;
  description: string;
  raisedBy: "Vendor" | "Customer";
  status: "Open" | "Resolved";
  raisedAt: string;
}

/** One vendor booking of the event, as the page knows it. */
export interface EDBooking {
  /** Public reference ("EVT…"). */
  bookingId: string;
  vendorName: string;
  /** Backend vendorType ("Decorator", "Photographer", …). */
  vendorType?: string;
  packageName: string;
  image?: string;
  eventType: string | null;
  eventDate: string;
  /** "HH:MM" (checkout) or free text like "01 : 30 PM" (older/vendor bookings). */
  startTime: string | null;
  endTime: string | null;
  status: "NewBooking" | "Viewed" | "InDiscussion" | "Confirmed" | "Declined" | "Cancelled" | "Completed";
  /** The vendor's package total, GST included (Booking.totalAmount). */
  totalAmount: number;
  /** Every rupee received on this booking, including a checkout token no milestone records. */
  totalReceived: number;
  /** Eventory's "Service & security fee" (GST included), frozen at checkout; null when none. */
  convenienceFee?: number | null;
  milestones: EDMilestone[];
  checkedInAt?: string | null;
  setupCompletedAt?: string | null;
  teardownCompletedAt?: string | null;
  setupPhotos?: string[];
  dayRequests?: EDDayRequest[];
  issues?: EDIssue[];
  extraCharges?: EDExtraCharge[];
}

// ─── time (IST) ─────────────────────────────────────────────────────────────

const IST_OFFSET_MS = 330 * 60 * 1000;
const MIN = 60 * 1000;
const DAY = 24 * 60 * MIN;
/** A vendor not checked in this long after their slot starts reads as late. */
export const LATE_AFTER_MIN = 15;

/** IST calendar day of an instant, as ms of that day's IST midnight. */
export function istMidnight(ms: number): number {
  return Math.floor((ms + IST_OFFSET_MS) / DAY) * DAY - IST_OFFSET_MS;
}

/** Minutes past midnight from "13:30", "1:30 PM" or "01 : 30 PM"; null if unparseable. */
export function slotMinutes(value: string | null | undefined): number | null {
  const match = /^\s*(\d{1,2})\s*:\s*(\d{2})\s*(am|pm)?\s*$/i.exec(String(value ?? ""));
  if (!match) return null;
  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const meridiem = match[3]?.toLowerCase();
  if (meridiem === "pm" && hours < 12) hours += 12;
  if (meridiem === "am" && hours === 12) hours = 0;
  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
}

/**
 * The booked slot as instants, mirroring the backend (models/Booking.js
 * eventStartOf/eventEndOf): the slot on the event's IST day, an end at or
 * before its start running past midnight, and the whole day when no slot.
 */
export function bookingWindow(b: Pick<EDBooking, "eventDate" | "startTime" | "endTime">) {
  const day = istMidnight(new Date(b.eventDate).getTime());
  const start = slotMinutes(b.startTime);
  const end = slotMinutes(b.endTime);
  const overnight = start != null && end != null && end <= start;
  return {
    day,
    start: day + (start ?? 0) * MIN,
    end: day + (overnight ? DAY : 0) + (end ?? 23 * 60 + 59) * MIN,
    hasSlot: start != null,
  };
}

const fmt = (ms: number, options: Intl.DateTimeFormatOptions) =>
  new Date(ms).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", ...options });

/** "1:30 PM" */
export const clock = (ms: number) =>
  fmt(ms, { hour: "numeric", minute: "2-digit", hour12: true }).replace(/\s?(am|pm)$/i, (m) => m.toUpperCase());
// Fixed short month names: ICU's en-IN gives "Sept", the design reads "Sep".
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const istParts = (ms: number) => {
  const d = new Date(ms + IST_OFFSET_MS);
  return { day: d.getUTCDate(), month: MONTHS[d.getUTCMonth()] };
};
/** "12 Dec" */
export const dayMonth = (ms: number) => {
  const p = istParts(ms);
  return `${p.day} ${p.month}`;
};
/** "Sat 12 Dec" */
export const weekdayDayMonth = (ms: number) => `${fmt(ms, { weekday: "short" })} ${dayMonth(ms)}`;
/** "Sat" */
export const weekday = (ms: number) => fmt(ms, { weekday: "short" });

/** A time relative to `now`'s IST day: "1:30 PM", "12:10 AM (after midnight)", "tomorrow, 10:00 AM", "Sun 13 Dec, 10:00 AM". */
export function relativeClock(ms: number, now: number): string {
  const today = istMidnight(now);
  const day = istMidnight(ms);
  if (day === today) return clock(ms);
  if (day === today + DAY) {
    return ms - day < 6 * 60 * MIN ? `${clock(ms)} (after midnight)` : `tomorrow, ${clock(ms)}`;
  }
  return `${weekdayDayMonth(ms)}, ${clock(ms)}`;
}

/** "6h 00m" / "45m" */
export function duration(ms: number): string {
  const total = Math.max(0, Math.round(ms / MIN));
  const h = Math.floor(total / 60);
  const m = total % 60;
  return h ? `${h}h ${String(m).padStart(2, "0")}m` : `${m}m`;
}

// ─── money ──────────────────────────────────────────────────────────────────
// Every amount is summed in whole paise, so ₹1,268.50 + ₹0.10 never drifts
// into ₹1,268.6000000001 and a total always equals the sum of its rows.

/** Rupees → whole paise. */
export const toPaise = (rupees: number | null | undefined) => Math.round((rupees || 0) * 100);
/** Exact rupee sum of `values`. */
export const sumRupees = (values: (number | null | undefined)[]) => values.reduce<number>((s, v) => s + toPaise(v), 0) / 100;

/**
 * "₹47,500" / "₹1,268.50" — exact to the paisa. The page shows exactly what
 * Cashfree will charge, so it never rounds away the paise of an amount.
 */
export const inr = (n: number) => {
  const paise = toPaise(n);
  const abs = Math.abs(paise);
  const fractional = abs % 100 !== 0;
  const value = (abs / 100).toLocaleString("en-IN", {
    minimumFractionDigits: fractional ? 2 : 0,
    maximumFractionDigits: 2,
  });
  return `${paise < 0 ? "-" : ""}₹${value}`;
};

const toMs = (iso: string | null | undefined) => {
  if (!iso) return null;
  const t = new Date(iso).getTime();
  return Number.isNaN(t) ? null : t;
};

// ─── bookings that still count ──────────────────────────────────────────────

const ENDED_STATUSES = ["Declined", "Cancelled"];
/** Bookings still part of the event: everything but declined/cancelled ones. */
export const activeBookings = (bookings: EDBooking[]) => bookings.filter((b) => !ENDED_STATUSES.includes(b.status));

// ─── extra charges ──────────────────────────────────────────────────────────

/** A charge and the booking (reference) it's on. */
export interface EDChargeRef {
  ref: string;
  charge: EDExtraCharge;
}

/**
 * Every extra charge on the event's active bookings, oldest first, and the
 * two lists the page acts on: Pending (the customer answers them) and
 * OnHold (Eventory is checking — never part of what they pay).
 */
export function eventCharges(bookings: EDBooking[]) {
  const all: EDChargeRef[] = activeBookings(bookings)
    .flatMap((b) => (b.extraCharges ?? []).map((charge) => ({ ref: b.bookingId, charge })))
    .sort((a, b) => (toMs(a.charge.raisedAt) ?? 0) - (toMs(b.charge.raisedAt) ?? 0));
  return {
    all,
    pending: all.filter((c) => c.charge.status === "Pending"),
    held: all.filter((c) => c.charge.status === "OnHold"),
  };
}

/** Σ approved charges' totals of one booking, in paise — the part of totalAmount that isn't the package. */
const approvedExtrasPaise = (b: Pick<EDBooking, "extraCharges">) =>
  (b.extraCharges ?? []).filter((c) => c.status === "Approved").reduce((sum, c) => sum + toPaise(c.total), 0);

/** A package milestone still owed — not one collecting an extra charge. */
const isOpenPackageMilestone = (m: EDMilestone) => m.status !== "Received" && m.amount > 0 && !m.extraChargeId;

// ─── events ─────────────────────────────────────────────────────────────────

export interface EDEvent {
  /** eventType + IST day — stable across reloads. */
  id: string;
  name: string;
  start: number;
  end: number;
  /** Booking references, in slot order. */
  vendors: string[];
}

/**
 * The event's sections: active bookings grouped by event type and IST day,
 * each spanning its vendors' slots. "Birthday" and "Mehndi" on one checkout
 * become two sections; the same event type on two days does too.
 */
export function buildEvents(bookings: EDBooking[]): EDEvent[] {
  const groups = new Map<string, { name: string; items: { ref: string; start: number; end: number }[] }>();
  for (const b of activeBookings(bookings)) {
    const w = bookingWindow(b);
    const name = b.eventType?.trim() || "Your event";
    const id = `${name.toLowerCase()}|${w.day}`;
    const group = groups.get(id) ?? { name, items: [] };
    group.items.push({ ref: b.bookingId, start: w.start, end: w.end });
    groups.set(id, group);
  }
  return [...groups.entries()]
    .map(([id, g]) => {
      const items = [...g.items].sort((x, y) => x.start - y.start);
      return {
        id,
        name: g.name,
        start: Math.min(...items.map((i) => i.start)),
        end: Math.max(...items.map((i) => i.end)),
        vendors: items.map((i) => i.ref),
      };
    })
    .sort((a, b) => a.start - b.start);
}

export interface EDEventState {
  state: "upcoming" | "live" | "ended";
  /** 0–1 through the event's window. */
  progress: number;
}

export function eventState(event: Pick<EDEvent, "start" | "end">, now: number): EDEventState {
  const state = now < event.start ? "upcoming" : now < event.end ? "live" : "ended";
  const progress = Math.max(0, Math.min(1, (now - event.start) / Math.max(1, event.end - event.start)));
  return { state, progress };
}

/** The whole booking's span: first event start → last event end. */
export function eventSpan(events: EDEvent[]) {
  if (!events.length) return null;
  return { start: Math.min(...events.map((e) => e.start)), end: Math.max(...events.map((e) => e.end)) };
}

/**
 * The page is in its event-day phase from IST midnight of the first event's
 * day — the same moment the backend opens check-in and day requests.
 */
export function isEventDayPhase(events: EDEvent[], now: number): boolean {
  const span = eventSpan(events);
  return !!span && now >= istMidnight(span.start);
}

// ─── vendor progress ────────────────────────────────────────────────────────

/** What a vendor's on-the-day service is called, by vendor type. */
const SERVICE_LABEL: Record<string, string> = {
  PAV: "Coverage", // photo & video — the backend's vendorType for photographers
  Photographer: "Coverage",
  Caterer: "Serving",
  DJArtist: "Performance",
  DJ: "Performance",
  MakeupArtist: "Session",
  Decorator: "Event",
};

export type EDStepState = "done" | "current" | "upcoming";

export interface EDStep {
  key: "arrived" | "setup" | "service" | "teardown";
  label: string;
  state: EDStepState;
  /** When it happened (done) or started (current); for an upcoming step, when it's expected, if known. */
  at: number | null;
  /** Shown under the stepper while this step is current. */
  caption: string;
}

export type EDVendorState = "upcoming" | "late" | "setting-up" | "setup-done" | "in-service" | "service-done" | "done";

export interface EDVendorProgress {
  ref: string;
  state: EDVendorState;
  /** Bold status line: "Setting up", "Running late", … */
  status: string;
  /** Muted line next to it: "Since 10:00 AM", "Expected at 1:30 PM · 20 min late", … */
  detail: string;
  /** Under the stepper: "Step 2 of 4 · Vendor is setting up" */
  caption: string;
  steps: EDStep[];
  /** Steps done, for "2 of 4 steps done". */
  doneCount: number;
  /** For the not-yet-arrived row: "Starts 1:30 PM". */
  startsLabel: string | null;
}

/**
 * A vendor's day as four steps — Arrived, Setup, the service itself
 * (Coverage/Serving/Performance/Event: their booked slot) and Teardown —
 * read from the timestamps the vendor app records. A vendor counts as late
 * once their slot has started LATE_AFTER_MIN ago without a check-in.
 */
export function vendorProgress(b: EDBooking, now: number): EDVendorProgress {
  const w = bookingWindow(b);
  const arrived = toMs(b.checkedInAt);
  const setupDone = toMs(b.setupCompletedAt);
  const teardown = toMs(b.teardownCompletedAt);
  const completed = b.status === "Completed";
  const service = SERVICE_LABEL[b.vendorType ?? ""] ?? "Event";
  const serviceStarted = w.hasSlot ? now >= w.start : arrived != null;
  const serviceEnded = now >= w.end || teardown != null || completed;

  const arrivedState: EDStepState = arrived != null || completed ? "done" : "current";
  const setupState: EDStepState = setupDone != null || teardown != null || completed ? "done" : arrived != null ? "current" : "upcoming";
  const serviceState: EDStepState = serviceEnded ? "done" : serviceStarted && arrived != null ? "current" : "upcoming";
  const teardownState: EDStepState = teardown != null || completed ? "done" : "upcoming";

  const steps: EDStep[] = [
    { key: "arrived", label: "Arrived", state: arrivedState, at: arrived ?? (w.hasSlot ? w.start : null), caption: "Vendor is on the way to the venue" },
    { key: "setup", label: "Setup", state: setupState, at: setupDone ?? arrived, caption: "Vendor has arrived and is setting up" },
    { key: "service", label: service, state: serviceState, at: w.hasSlot ? w.start : null, caption: `${service} is underway` },
    { key: "teardown", label: "Teardown", state: teardownState, at: teardown, caption: "Vendor is clearing the venue" },
  ];
  const doneCount = steps.filter((s) => s.state === "done").length;
  const startsLabel = w.hasSlot ? `Starts ${clock(w.start)}` : null;
  const stepCaption = (i: number) => `Step ${i + 1} of ${steps.length} · ${steps[i].caption}`;

  let state: EDVendorState;
  let status: string;
  let detail = "";
  let caption: string;

  if (teardownState === "done") {
    state = "done";
    status = teardown != null ? "Teardown complete" : "Done";
    detail = teardown != null ? `Done at ${relativeClock(teardown, now)}` : "";
    caption = `All ${steps.length} steps done`;
  } else if (arrived == null) {
    const lateBy = w.hasSlot ? Math.floor((now - w.start) / MIN) : -1;
    if (lateBy >= LATE_AFTER_MIN && !serviceEnded) {
      state = "late";
      status = "Running late";
      detail = `Expected at ${clock(w.start)} · ${lateBy} min late`;
    } else {
      state = "upcoming";
      status = startsLabel ?? "Not arrived yet";
    }
    caption = stepCaption(0);
  } else if (setupDone == null && !serviceEnded) {
    state = "setting-up";
    status = "Setting up";
    detail = `Since ${relativeClock(arrived, now)}`;
    caption = stepCaption(1);
  } else if (!serviceStarted) {
    state = "setup-done";
    status = "Setup complete";
    detail = setupDone != null ? `Done at ${relativeClock(setupDone, now)}` : "";
    caption = `${doneCount} of ${steps.length} steps done · ${service} starts at ${clock(w.start)}`;
  } else if (!serviceEnded) {
    state = "in-service";
    status = `${service} in progress`;
    detail = `Since ${relativeClock(w.start, now)}`;
    caption = stepCaption(2);
  } else {
    state = "service-done";
    status = `${service} complete`;
    detail = `Done at ${relativeClock(Math.min(now, w.end), now)}`;
    caption = `${doneCount} of ${steps.length} steps done · Teardown next`;
  }

  return { ref: b.bookingId, state, status, detail, caption, steps, doneCount, startsLabel };
}

// ─── vendor updates ─────────────────────────────────────────────────────────

export interface EDUpdate {
  id: string;
  ref: string;
  at: number;
  /** "vendor" = from the vendor; "you" = the customer's own request/query, shown so they see who they're waiting on. */
  from: "vendor" | "you";
  message: string;
  /** The customer's words this answers, when it answers a request. */
  quote: string | null;
  photos: string[];
  /** A "you" entry nobody has answered yet. */
  waiting: boolean;
}

/** Strips the "(GRV-123): " ticket prefix a Help report writes into an issue's description. */
function issueText(description: string): string {
  return description.replace(/^.*?\((?:GRV|TKT)-[^)]*\):\s*/, "").trim() || description;
}

/** Everything a vendor has sent on the day, plus the customer's own asks, newest first. */
export function vendorUpdates(b: EDBooking): EDUpdate[] {
  const out: EDUpdate[] = [];
  const setupAt = toMs(b.setupCompletedAt);
  if (setupAt != null && (b.setupPhotos?.length ?? 0) > 0) {
    out.push({
      id: `${b.bookingId}:setup`,
      ref: b.bookingId,
      at: setupAt,
      from: "vendor",
      message: "Setup is complete. Here are photos of the setup.",
      quote: null,
      photos: b.setupPhotos ?? [],
      waiting: false,
    });
  }
  for (const r of b.dayRequests ?? []) {
    const askedAt = toMs(r.addedAt);
    if (askedAt != null) {
      out.push({
        id: `${b.bookingId}:req:${r._id}`,
        ref: b.bookingId,
        at: askedAt,
        from: "you",
        message: `You asked: “${r.text}”`,
        quote: null,
        photos: [],
        waiting: r.status === "Pending",
      });
    }
    const sentAt = toMs(r.update?.sentAt);
    if (r.update && sentAt != null) {
      out.push({
        id: `${b.bookingId}:reply:${r._id}`,
        ref: b.bookingId,
        at: sentAt,
        from: "vendor",
        message: r.update.message?.trim() || "Sent an update.",
        quote: r.text,
        photos: r.update.photos ?? [],
        waiting: false,
      });
    }
  }
  for (const issue of b.issues ?? []) {
    const at = toMs(issue.raisedAt);
    if (issue.raisedBy !== "Customer" || at == null) continue;
    out.push({
      id: `${b.bookingId}:issue:${issue._id}`,
      ref: b.bookingId,
      at,
      from: "you",
      message: `You raised a query: “${issueText(issue.description)}”`,
      quote: null,
      photos: [],
      waiting: issue.status === "Open",
    });
  }
  return out.sort((x, y) => y.at - x.at);
}

// ─── payments ───────────────────────────────────────────────────────────────

export interface EDPaymentItem {
  ref: string;
  milestoneId: string;
  title: string;
  amount: number;
  /** It collects this approved extra charge. */
  extraChargeId?: string | null;
}

export interface EDPaymentStep {
  /** IST day ms, or null for milestones without a due date. */
  day: number | null;
  /** "12 Nov", or "Later" when unscheduled. */
  label: string;
  /** What the step is called in the summary: the milestones' shared title, or "Payment N". */
  title: string;
  total: number;
  paid: number;
  /** Every unpaid milestone in this step — what paying it pays. */
  unpaid: EDPaymentItem[];
  state: "paid" | "next" | "upcoming";
  /** A milestone in it is marked due by the vendor (PaymentDue). */
  requested: boolean;
  /** Its day has passed with money still owed. */
  overdue: boolean;
  /** When it was paid (latest receipt), for a paid step. */
  paidOn: number | null;
}

export interface EDPaymentPlan {
  steps: EDPaymentStep[];
  /** Index into steps of the next one to pay, or -1 when everything is paid. */
  nextIndex: number;
  /**
   * The event's money, from the active bookings, always reconciling:
   *
   *   packages + serviceFee + extras + adjustment = total = received + remaining
   *   received = Σ steps' paid + paidAtBooking
   *
   * `remaining` is exactly what the unpaid milestones add up to — the
   * amounts "Pay" charges — never a total re-derived from the package
   * prices, which would leave out the fee and round-off checkout folds into
   * the last milestone (backend cartPricingService.js).
   */
  /** The vendors' package totals, GST included (approved extra charges not included). */
  packages: number;
  /** Approved event-day extra charges, GST included. Pending / on hold / removed ones are never in here. */
  extras: number;
  /** Eventory's Service & security fee across the bookings. */
  serviceFee: number;
  /**
   * What the payment schedule carries beyond packages + fee: checkout's
   * round-up to the next ₹100 on older orders (≤ ₹100), or, rarely, an
   * older plan that drifted from its package total. Usually 0.
   */
  adjustment: number;
  /** Everything the customer pays for the event. */
  total: number;
  /** Everything received so far. */
  received: number;
  /** Received money no Received milestone records — an older checkout token. Shown as its own "paid" row. */
  paidAtBooking: number;
  /** Exactly the sum of the unpaid milestones. */
  remaining: number;
  /** The next payment the page offers, or null when nothing is owed. */
  next: null | {
    amount: number;
    items: EDPaymentItem[];
    /** "Due 12 Nov" / "Overdue since 12 Nov" / "Due now" / "Due on your event day". */
    dueLabel: string;
    overdue: boolean;
    /** Whether "Pay" is offered now. */
    payable: boolean;
    /** Payable AND expected now (asked for, overdue, or the event is over) — it needs the customer. */
    dueNow: boolean;
    /** Why it isn't, when it isn't. */
    blockedReason: string | null;
    /** It settles everything that's left. */
    isFinal: boolean;
    /** What is still owed once this is paid (exact). */
    remainingAfter: number;
    /** `amount` split: the packages' balance, and approved extra charges. */
    packageAmount: number;
    extrasAmount: number;
    /**
     * Pending extra charges the customer must approve or ask about before
     * this can be paid — it settles a package (the backend refuses it with
     * CHARGES_PENDING otherwise). 0 when nothing stands in the way.
     */
    chargesToAnswer: number;
    /**
     * "final": settles what's left; "additional": only extra charges, after
     * the final payment was made on the day; "next": an instalment.
     */
    kind: "next" | "final" | "additional";
  };
}

/**
 * One payment plan for the whole event: every active booking's milestones
 * merged by IST due day (several vendors due on 28 Nov = one step), steps
 * in date order, undated milestones last. Paying a step pays all of its
 * unpaid milestones in one order (POST /customer/payments/event-milestones).
 *
 * A step is payable as soon as it's the next one — paying ahead is fine —
 * except a step due on or after the event day: that one opens when a vendor
 * asks for it (PaymentDue) or once the whole event has ended.
 */
/** The final bill opens at the event's end + this when some vendor never marked setup. */
export const BILL_FALLBACK_MS = 2 * 60 * 60 * 1000;

/**
 * When the event's final bill opens (PM 2026-12-05; same rule as the
 * backend's utils/finalBill.js): the whole event has ended AND every vendor
 * has finished their day-of steps — setup done; a next-day teardown doesn't
 * count — or BILL_FALLBACK_MS after the end, whatever the vendors tapped.
 * A vendor's "Request payment" no longer opens it early.
 */
export function finalBillOpensAt(bookings: EDBooking[], events: EDEvent[] = buildEvents(activeBookings(bookings))) {
  const span = eventSpan(events);
  if (!span) return null;
  const active = activeBookings(bookings);
  const allDone = active.every((b) => b.status === "Completed" || !!b.setupCompletedAt || !!b.teardownCompletedAt);
  return { at: allDone ? span.end : span.end + BILL_FALLBACK_MS, allDone, end: span.end };
}

export function paymentPlan(bookings: EDBooking[], now: number, events: EDEvent[] = buildEvents(bookings)): EDPaymentPlan {
  const active = activeBookings(bookings);
  const firstDay = (() => {
    const sp = eventSpan(events);
    return sp ? istMidnight(sp.start) : null;
  })();
  // The day of the last package payment still owed. A charge approved after
  // that day (its milestone is due "now") is collected WITH it — one final
  // bill: package balance + extra charges — not as a second payment the day
  // after. Only for a final payment on/after the event day; once the package
  // is fully paid a charge is its own ("additional") payment.
  const packageDays = active
    .flatMap((b) => b.milestones.filter(isOpenPackageMilestone))
    .map((m) => toMs(m.dueDate))
    .filter((t): t is number => t != null)
    .map(istMidnight);
  const finalPackageDay = packageDays.length ? Math.max(...packageDays) : null;
  const byDay = new Map<string, { day: number | null; items: (EDMilestone & { ref: string })[] }>();
  for (const b of active) {
    for (const m of b.milestones) {
      if (!m.amount || m.amount <= 0) continue;
      const due = toMs(m.dueDate);
      let day = due == null ? null : istMidnight(due);
      if (
        m.extraChargeId &&
        m.status !== "Received" &&
        finalPackageDay != null &&
        firstDay != null &&
        finalPackageDay >= firstDay &&
        (day == null || day > finalPackageDay)
      ) {
        day = finalPackageDay;
      }
      const key = day == null ? "later" : String(day);
      const step = byDay.get(key) ?? { day, items: [] };
      step.items.push({ ...m, ref: b.bookingId });
      byDay.set(key, step);
    }
  }

  const ordered = [...byDay.values()].sort((a, b) => (a.day ?? Infinity) - (b.day ?? Infinity));
  const today = istMidnight(now);
  const span = eventSpan(events);
  const firstEventDay = span ? istMidnight(span.start) : null;
  const bill = finalBillOpensAt(active, events);
  const billOpen = bill ? now >= bill.at : false;
  // A payment due on (or after) the event day can't be late while the event
  // is still on — an overnight event ends after midnight. It turns overdue
  // from the IST day after the event's last day instead.
  const isOverdue = (day: number | null) => {
    if (day == null || day >= today) return false;
    if (firstEventDay != null && span && day >= firstEventDay) return today > istMidnight(span.end);
    return true;
  };

  let nextIndex = -1;
  const steps: EDPaymentStep[] = ordered.map((group, i) => {
    const total = sumRupees(group.items.map((m) => m.amount));
    const unpaidMs = group.items.filter((m) => m.status !== "Received");
    const paid = (toPaise(total) - toPaise(sumRupees(unpaidMs.map((m) => m.amount)))) / 100;
    const titles = new Set(group.items.map((m) => m.title.trim()));
    const state: EDPaymentStep["state"] = unpaidMs.length === 0 ? "paid" : nextIndex === -1 ? "next" : "upcoming";
    if (state === "next") nextIndex = i;
    const receipts = group.items.map((m) => toMs(m.receivedDate)).filter((t): t is number => t != null);
    return {
      day: group.day,
      label: group.day == null ? "Later" : dayMonth(group.day),
      title: titles.size === 1 ? [...titles][0] : `Payment ${i + 1}`,
      total,
      paid,
      unpaid: unpaidMs.map((m) => ({ ref: m.ref, milestoneId: m._id, title: m.title, amount: m.amount, extraChargeId: m.extraChargeId ?? null })),
      state,
      requested: unpaidMs.some((m) => m.status === "PaymentDue"),
      overdue: unpaidMs.length > 0 && isOverdue(group.day),
      paidOn: unpaidMs.length === 0 && receipts.length ? Math.max(...receipts) : null,
    };
  });

  const money = eventMoney(active);

  let next: EDPaymentPlan["next"] = null;
  if (nextIndex >= 0) {
    const step = steps[nextIndex];
    const amount = sumRupees(step.unpaid.map((m) => m.amount));
    const onEventDay = firstEventDay != null && step.day != null && step.day >= firstEventDay;
    // The event-day step is the final bill: it opens by the rule above.
    // Earlier instalments are payable any time, due once requested/overdue.
    const payable = !onEventDay || billOpen;
    const dueNow = payable && (onEventDay ? billOpen : step.requested || step.overdue);
    const isFinal = steps.slice(nextIndex + 1).every((s) => s.state === "paid");
    const extrasAmount = sumRupees(step.unpaid.filter((m) => m.extraChargeId).map((m) => m.amount));
    const packageAmount = (toPaise(amount) - toPaise(extrasAmount)) / 100;
    // Same rule as the backend's pendingChargesGate: paying this clears some
    // booking's last package milestones while a charge still waits.
    const inStep = new Set(step.unpaid.map((m) => `${m.ref}|${m.milestoneId}`));
    const settlesPackage = active.some((b) => {
      const open = b.milestones.filter(isOpenPackageMilestone);
      return open.length > 0 && open.every((m) => inStep.has(`${b.bookingId}|${m._id}`));
    });
    const pendingCharges = eventCharges(active).pending.length;
    // Extras alone, after a package payment already made on the event day.
    const paidOnTheDay =
      firstEventDay != null &&
      active.some((b) =>
        b.milestones.some((m) => !m.extraChargeId && m.status === "Received" && (toMs(m.receivedDate) ?? 0) >= firstEventDay)
      );
    next = {
      amount,
      items: step.unpaid,
      dueLabel:
        dueNow && !step.overdue
          ? "Due now"
          : step.overdue && step.day != null
            ? `Overdue since ${dayMonth(step.day)}`
            : step.day == null
              ? "Not scheduled yet"
              : onEventDay && firstEventDay === step.day
                ? "Due on your event day"
                : `Due ${dayMonth(step.day)}`,
      overdue: step.overdue,
      payable,
      dueNow,
      blockedReason:
        payable || !span || !bill
          ? null
          : now < span.end
            ? `Opens when your event ends at ${relativeClock(span.end, now)}.`
            : `Opens once every vendor has finished, by ${relativeClock(bill.at, now)} at the latest.`,
      isFinal,
      remainingAfter: Math.max(0, toPaise(money.remaining) - toPaise(amount)) / 100,
      packageAmount,
      extrasAmount,
      chargesToAnswer: settlesPackage ? pendingCharges : 0,
      kind: isFinal ? (packageAmount <= 0 && extrasAmount > 0 && paidOnTheDay ? "additional" : "final") : "next",
    };
  }

  return { steps, nextIndex, ...money, next };
}

/**
 * The money ledger of `active` bookings (see EDPaymentPlan). Per booking:
 *   received   = totalReceived, never less than its Received milestones
 *   remaining  = its unpaid milestones; with no plan at all, package + fee − received
 *   total      = received + remaining
 *   extras     = its Approved extra charges (part of totalAmount, shown apart)
 * so the page's rows can never disagree with what "Pay" charges.
 */
export function eventMoney(
  active: Pick<EDBooking, "totalAmount" | "totalReceived" | "convenienceFee" | "milestones" | "extraCharges">[]
) {
  let packages = 0;
  let extras = 0;
  let serviceFee = 0;
  let received = 0;
  let paidAtBooking = 0;
  let remaining = 0;
  for (const b of active) {
    const priced = b.milestones.filter((m) => m.amount > 0);
    const receivedMs = toPaise(sumRupees(priced.filter((m) => m.status === "Received").map((m) => m.amount)));
    const unpaidMs = toPaise(sumRupees(priced.filter((m) => m.status !== "Received").map((m) => m.amount)));
    const pkg = toPaise(b.totalAmount);
    const extra = approvedExtrasPaise(b);
    const fee = toPaise(b.convenienceFee);
    const got = Math.max(toPaise(b.totalReceived), receivedMs);
    // totalAmount includes approved extra charges (the backend adds each
    // one's total on approval); the summary shows them as their own row.
    packages += pkg - extra;
    extras += extra;
    serviceFee += fee;
    received += got;
    paidAtBooking += got - receivedMs;
    remaining += priced.length ? unpaidMs : Math.max(0, pkg + fee - got);
  }
  const total = received + remaining;
  return {
    packages: packages / 100,
    extras: extras / 100,
    serviceFee: serviceFee / 100,
    adjustment: (total - packages - serviceFee - extras) / 100,
    total: total / 100,
    received: received / 100,
    paidAtBooking: paidAtBooking / 100,
    remaining: remaining / 100,
  };
}

/** How the summary names `adjustment`: a small one is checkout's round-up. */
export const adjustmentLabel = (adjustment: number) => (Math.abs(adjustment) <= 100 ? "Round-off" : "Adjustments");

// ─── what needs the customer, and the banner ────────────────────────────────

export interface EDTasks {
  /** Things only the customer can move forward. */
  needsYou: number;
  /** Open requests/queries and late vendors — someone else is on it. */
  waitingOnVendor: number;
}

export function eventTasks(bookings: EDBooking[], now: number, plan: EDPaymentPlan = paymentPlan(bookings, now)): EDTasks {
  const active = activeBookings(bookings);
  const charges = eventCharges(active);
  // A payment due, and every extra charge waiting for the customer's OK.
  const needsYou = (plan.next?.dueNow ? 1 : 0) + charges.pending.length;
  // A charge on hold is with Eventory — someone else is on it.
  let waitingOnVendor = charges.held.length;
  for (const b of active) {
    const pending = (b.dayRequests ?? []).filter((r) => r.status === "Pending").length;
    const open = (b.issues ?? []).filter((i) => i.raisedBy === "Customer" && i.status === "Open").length;
    const late = vendorProgress(b, now).state === "late" ? 1 : 0;
    waitingOnVendor += pending + open + late;
  }
  return { needsYou, waitingOnVendor };
}

export type EDBannerArt =
  | "setup-in-progress"
  | "event-started"
  | "event-ended"
  | "cant-do-event"
  | "final-payment"
  | "all-set"
  | "event-complete";

export interface EDBanner {
  kind: "today" | "setup" | "live" | "between" | "late" | "ended" | "payment" | "paid" | "complete";
  art: EDBannerArt;
  title: string;
  description: string;
  /**
   * "pay" opens the payment; "scroll" jumps to the event day; "review" goes
   * to the review page; "charges" opens the extra charge(s) waiting for the
   * customer (one: that charge; several: the list).
   */
  action: { kind: "pay" | "scroll" | "review" | "charges"; label: string } | null;
}

const vendorNamesOf = (bookings: EDBooking[], refs: string[]) =>
  refs.map((r) => bookings.find((b) => b.bookingId === r)?.vendorName ?? "A vendor");

/**
 * The banner on the event day — one at a time, most urgent first:
 * complete → money due → a late vendor → ended → live → between events →
 * setting up → "your event is today". Copy follows the design's banner set.
 */
export function eventDayBanner(bookings: EDBooking[], now: number): EDBanner | null {
  const banner = baseBanner(bookings, now);
  // A charge waiting for the customer turns the banner's "View" into the
  // way to it (the prototype's "Review charge(s)").
  const pending = eventCharges(activeBookings(bookings)).pending.length;
  if (banner && pending > 0 && banner.action?.kind === "scroll") {
    return { ...banner, action: { kind: "charges", label: pending === 1 ? "Review charge" : "Review charges" } };
  }
  return banner;
}

function baseBanner(bookings: EDBooking[], now: number): EDBanner | null {
  const active = activeBookings(bookings);
  const events = buildEvents(active);
  const span = eventSpan(events);
  if (!span) return null;
  const plan = paymentPlan(active, now, events);
  const tasks = eventTasks(active, now, plan);
  const progress = active.map((b) => vendorProgress(b, now));
  const multi = events.length > 1;
  const needs =
    tasks.needsYou === 0 ? "Nothing needs you right now." : tasks.needsYou === 1 ? "1 thing needs you." : `${tasks.needsYou} things need you.`;
  const scroll = { kind: "scroll" as const, label: "View" };

  if (active.length > 0 && active.every((b) => b.status === "Completed")) {
    return {
      kind: "complete",
      art: "event-complete",
      title: "Your event is complete",
      description: "Tell us how it went. Your review helps your vendors and guides the next host.",
      action: { kind: "review", label: "Leave a review" },
    };
  }

  if (plan.next?.dueNow && plan.next.kind === "additional") {
    return {
      kind: "payment",
      art: "final-payment",
      title: "Additional payment due",
      description: `${inr(plan.next.amount)} for extra charges added after your final payment.`,
      action: { kind: "pay", label: "Review and pay" },
    };
  }
  if (plan.next?.dueNow && plan.next.chargesToAnswer > 0) {
    const n = plan.next.chargesToAnswer;
    return {
      kind: "payment",
      art: "final-payment",
      title: plan.next.isFinal ? "Final payment is due" : "A payment is due",
      description: `Approve or ask about ${n} extra charge${n === 1 ? "" : "s"}, then pay ${inr(plan.next.amount)}.`,
      action: { kind: "pay", label: "Review and pay" },
    };
  }

  if (plan.next?.dueNow) {
    return {
      kind: "payment",
      art: "final-payment",
      title: plan.next.isFinal ? "Final payment is due" : "A payment is due",
      description:
        plan.next.isFinal || plan.next.remainingAfter <= 0
          ? `Pay ${inr(plan.next.amount)} to finish. This is your last payment.`
          : `Pay ${inr(plan.next.amount)} to stay on track. ${inr(plan.next.remainingAfter)} remaining after this.`,
      action: { kind: "pay", label: plan.next.isFinal ? "Pay final amount" : "Review and pay" },
    };
  }

  const late = progress.filter((p) => p.state === "late");
  if (late.length && now < span.end) {
    const names = vendorNamesOf(active, late.map((p) => p.ref));
    return {
      kind: "late",
      art: "cant-do-event",
      title: late.length === 1 ? `${names[0]} is running late` : `${late.length} vendors are running late`,
      description: late.map((p) => p.detail).join(" · "),
      action: scroll,
    };
  }

  if (now >= span.end) {
    // Nothing left to pay: the bill is settled (paid, or it settled itself).
    // Say what still keeps the event from being complete.
    if (plan.remaining <= 0) {
      const { pending, held } = eventCharges(active);
      const open = active.filter((b) => b.status !== "Completed" && vendorProgress(b, now).state !== "done");
      const queries = active.reduce((n, b) => n + (b.issues ?? []).filter((i) => i.raisedBy === "Customer" && i.status === "Open").length, 0);
      const parts = [
        ...open.map((b) =>
          b.setupCompletedAt || b.checkedInAt ? `${b.vendorName ?? "A vendor"} teardown pending` : `${b.vendorName ?? "A vendor"} is still finishing`
        ),
        queries ? `${queries} open ${queries === 1 ? "query" : "queries"}` : null,
        pending.length ? `${pending.length} extra charge${pending.length === 1 ? "" : "s"} to approve` : null,
        held.length === 1 ? "a charge on hold" : held.length > 1 ? `${held.length} charges on hold` : null,
      ].filter((p): p is string => !!p);
      const list = parts.join(" · ");
      return {
        kind: "paid",
        art: "all-set",
        title: "Payment received",
        description: parts.length
          ? `${list.charAt(0).toUpperCase()}${list.slice(1)}. We’ll mark your event complete once ${parts.length === 1 ? "it’s" : "these are"} closed.`
          : "Everything is paid and every vendor is done. We’ll mark your event complete shortly.",
        action: scroll,
      };
    }
    // The bill isn't open yet: waiting on vendors to finish their day.
    const finished = active.filter((b) => b.status === "Completed" || !!b.setupCompletedAt || !!b.teardownCompletedAt).length;
    return {
      kind: "ended",
      art: "event-ended",
      title: multi ? "Your events have ended" : "Your event has ended",
      description: `${finished} of ${active.length} vendors are done. Waiting on the rest.`,
      action: scroll,
    };
  }

  const live = events.find((e) => now >= e.start && now < e.end);
  if (live) {
    return {
      kind: "live",
      art: "event-started",
      title: multi ? `${live.name} has started` : "Your event has started",
      description: `It ends at ${relativeClock(live.end, now)}. ${needs}`,
      action: scroll,
    };
  }

  const nextEvent = events.find((e) => now < e.start);
  const previous = events.filter((e) => now >= e.end).pop();
  if (nextEvent && previous) {
    return {
      kind: "between",
      art: "event-ended",
      title: `${previous.name} has ended`,
      description: `${nextEvent.name} starts at ${relativeClock(nextEvent.start, now)}. ${needs}`,
      action: scroll,
    };
  }

  if (progress.some((p) => p.state !== "upcoming" && p.state !== "late")) {
    const setUp = progress.filter((p) => ["setup-done", "in-service", "service-done", "done"].includes(p.state)).length;
    return {
      kind: "setup",
      art: "setup-in-progress",
      title: "Setup in progress",
      description: `${setUp} of ${progress.length} vendors have finished setting up.`,
      action: scroll,
    };
  }

  return {
    kind: "today",
    art: "setup-in-progress",
    title: istMidnight(now) === istMidnight(span.start) ? "Your event is today" : "Your event is coming up",
    description: `It starts at ${relativeClock(span.start, now)}.`,
    action: scroll,
  };
}
