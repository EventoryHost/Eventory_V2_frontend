/**
 * Unit tests for the event-day engine.
 *
 *   node --experimental-strip-types --test src/features/customer-booking-detail/utils/eventDay.test.ts
 *
 * The event mirrors the design prototype's "Birthday & Mehndi" scenario:
 * Saturday 12 December 2026 (IST), Birthday 1:30–5:30 PM (decorator,
 * photographer), Mehndi 7 PM–12:30 AM (caterer, DJ).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  type EDBooking,
  type EDExtraCharge,
  bookingWindow,
  buildEvents,
  eventCharges,
  eventDayBanner,
  eventState,
  eventMoney,
  eventTasks,
  inr,
  isEventDayPhase,
  paymentPlan,
  relativeClock,
  slotMinutes,
  vendorProgress,
  vendorUpdates,
} from "./eventDay.ts";

/** An instant on the event day (IST), dayOffset days later. */
const T = (h: number, m = 0, dayOffset = 0) => Date.UTC(2026, 11, 12 + dayOffset, h, m) - 330 * 60 * 1000;
const iso = (ms: number) => new Date(ms).toISOString();
const EVENT_DATE = iso(T(0)); // stored as IST midnight, like checkout does

let n = 0;
const booking = (over: Partial<EDBooking> = {}): EDBooking => ({
  bookingId: `EVT${++n}`,
  vendorName: `Vendor ${n}`,
  vendorType: "Decorator",
  packageName: `Package ${n}`,
  eventType: "Birthday",
  eventDate: EVENT_DATE,
  startTime: "13:30",
  endTime: "17:30",
  status: "Confirmed",
  totalAmount: 30000,
  totalReceived: 10000,
  milestones: [
    { _id: `m${n}a`, title: "Booking token", amount: 10000, dueDate: iso(T(10, 0, -110)), status: "Received", receivedDate: iso(T(10, 0, -110)) },
    { _id: `m${n}b`, title: "Payment 2", amount: 8000, dueDate: iso(T(10, 0, -14)), status: "Received", receivedDate: iso(T(10, 0, -15)) },
    { _id: `m${n}c`, title: "Final payment", amount: 12000, dueDate: iso(T(0)), status: "Pending" },
  ],
  ...over,
});

const scenario = () => {
  const dec = booking({ vendorName: "Aachman Decorators" });
  const pho = booking({ vendorName: "A-One Photography", vendorType: "Photographer" });
  const cat = booking({ vendorName: "Wadhwa Catering", vendorType: "Caterer", eventType: "Mehndi", startTime: "19:00", endTime: "00:30" });
  const dj = booking({ vendorName: "Sundar Events", vendorType: "DJArtist", eventType: "Mehndi", startTime: "20:00", endTime: "00:15" });
  return { dec, pho, cat, dj, all: [dec, pho, cat, dj] };
};

// ─── time ───────────────────────────────────────────────────────────────────

test("slotMinutes reads 24h and 12h slot strings", () => {
  assert.equal(slotMinutes("13:30"), 13 * 60 + 30);
  assert.equal(slotMinutes("01 : 30 PM"), 13 * 60 + 30);
  assert.equal(slotMinutes("12:00 AM"), 0);
  assert.equal(slotMinutes("12:15 pm"), 12 * 60 + 15);
  assert.equal(slotMinutes(""), null);
  assert.equal(slotMinutes("25:00"), null);
  assert.equal(slotMinutes(null), null);
});

test("bookingWindow: a slot ending at or before its start runs past midnight; no slot = whole day", () => {
  const overnight = bookingWindow({ eventDate: EVENT_DATE, startTime: "19:00", endTime: "00:30" });
  assert.equal(overnight.start, T(19));
  assert.equal(overnight.end, T(0, 30, 1));
  const none = bookingWindow({ eventDate: EVENT_DATE, startTime: null, endTime: null });
  assert.equal(none.start, T(0));
  assert.equal(none.end, T(23, 59));
  assert.equal(none.hasSlot, false);
});

test("an eventDate stored as late-evening UTC still lands on the right IST day", () => {
  // 11 Dec 18:30 UTC is 12 Dec 00:00 IST.
  const w = bookingWindow({ eventDate: "2026-12-11T18:30:00.000Z", startTime: "13:30", endTime: "17:30" });
  assert.equal(w.start, T(13, 30));
});

