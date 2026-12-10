"use client";

import { useState } from "react";
import { Check, ChevronRight, Download, Info } from "lucide-react";
import type { BookingDetailView } from "../types";
import { type EDPaymentPlan, adjustmentLabel, dayMonth, inr } from "../utils/eventDay";
import Dialog, { CloseButton } from "./event-day/Dialog";

/** The payment stepper's node (Figma "PaymentStep"): paid = coral tick, next = coral ring, upcoming = grey ring. */
function StepNode({ state }: { state: "paid" | "next" | "upcoming" }) {
  if (state === "paid")
    return (
      <span className="grid size-5 place-items-center rounded-full bg-[#F0596F]">
        <Check className="h-3 w-3 text-white" strokeWidth={3} />
      </span>
    );
  if (state === "next")
    return (
      <span className="grid size-5 place-items-center rounded-full border-[1.43px] border-[#F0596F] bg-white">
        <span className="size-[7px] rounded-full bg-[#F0596F]" />
      </span>
    );
  return <span className="block size-5 rounded-full border-2 border-[#9F9FA9] bg-white" />;
}

// Same words as the checkout's "Your payments" card (YourPaymentsCard.tsx).
export const SERVICE_FEE_LABEL = "Service & security fee";
export const SERVICE_FEE_HINT =
  "A platform service & security fee. It varies by the vendor's size and track record, the package price, and how close to the event you book.";

/** One row of the booking summary. */
function SummaryRow({
  label,
  value,
  hint,
  tone = "default",
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "default" | "paid" | "total";
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className={`flex min-w-0 items-center gap-1 ${tone === "total" ? "font-medium text-[#3F3F47]" : "text-[#71717B]"}`}>
        <span className="truncate">{label}</span>
        {hint && (
          <span title={hint} aria-label={hint} className="shrink-0 cursor-help text-[#9F9FA9]">
            <Info className="h-3.5 w-3.5" strokeWidth={1.75} />
          </span>
        )}
      </dt>
      <dd className={`shrink-0 font-medium tabular-nums ${tone === "paid" ? "text-[#008236]" : tone === "total" ? "text-[#030303]" : "text-[#3F3F47]"}`}>
        {value}
      </dd>
    </div>
  );
}

/**
 * The right column (Figma "Right column"): booking summary with every
 * payment so far, the event's one payment plan with the next payment and
 * its CTA, and the cancellation policy.
 */
