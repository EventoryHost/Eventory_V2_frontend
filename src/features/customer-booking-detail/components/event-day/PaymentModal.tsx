"use client";

import { useState } from "react";
import { ChevronDown, CircleCheck, Info } from "lucide-react";
import type { EDBooking, EDChargeRef, EDPaymentPlan } from "../../utils/eventDay";
import { dayMonth, eventCharges, inr } from "../../utils/eventDay";
import Dialog, { CloseButton } from "./Dialog";
import { ChargeRow } from "./ExtraCharges";

function Toggle({
  open,
  onToggle,
  icon,
  title,
  subtitle,
  amount,
  controls,
}: {
  open: boolean;
  onToggle: () => void;
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  amount?: string;
  controls: string;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      aria-controls={controls}
      className="flex w-full items-center justify-between gap-3 py-3 pl-2 text-left"
    >
      <span className="flex min-w-0 items-center gap-1.5">
        {icon}
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="text-[14px] font-semibold leading-5 text-[#030303]">{title}</span>
          <span className="text-[12px] leading-[18px] text-[#3F3F47]">{subtitle}</span>
        </span>
      </span>
      <span className="flex shrink-0 items-center gap-4">
        {amount && <span className="text-[20px] font-bold leading-7 tabular-nums text-[#030303]">{amount}</span>}
        <span className="grid size-7 place-items-center rounded-full bg-[#F4F4F5]">
          <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`} strokeWidth={2} />
        </span>
      </span>
    </button>
  );
}

/**
 * "Review and pay" (Figma "Modal · Final payment"): what this one payment
 * covers — the packages' balance vendor by vendor, then the event-day extra
 * charges — what's already been paid, and a single Pay for all of it — one
 * Cashfree order across the event's bookings.
 *
 * Only approved charges are in the amount. A charge still waiting for the
 * customer is answered right here (Approve / Ask), and while one waits the
 * final payment can't be made (the backend refuses it: CHARGES_PENDING).
 */
export default function PaymentModal({
  plan,
  bookings,
  eventTitle,
  now,
  onClose,
  onPay,
  paying,
  error,
  onOpenCharge,
  onApproveCharge,
  onAskCharge,
  chargeBusyId,
}: {
  plan: EDPaymentPlan;
  bookings: EDBooking[];
  eventTitle: string;
  now: number;
  onClose: () => void;
  onPay: () => void;
  paying: boolean;
  error: string | null;
  onOpenCharge: (item: EDChargeRef) => void;
  onApproveCharge: (item: EDChargeRef) => void;
  onAskCharge: (item: EDChargeRef) => void;
  chargeBusyId: string | null;
}) {
  const next = plan.next!;
  const [paidOpen, setPaidOpen] = useState(false);
  const [dueOpen, setDueOpen] = useState(true);
  const paidSteps = plan.steps.filter((s) => s.paid > 0);
  const paidCount = paidSteps.length + (plan.paidAtBooking > 0 ? 1 : 0);
  const settlesAll = next.isFinal && next.remainingAfter <= 0;
  const byRef = new Map(bookings.map((b) => [b.bookingId, b]));
  const kind = next.kind === "additional" ? "Additional payment" : next.kind === "final" ? "Final payment" : "Next payment";
  const step = plan.steps[plan.nextIndex];

  const packageItems = next.items.filter((item) => !item.extraChargeId);
  // The charges worth seeing here: everything but withdrawn ones and the
  // ones already paid with an earlier payment.
  const charges = eventCharges(bookings).all.filter((c) => c.charge.status !== "Withdrawn" && !c.charge.paid);
  const [chargesOpen, setChargesOpen] = useState(next.chargesToAnswer > 0 || packageItems.length === 0);
  const toAnswer = next.chargesToAnswer;
  const blocked = toAnswer > 0;
  const showCharges = charges.length > 0 || next.extrasAmount > 0;

  const subtitle =
    next.kind === "additional"
      ? "Extra charges from your event day"
      : next.extrasAmount > 0 && next.packageAmount > 0
        ? `${inr(next.packageAmount)} package balance + ${inr(next.extrasAmount)} extra charges`
        : settlesAll
          ? "Package balance — this settles everything that’s left."
          : `${step.title} · ${next.dueLabel}`;

  return (
    <Dialog onClose={onClose} labelledBy="pay-amount" width={600}>
      <header className="flex shrink-0 flex-col gap-1 border-b border-[#E4E4E7] px-6 pb-4 pt-3">
        <div className="flex items-center justify-between">
          <p className="truncate text-[12px] leading-[18px] text-[#3F3F47]">
            {kind} · {eventTitle}
          </p>
          <CloseButton onClose={onClose} size={32} />
        </div>
        <h2 id="pay-amount" className="text-[32px] font-bold leading-10 tracking-[-0.5px] tabular-nums text-[#030303]">
          {inr(next.amount)}
        </h2>
        <p className="text-[14px] leading-5 text-[#3F3F47]">{subtitle}</p>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-6">
        {paidCount > 0 && (
          <div className="flex flex-col">
            <Toggle
              open={paidOpen}
              onToggle={() => setPaidOpen((v) => !v)}
              controls="pay-paid-list"
              icon={<CircleCheck className="h-6 w-6 shrink-0 fill-[#00A63E] text-white" strokeWidth={2} />}
              title={`Already paid · ${inr(plan.received)}`}
              subtitle={`${paidCount} ${paidCount === 1 ? "payment" : "payments"} towards your ${inr(plan.total)} total`}
            />
            {paidOpen && (
              <ul id="pay-paid-list" className="mb-3 ml-2 flex flex-col gap-2 rounded-xl bg-[#FAFAFA] p-3">
                {plan.paidAtBooking > 0 && (
                  <li className="flex items-center justify-between gap-3 text-[14px] leading-5">
                    <span className="text-[#3F3F47]">Paid at booking</span>
                    <b className="font-semibold tabular-nums">{inr(plan.paidAtBooking)}</b>
                  </li>
                )}
                {paidSteps.map((s) => (
                  <li key={s.label + s.title} className="flex items-center justify-between gap-3 text-[14px] leading-5">
                    <span className="text-[#3F3F47]">
                      {s.title}
                      <small className="ml-1.5 text-[12px] text-[#71717B]">{s.paidOn ? `Paid ${dayMonth(s.paidOn)}` : s.label}</small>
                    </span>
                    <b className="font-semibold tabular-nums">{inr(s.paid)}</b>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {packageItems.length > 0 && (
          <div className={`flex flex-col ${paidCount ? "border-t border-[#E4E4E7]" : ""}`}>
            <Toggle
              open={dueOpen}
              onToggle={() => setDueOpen((v) => !v)}
              controls="pay-due-list"
              icon={<Info className="h-6 w-6 shrink-0 fill-[#E17100] text-white" strokeWidth={2} />}
              title={next.isFinal ? "Package balance still due" : step.title}
              subtitle={`${packageItems.length} ${packageItems.length === 1 ? "payment" : "payments"} across your vendors · ${next.dueLabel}`}
              amount={inr(next.packageAmount)}
            />
            {dueOpen && (
              <ul id="pay-due-list" className="flex flex-col">
                {packageItems.map((item, i) => {
                  const b = byRef.get(item.ref);
                  return (
                    <li key={item.ref + item.milestoneId} className={`flex items-start justify-between gap-4 py-4 pl-2 ${i ? "border-t border-[#E4E4E7]" : ""}`}>
                      <div className="min-w-0">
                        <p className="text-[14px] font-semibold leading-5 text-[#030303]">{b?.packageName ?? "Package"}</p>
                        <p className="text-[12px] font-medium leading-[18px] text-[#3F3F47]">
                          {b?.vendorName ?? "Vendor"} · {item.title}
                        </p>
                      </div>
                      <p className="shrink-0 text-[14px] font-semibold leading-5 tabular-nums text-[#030303]">{inr(item.amount)}</p>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}

        {showCharges && (
          <div className={`flex flex-col ${paidCount || packageItems.length ? "border-t border-[#E4E4E7]" : ""}`}>
            <Toggle
              open={chargesOpen}
              onToggle={() => setChargesOpen((v) => !v)}
              controls="pay-charges-list"
              icon={
                <Info className={`h-6 w-6 shrink-0 text-white ${blocked ? "fill-[#E17100]" : "fill-[#9F9FA9]"}`} strokeWidth={2} />
              }
              title="Extra Requests"
              subtitle={
                blocked
                  ? `${toAnswer} ${toAnswer === 1 ? "charge needs" : "charges need"} your answer`
                  : `${charges.length} ${charges.length === 1 ? "item" : "items"} added at the venue`
              }
              amount={inr(next.extrasAmount)}
            />
            {chargesOpen && (
              <div id="pay-charges-list" className="pl-2">
                <p className="text-[12px] leading-[18px] text-[#3F3F47]">
                  Things you asked vendors to add at the venue. These are not your package prices.
                </p>
                <ul>
                  {charges.map((item) => (
                    <ChargeRow
                      key={item.charge._id}
                      item={item}
                      booking={byRef.get(item.ref)}
                      now={now}
                      onOpen={() => onOpenCharge(item)}
                      onApprove={() => onApproveCharge(item)}
                      onAsk={() => onAskCharge(item)}
                      busy={chargeBusyId === item.charge._id}
                    />
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        <dl className="mt-2 flex flex-col gap-2 rounded-xl bg-[#FAFAFA] p-3 text-[14px] leading-5">
          <div className="flex justify-between gap-3">
            <dt className="text-[#3F3F47]">Paying now</dt>
            <dd className="font-semibold tabular-nums text-[#030303]">{inr(next.amount)}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-[#71717B]">Still to pay after this</dt>
            <dd className="font-medium tabular-nums text-[#3F3F47]">{inr(next.remainingAfter)}</dd>
          </div>
        </dl>
      </div>

      <footer className="flex shrink-0 flex-col gap-3 border-t border-[#E4E4E7] px-6 pb-5 pt-4">
        {error && (
          <p role="alert" className="text-center text-[12px] leading-[18px] text-[#C81E0D]">
            {error}
          </p>
        )}
        {blocked && (
          <p className="flex items-center gap-1.5 text-[12px] leading-[18px] text-[#3F3F47]">
            <Info className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
            Approve or ask about {toAnswer} {toAnswer === 1 ? "charge" : "charges"} above to continue.
          </p>
        )}
        <button
          type="button"
          onClick={onPay}
          disabled={paying || !next.payable || blocked}
          className="w-full rounded-full bg-brand-primary px-7 py-3 text-[16px] font-semibold leading-6 text-white transition-colors hover:bg-[#E14E64] disabled:cursor-not-allowed disabled:bg-[#F4F4F5] disabled:text-[#9F9FA9]"
        >
          {paying ? "Opening secure payment…" : `Pay ${inr(next.amount)}`}
        </button>
        <p className="text-center text-[12px] leading-[18px] text-[#3F3F47]">
          {next.payable ? "A receipt is added to your booking right after you pay." : next.blockedReason}
        </p>
      </footer>
    </Dialog>
  );
}