test("relativeClock names the day relative to now", () => {
  assert.equal(relativeClock(T(13, 30), T(9)), "1:30 PM");
  assert.equal(relativeClock(T(0, 30, 1), T(21)), "12:30 AM (after midnight)");
  assert.equal(relativeClock(T(10, 0, 1), T(21)), "tomorrow, 10:00 AM");
});

// ─── events ─────────────────────────────────────────────────────────────────

test("buildEvents: one section per event type and day, spanning its vendors' slots, in time order", () => {
  const { all, dec, pho, cat, dj } = scenario();
  const events = buildEvents([...all].reverse());
  assert.deepEqual(events.map((e) => e.name), ["Birthday", "Mehndi"]);
  assert.deepEqual(new Set(events[0].vendors), new Set([dec.bookingId, pho.bookingId]));
  assert.deepEqual(events[1].vendors, [cat.bookingId, dj.bookingId], "slot order");
  assert.equal(events[1].start, T(19));
  assert.equal(events[1].end, T(0, 30, 1));
});

test("buildEvents leaves cancelled/declined bookings out", () => {
  const { dec, pho } = scenario();
  const events = buildEvents([dec, { ...pho, status: "Cancelled" }]);
  assert.deepEqual(events[0].vendors, [dec.bookingId]);
});

test("eventState: upcoming, live with progress, ended", () => {
  const e = { start: T(13, 30), end: T(17, 30) };
  assert.equal(eventState(e, T(12)).state, "upcoming");
  const live = eventState(e, T(15, 30));
  assert.equal(live.state, "live");
  assert.equal(live.progress, 0.5);
  assert.equal(eventState(e, T(17, 30)).state, "ended");
});

test("isEventDayPhase starts at IST midnight of the first event's day", () => {
  const events = buildEvents(scenario().all);
  assert.equal(isEventDayPhase(events, T(23, 59, -1)), false);
  assert.equal(isEventDayPhase(events, T(0)), true);
});

// ─── vendor progress ────────────────────────────────────────────────────────

test("vendorProgress walks Arrived → Setup → service → Teardown", () => {
  const b = booking({ vendorType: "Photographer" });
  assert.equal(vendorProgress(b, T(9)).state, "upcoming");
  assert.equal(vendorProgress(b, T(9)).status, "Starts 1:30 PM");

  const arrived = { ...b, checkedInAt: iso(T(10)) };
  const p1 = vendorProgress(arrived, T(11));
  assert.equal(p1.state, "setting-up");
  assert.equal(p1.detail, "Since 10:00 AM");
  assert.equal(p1.caption, "Step 2 of 4 · Vendor has arrived and is setting up");
  assert.deepEqual(p1.steps.map((s) => s.state), ["done", "current", "upcoming", "upcoming"]);

  const setUp = { ...arrived, setupCompletedAt: iso(T(12, 45)) };
  const p2 = vendorProgress(setUp, T(13));
  assert.equal(p2.state, "setup-done");
  assert.match(p2.caption, /2 of 4 steps done · Coverage starts at 1:30 PM/);

  const p3 = vendorProgress(setUp, T(15));
  assert.equal(p3.state, "in-service");
  assert.equal(p3.status, "Coverage in progress");
  assert.deepEqual(p3.steps.map((s) => s.state), ["done", "done", "current", "upcoming"]);

  const p4 = vendorProgress(setUp, T(18));
  assert.equal(p4.state, "service-done");
  assert.match(p4.caption, /Teardown next/);

  const p5 = vendorProgress({ ...setUp, teardownCompletedAt: iso(T(10, 0, 1)) }, T(11, 0, 1));
  assert.equal(p5.state, "done");
  assert.equal(p5.doneCount, 4);
  assert.equal(p5.caption, "All 4 steps done");
});

test("vendorProgress: late once the slot has run LATE_AFTER_MIN without a check-in", () => {
  const b = booking();
  assert.equal(vendorProgress(b, T(13, 40)).state, "upcoming");
  const late = vendorProgress(b, T(13, 50));
  assert.equal(late.state, "late");
  assert.equal(late.detail, "Expected at 1:30 PM · 20 min late");
  // Not "late" forever: once the slot is over it's no longer flagged.
  assert.notEqual(vendorProgress(b, T(18)).state, "late");
});