export default function RightColumn({
  view,
  plan,
  onPay,
  paying,
  payError,
  onInvoice,
  invoiceBusy,
  stacked = false,
}: {
  view: BookingDetailView;
  plan: EDPaymentPlan;
  /** Opens "Review and pay" for plan.next. */
  onPay: () => void;
  paying: boolean;
  payError: string | null;
  /** Downloads one booking's invoice (one vendor's). */
  onInvoice: (reference: string) => void;
  /** The booking ref whose invoice is being prepared. */
  invoiceBusy: string | null;
  /**
   * Phone/tablet (Figma 4409:136908): the same three parts as three cards —
   * Payments first, then "Price breakdown" (the summary, led by the
   * remaining balance), then the cancellation policy.
   */
  stacked?: boolean;
}) {
  const [sheet, setSheet] = useState(false);
  const { steps, next, nextIndex } = plan;
  const paidSteps = steps.filter((s) => s.paid > 0);
  const allPaid = steps.length > 0 && !next;
  const position = allPaid ? `${steps.length} of ${steps.length} paid` : nextIndex >= 0 ? `Payment ${nextIndex + 1} of ${steps.length}` : "";
  // The track runs centre-of-first to centre-of-last; progress reaches the next (or last paid) node.
  const reached = allPaid ? steps.length - 1 : Math.max(0, nextIndex);
  const fraction = steps.length > 1 ? reached / (steps.length - 1) : 0;
  const policy = view.cancellationPolicy;
  // Bookings that went ahead and have a payment on them; the backend has no
  // invoice for a declined/cancelled vendor or one nothing was paid to yet.
  const invoiceRefs = view.eventBookings.filter(
    (b) => (b.status === "Confirmed" || b.status === "Completed") && b.totalReceived > 0
  );

  const summary = (
    <section aria-label={stacked ? "Price breakdown" : "Booking summary"} className={`flex w-full flex-col gap-4 ${stacked ? "p-5" : "px-4 py-5"}`}>
      {stacked && (
        <>
          <h3 className="text-[16px] font-semibold leading-6 text-[#3F3F47]">Price breakdown</h3>
          <div className="flex flex-col gap-1 text-[#030303]">
            <span className="text-[16px] font-medium">Remaining balance</span>
            <span className="text-[32px] font-semibold leading-10 tabular-nums">{inr(plan.remaining)}</span>
          </div>
          <span aria-hidden className="h-px w-full bg-[#E4E4E7]" />
        </>
      )}
      <div className="flex flex-col gap-3">
        <h3 className={`font-semibold leading-6 text-[#3F3F47] ${stacked ? "text-[14px]" : "text-[16px]"}`}>Booking summary</h3>
        {/* Reads top to bottom as a sum: packages + fee ± round-off = total, less every payment = remaining. */}
        <dl className="flex flex-col gap-3 text-[14px]">
          <SummaryRow label="Packages total" value={inr(plan.packages)} />
          {plan.extras > 0 && <SummaryRow label="Extra charges" hint="Approved on your event day, GST included" value={inr(plan.extras)} />}
          {plan.serviceFee > 0 && <SummaryRow label={SERVICE_FEE_LABEL} hint={SERVICE_FEE_HINT} value={inr(plan.serviceFee)} />}
          {plan.adjustment !== 0 && (
            <SummaryRow
              label={adjustmentLabel(plan.adjustment)}
              value={`${plan.adjustment > 0 ? "+" : "–"} ${inr(Math.abs(plan.adjustment))}`}
            />
          )}
          {(plan.serviceFee > 0 || plan.adjustment !== 0 || plan.extras > 0) && <SummaryRow label="Total" tone="total" value={inr(plan.total)} />}
          {plan.paidAtBooking > 0 && <SummaryRow label="Paid at booking" tone="paid" value={`– ${inr(plan.paidAtBooking)}`} />}
          {paidSteps.map((s, i) => (
            <SummaryRow key={`${s.label}-${i}`} label={s.title} tone="paid" value={`– ${inr(s.paid)}`} />
          ))}
        </dl>
      </div>
      {!stacked && (
        <>
          <span aria-hidden className="h-px w-full bg-[#E6E6E6]" />
          <div className="flex items-center justify-between text-[16px] text-[#030303]">
            <span className="font-medium">Remaining</span>
            <span className="font-semibold tabular-nums">{inr(plan.remaining)}</span>
          </div>
        </>
      )}
      {invoiceRefs.length <= 1 ? (
        <button
          type="button"
          onClick={() => onInvoice(invoiceRefs[0]?.bookingId ?? view.reference)}
          disabled={invoiceBusy !== null}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-[#F4F4F5] px-3 py-2 text-[14px] font-medium leading-5 text-[#3F3F47] transition-colors hover:bg-[#EBEBEC] disabled:opacity-60"
        >
          {invoiceBusy ? "Preparing…" : "Download invoice"}
          <Download className="h-4 w-4" strokeWidth={1.75} />
        </button>
      ) : (
        // Each vendor bills separately, so a multi-vendor event has one invoice per vendor.
        <div className="flex flex-col gap-2">
          <span className="text-[14px] font-medium leading-5 text-[#3F3F47]">Invoices</span>
          {invoiceRefs.map((b) => (
            <button
              key={b.bookingId}
              type="button"
              onClick={() => onInvoice(b.bookingId)}
              disabled={invoiceBusy !== null}
              className="flex w-full items-center justify-between gap-2 rounded-full bg-[#F4F4F5] px-4 py-2 text-[14px] font-medium leading-5 text-[#3F3F47] transition-colors hover:bg-[#EBEBEC] disabled:opacity-60"
            >
              {/* By package: always distinct, even when one vendor has two bookings. */}
              <span className="truncate">{invoiceBusy === b.bookingId ? "Preparing…" : b.packageName}</span>
              <Download className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            </button>
          ))}
        </div>
      )}
    </section>
  );

  const payments = (
    <section aria-labelledby="payments-title" className={`flex w-full flex-col gap-[18px] ${stacked ? "p-4" : "p-5"}`}>
      <div className="flex items-center justify-between">
        <h3 id="payments-title" className="text-[16px] font-semibold leading-6 text-[#030303]">
          Payments
        </h3>
        <span className="text-[12px] leading-[18px] text-[#71717B]">{steps.length ? position : "Plan not open"}</span>
      </div>

      {steps.length === 0 ? (
        <p className="text-[14px] leading-5 text-[#3F3F47]">
          Your payment plan opens once every package is locked in. Nothing is due right now.
        </p>
      ) : (
        <>
          <ol className="relative flex items-start" aria-label="Payment plan">
            {steps.length > 1 && (
              <>
                <span
                  aria-hidden
                  className="absolute top-[9px] h-0.5 rounded-full bg-[#E4E4E7]"
                  style={{ left: `calc(100% / ${steps.length * 2})`, right: `calc(100% / ${steps.length * 2})` }}
                />
                <span
                  aria-hidden
                  className="absolute top-[9px] h-0.5 rounded-full bg-[#F0596F]"
                  style={{
                    left: `calc(100% / ${steps.length * 2})`,
                    width: `calc((100% - 100% / ${steps.length}) * ${fraction.toFixed(4)})`,
                  }}
                />
              </>
            )}
            {steps.map((s, i) => (
              <li key={`${s.label}-${i}`} className="relative flex min-w-0 flex-1 flex-col items-center gap-1.5" aria-label={`${s.label}: ${s.state}`}>
                <StepNode state={s.state} />
                <span className={`text-center text-[12px] leading-[18px] ${s.state === "next" ? "font-semibold text-[#030303]" : "text-[#71717B]"}`}>
                  {s.label}
                </span>
              </li>
            ))}
          </ol>

          {next ? (
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="flex flex-col gap-1.5">
                <p className="text-[12px] leading-[18px] text-[#71717B]">{next.kind === "additional" ? "Additional payment" : next.kind === "final" ? "Final payment" : "Next payment"}</p>
                <p className="text-[24px] font-bold leading-8 tabular-nums text-[#030303]">{inr(next.amount)}</p>
                <p className={`text-[14px] font-semibold leading-5 ${next.overdue ? "text-[#C81E0D]" : "text-[#3F3F47]"}`}>{next.dueLabel}</p>
              </div>
              <button
                type="button"
                onClick={onPay}
                disabled={!next.payable || paying}
                className="rounded-full bg-brand-primary px-6 py-2.5 text-[16px] font-semibold leading-6 text-white transition-colors hover:bg-[#E14E64] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {paying ? "Opening…" : "Review and Pay"}
              </button>
            </div>
          ) : (
            <div>
              <p className="text-[24px] font-bold leading-8 tabular-nums">{inr(plan.received)}</p>
              <p className="text-[14px] font-semibold leading-5 text-[#008236]">All payments complete</p>
            </div>
          )}
          {next && next.payable && next.chargesToAnswer > 0 && (
            <p className="-mt-2 text-[12px] leading-[18px] text-[#BB4D00]">
              Approve or ask about {next.chargesToAnswer} extra {next.chargesToAnswer === 1 ? "charge" : "charges"} before you pay.
            </p>
          )}
          {next && !next.payable && next.blockedReason && (
            <p className="-mt-2 text-[12px] leading-[18px] text-[#71717B]">{next.blockedReason}</p>
          )}
          {payError && (
            <p role="alert" className="-mt-2 text-[12px] leading-4 text-[#C81E0D]">
              {payError}
            </p>
          )}
          <div className={stacked ? "border-t border-[#E4E4E7] pt-4" : undefined}>
            <button
              type="button"
              onClick={() => setSheet(true)}
              className="flex items-center gap-0.5 self-start text-[14px] font-medium leading-5 text-[#3F3F47] hover:underline"
            >
              View full timeline
              <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
        </>
      )}
    </section>
  );

  const cancellation = (
    <section aria-label="Cancellation policy" className="flex w-full flex-col gap-2.5 px-4 pb-4 pt-4">
      <h3 className="text-[16px] font-semibold tracking-[-0.16px] text-[#101014]">Cancellation Policy</h3>
      {policy.title || policy.text ? (
        <div className="text-[14px] leading-5">
          {policy.title && <p className="font-semibold text-[#3F3F47]">{policy.title}</p>}
          {policy.text && <p className="line-clamp-4 text-[#6B6B75]">{policy.text}</p>}
        </div>
      ) : (
        <p className="text-[14px] leading-5 text-[#6B6B75]">This vendor hasn&apos;t published a cancellation policy yet.</p>
      )}
      {policy.fileUrl && (
        <a href={policy.fileUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-[14px] font-semibold leading-5 text-[#030303] hover:underline">
          Read full policy <span aria-hidden className="text-[20px] font-normal leading-[29px] text-[#6B6B75]">›</span>
        </a>
      )}
    </section>
  );

  const paymentsSheet = sheet && <PaymentsSheet plan={plan} onClose={() => setSheet(false)} />;
  const card = "w-full overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white";

  if (stacked) {
    return (
      <>
        <div id="booking-payments" className={`scroll-mt-24 ${card}`}>
          {payments}
        </div>
        <div className={card}>{summary}</div>
        <div className={card}>{cancellation}</div>
        {paymentsSheet}
      </>
    );
  }

  return (
    <aside id="booking-payments" aria-label="Payments and policy" className="flex w-full scroll-mt-24 flex-col items-center gap-2 overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white lg:sticky lg:top-24 lg:w-[360px]">
      {summary}
      <span aria-hidden className="h-px w-[calc(100%-32px)] bg-[#E4E4E7]" />
      {payments}
      <span aria-hidden className="h-px w-[calc(100%-32px)] bg-[#E4E4E7]" />
      {cancellation}
      {paymentsSheet}
    </aside>
  );
}

/** "All payments" (Figma "Timeline Sheet · Due next"): a vertical rail of paid / next / upcoming. */
function PaymentsSheet({ plan, onClose }: { plan: EDPaymentPlan; onClose: () => void }) {
  return (
    <Dialog onClose={onClose} labelledBy="all-payments-title" variant="sheet" width={440}>
      <header className="flex h-[90px] shrink-0 items-start justify-between px-5 pt-5">
        <div>
          <h2 id="all-payments-title" className="text-[20px] font-semibold leading-7 text-[#030303]">
            All payments
          </h2>
          <p className="mt-0.5 text-[14px] leading-5 text-[#71717B]">
            {plan.steps.length} {plan.steps.length === 1 ? "payment" : "payments"} · {inr(plan.total)} total
          </p>
        </div>
        <CloseButton onClose={onClose} size={44} />
      </header>
      <ol className="min-h-0 flex-1 overflow-y-auto px-5 py-2">
        {plan.paidAtBooking > 0 && (
          <li className="relative flex min-h-[60px] gap-4">
            <span className="relative w-5 shrink-0">
              <span className="absolute left-0 top-0.5">
                <StepNode state="paid" />
              </span>
              <span aria-hidden className="absolute bottom-0 left-[9px] top-6 w-0.5 rounded-sm bg-[#F0596F]" />
            </span>
            <div className="min-w-0 flex-1 pb-4">
              <p className="text-[16px] font-semibold leading-6 text-[#030303]">Paid at booking</p>
              <p className="text-[14px] leading-5 text-[#71717B]">Token to lock your date</p>
            </div>
            <p className="text-[16px] font-semibold leading-6 tabular-nums text-[#030303]">{inr(plan.paidAtBooking)}</p>
          </li>
        )}
        {plan.steps.map((s, i) => (
          <li key={`${s.label}-${i}`} className="relative flex min-h-[60px] gap-4">
            <span className="relative w-5 shrink-0">
              <span className="absolute left-0 top-0.5">
                <StepNode state={s.state} />
              </span>
              {i < plan.steps.length - 1 && (
                <span aria-hidden className={`absolute bottom-0 left-[9px] top-6 w-0.5 rounded-sm ${s.state === "paid" ? "bg-[#F0596F]" : "bg-[#E4E4E7]"}`} />
              )}
            </span>
            <div className="min-w-0 flex-1 pb-4">
              <p className={`text-[16px] font-semibold leading-6 ${s.state === "upcoming" ? "text-[#71717B]" : "text-[#030303]"}`}>
                {s.state === "next" ? `Next payment: ${s.label}` : s.title}
              </p>
              <p className="text-[14px] leading-5 text-[#71717B]">
                {s.state === "paid"
                  ? `Paid ${s.paidOn ? dayMonth(s.paidOn) : s.label}`
                  : s.overdue
                    ? `Overdue since ${s.label}`
                    : s.day == null
                      ? "Not scheduled yet"
                      : `Due ${s.label}`}
                {` · Payment ${i + 1} of ${plan.steps.length}`}
              </p>
            </div>
            <p className={`text-[16px] font-semibold leading-6 tabular-nums ${s.state === "upcoming" ? "text-[#71717B]" : "text-[#030303]"}`}>
              {inr(s.state === "paid" ? s.paid : s.total - s.paid)}
            </p>
          </li>
        ))}
      </ol>
    </Dialog>
  );
}