test("vendorProgress: a Completed booking reads done even without timestamps", () => {
  assert.equal(vendorProgress(booking({ status: "Completed" }), T(9, 0, 2)).state, "done");
});

// ─── updates ────────────────────────────────────────────────────────────────

test("vendorUpdates: setup photos, request + reply, the customer's query — newest first", () => {
  const b = booking({
    checkedInAt: iso(T(10)),
    setupCompletedAt: iso(T(12, 45)),
    setupPhotos: ["https://cdn/a.jpg", "https://cdn/b.jpg"],
    dayRequests: [
      { _id: "r1", text: "Switch silver balloons to blue", addedAt: iso(T(11)), status: "Updated", update: { message: "Switching them before 12.", photos: ["https://cdn/c.jpg"], sentAt: iso(T(11, 20)) } },
      { _id: "r2", text: "Move the stage left", addedAt: iso(T(13)), status: "Pending", update: null },
    ],
    issues: [
      { _id: "i1", description: "Wrong item or setup (GRV-1042): The arch has silver balloons", raisedBy: "Customer", status: "Open", raisedAt: iso(T(11, 5)) },
      { _id: "i2", description: "Customer did not pay", raisedBy: "Vendor", status: "Open", raisedAt: iso(T(11, 6)) },
    ],
  });
  const ups = vendorUpdates(b);
  assert.deepEqual(
    ups.map((u) => u.id.split(":").slice(1).join(":")),
    ["req:r2", "setup", "reply:r1", "issue:i1", "req:r1"]
  );
  const reply = ups.find((u) => u.id.endsWith("reply:r1"))!;
  assert.equal(reply.quote, "Switch silver balloons to blue");
  assert.deepEqual(reply.photos, ["https://cdn/c.jpg"]);
  assert.equal(ups.find((u) => u.id.endsWith("req:r2"))!.waiting, true);
  assert.equal(ups.find((u) => u.id.endsWith("issue:i1"))!.message, "You raised a query: “The arch has silver balloons”");
  assert.ok(!ups.some((u) => u.id.endsWith("issue:i2")), "vendor-raised issues are not shown to the customer");
});

test("vendorUpdates: setup done without photos adds no photo update", () => {
  assert.equal(vendorUpdates(booking({ setupCompletedAt: iso(T(12)) })).length, 0);
});

// ─── payments ───────────────────────────────────────────────────────────────

test("paymentPlan merges every vendor's milestones by due day", () => {
  const { all } = scenario();
  const plan = paymentPlan(all, T(9));
  assert.deepEqual(plan.steps.map((s) => s.title), ["Booking token", "Payment 2", "Final payment"]);
  assert.deepEqual(plan.steps.map((s) => s.total), [40000, 32000, 48000]);
  assert.deepEqual(plan.steps.map((s) => s.state), ["paid", "paid", "next"]);
  assert.equal(plan.nextIndex, 2);
  assert.equal(plan.total, 120000);
  assert.equal(plan.remaining, 48000, "exactly the unpaid milestones");
  assert.equal(plan.received, 72000);
  assert.equal(plan.next!.amount, 48000);
  assert.equal(plan.next!.items.length, 4);
  assert.equal(plan.next!.isFinal, true);
  assert.equal(plan.next!.remainingAfter, 0);
});

// ─── money (every figure must reconcile with what "Pay" charges) ────────────

/** The summary's identities, checked on every plan below. */
const reconciles = (plan: ReturnType<typeof paymentPlan>) => {
  const p = (n: number) => Math.round(n * 100);
  assert.equal(p(plan.packages) + p(plan.serviceFee) + p(plan.extras) + p(plan.adjustment), p(plan.total), "packages + fee + extras + adjustment = total");
  assert.equal(p(plan.received) + p(plan.remaining), p(plan.total), "received + remaining = total");
  const stepsPaid = plan.steps.reduce((s, x) => s + p(x.paid), 0);
  assert.equal(stepsPaid + p(plan.paidAtBooking), p(plan.received), "paid rows + paid at booking = received");
  const stepsUnpaid = plan.steps.reduce((s, x) => s + p(x.total) - p(x.paid), 0);
  assert.equal(stepsUnpaid, p(plan.remaining), "remaining = every unpaid milestone");
};

test("money: the service fee and round-off checkout folds into the last milestone are counted", () => {
  // Checkout: package ₹5,074 + fee ₹657.56 = ₹5,731.56, rounded up to ₹5,800;
  // token ₹1,300 matched a milestone, the last one carries fee + round-off.
  const b = booking({
    totalAmount: 5074,
    convenienceFee: 657.56,
    totalReceived: 1300,
    milestones: [
      { _id: "t", title: "Token", amount: 1300, dueDate: iso(T(10, 0, -30)), status: "Received", receivedDate: iso(T(10, 0, -30)) },
      { _id: "f", title: "Final Payment", amount: 4500, dueDate: iso(T(0)), status: "Pending" },
    ],
  });
  const plan = paymentPlan([b], T(10, 0, -5));
  assert.equal(plan.packages, 5074);
  assert.equal(plan.serviceFee, 657.56);
  assert.equal(plan.adjustment, 68.44);
  assert.equal(plan.total, 5800);
  assert.equal(plan.remaining, 4500, "not 5074 − 1300 = 3774");
  assert.equal(plan.next!.amount, 4500);
  reconciles(plan);
});

test("money: a checkout token no milestone records is still counted as paid", () => {
  // Older checkouts: token in totalReceived only, milestones already net of it.
  const b = booking({
    totalAmount: 5074,
    totalReceived: 1268.5,
    milestones: [{ _id: "f", title: "Final Payment", amount: 3805.5, dueDate: iso(T(0)), status: "Pending" }],
  });
  const plan = paymentPlan([b], T(10, 0, -5));
  assert.equal(plan.paidAtBooking, 1268.5);
  assert.equal(plan.received, 1268.5);
  assert.equal(plan.remaining, 3805.5);
  assert.equal(plan.total, 5074);
  assert.equal(plan.adjustment, 0);
  reconciles(plan);
});

test("money: sums are exact to the paisa across many vendors", () => {
  const vendors = Array.from({ length: 7 }, (_, i) =>
    booking({
      totalAmount: 1000.1,
      convenienceFee: 0.2,
      totalReceived: 0.1,
      milestones: [
        { _id: `a${i}`, title: "Token", amount: 0.1, dueDate: iso(T(10, 0, -30)), status: "Received" },
        { _id: `b${i}`, title: "Final payment", amount: 1000.2, dueDate: iso(T(0)), status: "Pending" },
      ],
    })
  );
  const plan = paymentPlan(vendors, T(10, 0, -5));
  assert.equal(plan.next!.amount, 7001.4);
  assert.equal(plan.remaining, 7001.4);
  assert.equal(plan.received, 0.7);
  assert.equal(plan.total, 7002.1);
  assert.equal(plan.serviceFee, 1.4);
  assert.equal(plan.adjustment, 0);
  reconciles(plan);
});

test("money: remainingAfter is what's left once the next step is paid", () => {
  const { all } = scenario();
  const early = all.map((b) => ({
    ...b,
    totalReceived: 10000,
    milestones: b.milestones.map((m) => (m.title === "Payment 2" ? { ...m, status: "Pending" as const, receivedDate: null } : m)),
  }));
  const plan = paymentPlan(early, T(10, 0, -20));
  assert.equal(plan.next!.amount, 32000);
  assert.equal(plan.next!.remainingAfter, 48000);
  assert.equal(plan.next!.isFinal, false);
  reconciles(plan);
});

test("money: received never drops below the Received milestones", () => {
  const b = booking({ totalReceived: 0 }); // stale totalReceived
  const plan = paymentPlan([b], T(9));
  assert.equal(plan.received, 18000);
  assert.equal(plan.paidAtBooking, 0);
  reconciles(plan);
});

test("money: a booking with no plan owes package + fee − received", () => {
  const m = eventMoney([booking({ milestones: [], totalAmount: 20000, convenienceFee: 500, totalReceived: 5000 })]);
  assert.deepEqual(m, { packages: 20000, extras: 0, serviceFee: 500, adjustment: 0, total: 20500, received: 5000, paidAtBooking: 5000, remaining: 15500 });
});

test("inr shows exactly what is charged, paise included", () => {
  assert.equal(inr(47500), "₹47,500");
  assert.equal(inr(1268.5), "₹1,268.50");
  assert.equal(inr(704.35), "₹704.35");
  assert.equal(inr(0.1 + 0.2), "₹0.30");
  assert.equal(inr(1234567.891), "₹12,34,567.89");
  assert.equal(inr(0), "₹0");
  assert.equal(inr(-68.44), "-₹68.44");
});

test("paymentPlan: the event-day step is locked until a vendor asks or the event ends", () => {
  const { all, cat } = scenario();
  const during = paymentPlan(all, T(15));
  assert.equal(during.next!.payable, false);
  assert.equal(during.next!.dueNow, false);
  assert.equal(during.next!.dueLabel, "Due on your event day");
  assert.equal(during.next!.blockedReason, "Opens when your event ends at 12:30 AM (after midnight).");

  const asked = all.map((b) =>
    b === cat ? { ...b, milestones: b.milestones.map((m) => (m.title === "Final payment" ? { ...m, status: "PaymentDue" as const } : m)) } : b
  );
  const requested = paymentPlan(asked, T(15));
  assert.equal(requested.next!.payable, true);
  assert.equal(requested.next!.dueNow, true);
  assert.equal(requested.next!.dueLabel, "Due now");

  const after = paymentPlan(all, T(0, 40, 1));
  assert.equal(after.next!.payable, true);
  assert.equal(after.next!.dueNow, true);
  assert.equal(after.next!.dueLabel, "Due now");
});

test("paymentPlan: an earlier step can be paid ahead, and reads overdue once its day passes", () => {
  const b = booking({
    milestones: [
      { _id: "a", title: "Booking token", amount: 10000, dueDate: iso(T(10, 0, -110)), status: "Received" },
      { _id: "b", title: "Payment 2", amount: 8000, dueDate: iso(T(10, 0, -14)), status: "Pending" },
      { _id: "c", title: "Final payment", amount: 12000, dueDate: iso(T(0)), status: "Pending" },
    ],
  });
  const ahead = paymentPlan([b], T(10, 0, -20));
  assert.equal(ahead.next!.payable, true);
  assert.equal(ahead.next!.dueNow, false);
  assert.equal(ahead.next!.dueLabel, "Due 28 Nov");
  assert.equal(ahead.next!.isFinal, false);

  const late = paymentPlan([b], T(10, 0, -10));
  assert.equal(late.next!.overdue, true);
  assert.equal(late.next!.dueNow, true);
  assert.equal(late.next!.dueLabel, "Overdue since 28 Nov");
});

test("paymentPlan ignores cancelled bookings and zero milestones; undated ones go last", () => {
  const b = booking({
    milestones: [
      { _id: "x", title: "Whenever", amount: 500, dueDate: null, status: "Pending" },
      { _id: "y", title: "Free", amount: 0, dueDate: iso(T(0)), status: "Pending" },
      { _id: "z", title: "Booking token", amount: 1000, dueDate: iso(T(0, 0, -30)), status: "Pending" },
    ],
  });
  const plan = paymentPlan([b, booking({ status: "Declined" })], T(10, 0, -40));
  assert.deepEqual(plan.steps.map((s) => s.label), ["12 Nov", "Later"]);
  assert.equal(plan.packages, 30000, "declined booking left out");
});

test("paymentPlan: nothing owed → next is null", () => {
  const b = booking({ milestones: [{ _id: "a", title: "Full", amount: 30000, dueDate: iso(T(0, 0, -5)), status: "Received" }], totalReceived: 30000 });
  const plan = paymentPlan([b], T(12));
  assert.equal(plan.next, null);
  assert.equal(plan.nextIndex, -1);
  assert.equal(plan.remaining, 0);
});

// ─── tasks + banner ─────────────────────────────────────────────────────────

test("eventTasks: waiting counts open requests, open customer queries and late vendors", () => {
  const { all, dec, pho } = scenario();
  const withAsks = all.map((b) =>
    b === dec
      ? { ...b, checkedInAt: iso(T(10)), dayRequests: [{ _id: "r", text: "x", addedAt: iso(T(11)), status: "Pending" as const, update: null }] }
      : b === pho
        ? { ...b, checkedInAt: iso(T(12)), issues: [{ _id: "i", description: "y", raisedBy: "Customer" as const, status: "Open" as const, raisedAt: iso(T(12)) }] }
        : b
  );
  assert.deepEqual(eventTasks(withAsks, T(12, 30)), { needsYou: 0, waitingOnVendor: 2 });
  // 1:50 PM: decorator & photographer checked in, caterer/DJ slots not started — still 2.
  assert.deepEqual(eventTasks(withAsks, T(13, 50)), { needsYou: 0, waitingOnVendor: 2 });
});

test("banner walks the day: today → setup → live → between → ended → payment", () => {
  const { all, dec, pho, cat, dj } = scenario();
  const at = (now: number, bookings = all) => eventDayBanner(bookings, now)!;

  assert.equal(at(T(8)).kind, "today");
  assert.equal(at(T(8)).description, "It starts at 1:30 PM.");

  const arrived = all.map((b) => (b === dec ? { ...b, checkedInAt: iso(T(10)) } : b));
  const setup = at(T(11), arrived);
  assert.equal(setup.kind, "setup");
  assert.equal(setup.description, "0 of 4 vendors have finished setting up.");

  const day = all.map((b) =>
    b === dec || b === pho
      ? { ...b, checkedInAt: iso(T(10)), setupCompletedAt: iso(T(12)) }
      : b === cat || b === dj
        ? { ...b, checkedInAt: iso(T(17)), setupCompletedAt: iso(T(18)) }
        : b
  );
  const live = at(T(15, 30), day);
  assert.equal(live.kind, "live");
  assert.equal(live.title, "Birthday has started");
  assert.equal(live.description, "It ends at 5:30 PM. Nothing needs you right now.");

  const between = at(T(18, 15), day);
  assert.equal(between.kind, "between");
  assert.equal(between.title, "Birthday has ended");
  assert.match(between.description, /^Mehndi starts at 7:00 PM\./);

  assert.equal(at(T(21), day).title, "Mehndi has started");

  const bill = at(T(0, 50, 1), day);
  assert.equal(bill.kind, "payment");
  assert.equal(bill.title, "Final payment is due");
  assert.equal(bill.description, "Pay ₹48,000 to finish. This is your last payment.");
  assert.equal(bill.action!.kind, "pay");
});

test("banner: a late vendor outranks live/setup; ended when nothing is owed but vendors aren't done", () => {
  const { all } = scenario();
  const late = eventDayBanner(all, T(13, 50))!;
  assert.equal(late.kind, "late");
  assert.equal(late.title, "2 vendors are running late");

  const paidUp = all.map((b) => ({
    ...b,
    checkedInAt: iso(T(10)),
    setupCompletedAt: iso(T(12)),
    totalReceived: b.totalAmount,
    milestones: b.milestones.map((m) => ({ ...m, status: "Received" as const })),
  }));
  const ended = eventDayBanner(paidUp, T(1, 0, 1))!;
  assert.equal(ended.kind, "ended");
  assert.equal(ended.title, "Your events have ended");
  assert.equal(ended.description, "0 of 4 vendors are done. Waiting on the rest.");

  const allDone = paidUp.map((b) => ({ ...b, teardownCompletedAt: iso(T(11, 0, 1)) }));
  assert.equal(eventDayBanner(allDone, T(12, 0, 1))!.kind, "paid");

  const completed = allDone.map((b) => ({ ...b, status: "Completed" as const }));
  const done = eventDayBanner(completed, T(12, 0, 2))!;
  assert.equal(done.kind, "complete");
  assert.equal(done.action!.kind, "review");
});

test("banner: a single event uses the 'Your event' copy", () => {
  const b = booking({ checkedInAt: iso(T(10)), setupCompletedAt: iso(T(12)) });
  assert.equal(eventDayBanner([b], T(15))!.title, "Your event has started");
});

test("paymentPlan: an event-day payment turns overdue only the day after an overnight event ends", () => {
  const { all } = scenario();
  assert.equal(paymentPlan(all, T(0, 40, 1)).next!.overdue, false, "12:40 AM, event just ended");
  assert.equal(paymentPlan(all, T(23, 0, 1)).next!.overdue, false, "still the day it ended");
  const nextDay = paymentPlan(all, T(9, 0, 2));
  assert.equal(nextDay.next!.overdue, true);
  assert.equal(nextDay.next!.dueLabel, "Overdue since 12 Dec");
});

// ─── extra charges ──────────────────────────────────────────────────────────

let c = 0;
const charge = (over: Partial<EDExtraCharge> = {}): EDExtraCharge => ({
  _id: `c${++c}`,
  title: `Extra ${c}`,
  reason: "You asked for it at the venue.",
  proofPhotos: [],
  amount: 2400,
  taxRatePct: 18,
  taxIncluded: false,
  tax: 432,
  total: 2832,
  status: "Pending",
  raisedBy: "Vendor",
  raisedAt: iso(T(14)),
  decidedBy: null,
  decidedAt: null,
  heldAt: null,
  holdTicket: null,
  milestoneId: null,
  paid: false,
  ...over,
});

/** A booking with one approved charge collected by its own milestone, as the backend stores it. */
const withApproved = (b: EDBooking, ch: EDExtraCharge, status: "Pending" | "Received" = "Pending", dueMs = T(14, 5)) => {
  const ms = { _id: `ms-${ch._id}`, title: `Extra: ${ch.title}`, amount: ch.total, dueDate: iso(dueMs), status, extraChargeId: ch._id, receivedDate: status === "Received" ? iso(dueMs) : null };
  return {
    ...b,
    totalAmount: b.totalAmount + ch.total,
    totalReceived: b.totalReceived + (status === "Received" ? ch.total : 0),
    milestones: [...b.milestones, ms],
    extraCharges: [...(b.extraCharges ?? []), { ...ch, status: "Approved" as const, milestoneId: ms._id, paid: status === "Received" }],
  };
};

test("charges: pending and on-hold charges change no money; an approved one is its own summary row", () => {
  const plain = booking();
  const pending = { ...booking(), extraCharges: [charge(), charge({ status: "OnHold" }), charge({ status: "Removed" })] };
  const base = eventMoney([plain]);
  const withOpen = eventMoney([{ ...pending, bookingId: plain.bookingId }]);
  assert.deepEqual(withOpen, base, "open charges are not money");

  const approved = withApproved(booking(), charge());
  const m = eventMoney([approved]);
  assert.equal(m.packages, 30000, "the package total stays the package");
  assert.equal(m.extras, 2832);
  assert.equal(m.adjustment, 0);
  assert.equal(m.total, 32832);
  assert.equal(m.remaining, 14832);
  assert.equal(m.packages + m.serviceFee + m.extras + m.adjustment, m.total);
});

test("charges: an approved charge joins the event-day step; a Pending one must be answered first", () => {
  const dec = withApproved(booking({ vendorName: "Aachman Decorators" }), charge({ title: "Flower arch" }));
  const pho = { ...booking({ vendorName: "A-One Photography" }), extraCharges: [charge({ title: "Extra hour" })] };
  const plan = paymentPlan([dec, pho], T(18));
  const next = plan.next!;
  assert.equal(next.amount, 12000 + 2832 + 12000);
  assert.equal(next.extrasAmount, 2832);
  assert.equal(next.packageAmount, 24000);
  assert.equal(next.chargesToAnswer, 1, "the photographer's pending charge blocks the final payment");
  assert.equal(next.kind, "final");
  assert.equal(next.items.find((i) => i.extraChargeId)?.amount, 2832);
  reconciles(plan);
  assert.equal(plan.extras, 2832);

  const banner = eventDayBanner([dec, pho], T(18))!;
  assert.equal(banner.title, "Final payment is due");
  assert.equal(banner.description, `Approve or ask about 1 extra charge, then pay ${inr(26832)}.`);
  assert.equal(banner.action?.kind, "pay");

  const tasks = eventTasks([dec, pho], T(18));
  assert.equal(tasks.needsYou, 2, "the payment and the charge");
});

test("charges: paying an earlier instalment isn't blocked; on hold doesn't block either", () => {
  const b = { ...booking(), extraCharges: [charge()] };
  b.milestones = b.milestones.map((m) => (m.title === "Payment 2" ? { ...m, status: "Pending" as const, receivedDate: null } : m));
  b.totalReceived = 10000;
  const early = paymentPlan([b], T(10, 0, -14));
  assert.equal(early.next!.chargesToAnswer, 0, "Payment 2 doesn't settle the package");

  const held = { ...booking(), extraCharges: [charge({ status: "OnHold", heldAt: iso(T(15)), holdTicket: "GRV1" })] };
  const plan = paymentPlan([held], T(18));
  assert.equal(plan.next!.chargesToAnswer, 0);
  assert.equal(eventTasks([held], T(18)).waitingOnVendor, 1, "Eventory is on it");
});

test("charges: approved after the final payment on the day → an additional payment", () => {
  const paidFinal = booking();
  paidFinal.milestones = paidFinal.milestones.map((m) => ({ ...m, status: "Received" as const, receivedDate: m.receivedDate ?? iso(T(18)) }));
  paidFinal.totalReceived = 30000;
  const later = withApproved(paidFinal, charge({ title: "Extra live counter" }), "Pending", T(19));
  const plan = paymentPlan([later], T(19, 30));
  assert.equal(plan.next!.kind, "additional");
  assert.equal(plan.next!.amount, 2832);
  assert.equal(plan.next!.packageAmount, 0);
  reconciles(plan);
  const banner = eventDayBanner([later], T(19, 30))!;
  assert.equal(banner.title, "Additional payment due");
  assert.equal(banner.description, `${inr(2832)} for extra charges added after your final payment.`);
});

test("charges: approved the day after the event, before the final payment → one final bill, not two payments", () => {
  // The backend dates a late-approved charge's milestone "now" (the day after);
  // the package's final is still owed from the event day.
  const late = withApproved(booking(), charge({ title: "Dessert counter" }), "Pending", T(15, 11));
  const plan = paymentPlan([late], T(15, 12));
  const next = plan.next!;
  assert.equal(plan.steps.length, 3, "no fourth step for the charge");
  assert.equal(next.amount, 12000 + 2832);
  assert.equal(next.packageAmount, 12000);
  assert.equal(next.extrasAmount, 2832);
  assert.equal(next.kind, "final");
  assert.equal(next.remainingAfter, 0);
  assert.equal(next.amount, plan.remaining, "the final payment is everything that's left");
  reconciles(plan);

  // A pre-event instalment is never merged with a charge.
  const early = booking();
  early.milestones = early.milestones.map((m) => (m.title === "Payment 2" ? { ...m, status: "Pending" as const, receivedDate: null } : m));
  early.totalReceived = 10000;
  const p2 = paymentPlan([withApproved(early, charge(), "Pending", T(15, 11))], T(15, 12));
  assert.equal(p2.next!.extrasAmount, 0, "Payment 2 is paid on its own first");
  reconciles(p2);
});

test("charges: a waiting charge turns the banner's View into Review charge(s)", () => {
  const one = { ...booking(), extraCharges: [charge()] };
  assert.deepEqual(eventDayBanner([one], T(14, 30))!.action, { kind: "charges", label: "Review charge" });
  const two = { ...booking(), extraCharges: [charge(), charge()] };
  assert.deepEqual(eventDayBanner([two], T(14, 30))!.action, { kind: "charges", label: "Review charges" });
  const list = eventCharges([two, { ...booking(), status: "Cancelled", extraCharges: [charge()] }]);
  assert.equal(list.all.length, 2, "a cancelled booking's charges don't count");
  assert.equal(list.pending.length, 2);
});

test("charges: everything paid but a charge open → the paid banner says what's left", () => {
  const b = { ...booking(), checkedInAt: iso(T(12)), setupCompletedAt: iso(T(13)), teardownCompletedAt: iso(T(18)) };
  b.milestones = b.milestones.map((m) => ({ ...m, status: "Received" as const, receivedDate: m.receivedDate ?? iso(T(18)) }));
  b.totalReceived = 30000;
  const open = { ...b, extraCharges: [charge(), charge({ status: "OnHold" })] };
  const banner = eventDayBanner([open], T(20))!;
  assert.equal(banner.kind, "paid");
  assert.equal(banner.description, "1 extra charge to approve · a charge on hold. We’ll mark your event complete once these are closed.");
  assert.equal(banner.action?.kind, "charges");
});
