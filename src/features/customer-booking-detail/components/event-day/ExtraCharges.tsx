"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, CircleCheck, CircleMinus, Clock3, FileText, ImageIcon, Pause } from "lucide-react";
import { type EDBooking, type EDChargeRef, type EDExtraCharge, clock, dayMonth, inr, istMidnight } from "../../utils/eventDay";
import { vendorTypeLabel } from "../../utils/vendorTypes";
import Dialog, { CloseButton } from "./Dialog";
import { PhotoViewer } from "./VendorCard";
import VendorPhoto from "./VendorPhoto";

/**
 * Event-day extra charges on the customer's side (Figma "Charge · …" states
 * 1–8 and the "Extra Requests" rows of "Modal · Final payment"; prototype
 * chargeReview / crow / chargesList).
 *
 * The figure shown is always the charge's TOTAL — GST included — because
 * that is exactly what approving it adds to the payment. The vendor's pre-GST
 * price and the GST are spelt out under it.
 */

const when = (iso: string | null | undefined, now: number) => {
  if (!iso) return "";
  const ms = new Date(iso).getTime();
  return istMidnight(ms) === istMidnight(now) ? clock(ms) : `${dayMonth(ms)}, ${clock(ms)}`;
};

/** What the page does with a charge, handed down to wherever charges are listed. */
export interface ChargeActions {
  onOpen: (item: EDChargeRef) => void;
  onApprove: (item: EDChargeRef) => void;
  onAsk: (item: EDChargeRef) => void;
  /** The charge being approved right now. */
  busyId: string | null;
}

/** "₹2,400 + ₹432 GST" / "GST included" / nothing. */
export function chargeTaxLine(charge: EDExtraCharge) {
  if (charge.tax > 0) return `${inr(charge.amount)} + ${inr(charge.tax)} GST`;
  if (charge.taxIncluded) return "GST included";
  return null;
}

/** Statuses that no longer cost anything: shown struck through. */
const notCharged = (c: EDExtraCharge) => c.status === "OnHold" || c.status === "Removed" || c.status === "Withdrawn";

/** The one-line status under a charge (Figma row status). */
function StatusLine({ charge, now }: { charge: EDExtraCharge; now: number }) {
  switch (charge.status) {
    case "Pending":
      return (
        <p className="flex items-center gap-1.5 text-[12px] font-medium leading-[18px] text-[#BB4D00]">
          <Clock3 className="h-3.5 w-3.5" strokeWidth={2} /> Needs your approval
        </p>
      );
    case "Approved":
      return (
        <p className="flex items-center gap-1.5 text-[12px] font-medium leading-[18px] text-[#008236]">
          <CircleCheck className="h-3.5 w-3.5 fill-[#00A63E] text-white" strokeWidth={2.5} />
          {charge.paid
            ? "Paid"
            : charge.decidedBy === "Admin"
              ? `Approved with Eventory at ${when(charge.decidedAt, now)}`
              : `You approved at ${when(charge.decidedAt, now)}`}
        </p>
      );
    case "OnHold":
      return (
        <p className="flex items-center gap-1.5 text-[12px] font-medium leading-[18px] text-[#BB4D00]">
          <Pause className="h-3.5 w-3.5" strokeWidth={2.5} /> On hold while we check
        </p>
      );
    case "Removed":
      return (
        <p className="flex items-center gap-1.5 text-[12px] font-medium leading-[18px] text-[#71717B]">
          <CircleMinus className="h-3.5 w-3.5" strokeWidth={2} /> Removed after review
        </p>
      );
    default:
      return (
        <p className="flex items-center gap-1.5 text-[12px] font-medium leading-[18px] text-[#71717B]">
          <CircleMinus className="h-3.5 w-3.5" strokeWidth={2} /> Withdrawn by the vendor
        </p>
      );
  }
}

function Thumb({ charge, size, onClick, label }: { charge: EDExtraCharge; size: number; onClick: () => void; label: string }) {
  const photo = charge.proofPhotos[0];
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      style={{ width: size, height: size }}
      className="grid shrink-0 place-items-center overflow-hidden rounded-lg bg-[#F4F4F5] text-[#9F9FA9]"
    >
      {photo ? <VendorPhoto src={photo} className="size-full" /> : <ImageIcon className="h-6 w-6" strokeWidth={1.5} />}
    </button>
  );
}

/**
 * One charge in a list (Figma "Extra Requests" row): proof, title · vendor ·
 * time, reason, status, and — while it waits — Approve / Ask about this
 * charge right there.
 */
export function ChargeRow({
  item,
  booking,
  now,
  onOpen,
  onApprove,
  onAsk,
  busy,
}: {
  item: EDChargeRef;
  booking: EDBooking | undefined;
  now: number;
  onOpen: () => void;
  onApprove: () => void;
  onAsk: () => void;
  /** This charge is being approved. */
  busy: boolean;
}) {
  const { charge } = item;
  return (
    <li className="flex gap-4 border-t border-[#E4E4E7] py-4 first:border-t-0">
      <Thumb charge={charge} size={100} onClick={onOpen} label={`See proof for ${charge.title}`} />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex items-start justify-between gap-3">
          <p className="min-w-0 text-[14px] leading-5">
            <b className="font-semibold text-[#030303]">{charge.title}</b>
            <span className="text-[12px] text-[#71717B]">
              {" "}
              · {vendorTypeLabel(booking?.vendorType)} · {when(charge.raisedAt, now)}
            </span>
          </p>
          <p className={`shrink-0 text-[14px] font-semibold tabular-nums ${notCharged(charge) ? "text-[#9F9FA9] line-through" : "text-[#030303]"}`}>
            {inr(charge.total)}
          </p>
        </div>
        {charge.reason && <p className="text-[12px] leading-[18px] text-[#3F3F47]">{charge.reason}</p>}
        <StatusLine charge={charge} now={now} />
        {charge.status === "Pending" ? (
          <div className="mt-1 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onApprove}
              disabled={busy}
              className="rounded-full bg-brand-primary px-3 py-1.5 text-[12px] font-semibold leading-[18px] text-white transition-colors hover:bg-[#E14E64] disabled:opacity-60"
            >
              {busy ? "Approving…" : "Approve"}
            </button>
            <button
              type="button"
              onClick={onAsk}
              disabled={busy}
              className="rounded-full px-3 py-1.5 text-[12px] font-semibold leading-[18px] text-[#030303] shadow-[inset_0_0_0_1px_#030303] disabled:opacity-60"
            >
              Ask about this charge
            </button>
          </div>
        ) : (
          <button type="button" onClick={onOpen} className="mt-0.5 flex w-fit items-center gap-0.5 text-[12px] font-semibold leading-[18px] text-[#030303]">
            {charge.proofPhotos.length ? "See proof" : "See details"} <ChevronRight className="h-3.5 w-3.5" strokeWidth={2} />
          </button>
        )}
      </div>
    </li>
  );
}

/** The decision slot once the charge is decided (Figma states 4–6). */
function DecisionResult({ charge, now }: { charge: EDExtraCharge; now: number }) {
  const box = "flex items-center gap-3 rounded-xl bg-[#F4F4F5] px-4 py-3.5";
  if (charge.status === "Approved") {
    return (
      <div className={box}>
        <CircleCheck className="h-6 w-6 shrink-0 fill-[#00A63E] text-white" strokeWidth={2.5} />
        <div>
          <p className="text-[14px] font-semibold leading-5">{charge.decidedBy === "Admin" ? "Approved with Eventory" : "You approved this"}</p>
          <p className="text-[12px] leading-[18px] text-[#3F3F47]">
            {when(charge.decidedAt, now)} · {charge.paid ? "Paid" : "Added to your payment"}
          </p>
        </div>
      </div>
    );
  }
  if (charge.status === "OnHold") {
    return (
      <div className={box}>
        <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#BB4D00] text-white">
          <Pause className="h-3 w-3" strokeWidth={3} />
        </span>
        <div>
          <p className="text-[14px] font-semibold leading-5">On hold while we check</p>
          <p className="text-[12px] leading-[18px] text-[#3F3F47]">
            Not part of what you pay now{charge.holdTicket ? ` · Ref ${charge.holdTicket}` : ""}
          </p>
        </div>
      </div>
    );
  }
  return (
    <div className={box}>
      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#9F9FA9] text-white">
        <CircleMinus className="h-4 w-4" strokeWidth={2.5} />
      </span>
      <div>
        <p className="text-[14px] font-semibold leading-5">{charge.status === "Removed" ? "Removed after review" : "Withdrawn by the vendor"}</p>
        <p className="text-[12px] leading-[18px] text-[#3F3F47]">You won’t pay this</p>
      </div>
    </div>
  );
}

function Choice({
  checked,
  title,
  sub,
  onPick,
}: {
  checked: boolean;
  title: string;
  sub: string;
  onPick: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      onClick={onPick}
      className={`flex w-full items-center justify-between gap-3 rounded-xl px-4 py-3.5 text-left transition-colors ${
        checked ? "bg-[#F4F4F5] shadow-[inset_0_0_0_1.5px_#030303]" : "bg-white shadow-[inset_0_0_0_1px_#9F9FA9]"
      }`}
    >
      <span>
        <span className="block text-[14px] font-semibold leading-5">{title}</span>
        <span className="block text-[12px] leading-[18px] text-[#3F3F47]">{sub}</span>
      </span>
      <span
        aria-hidden
        className={`grid size-5 shrink-0 place-items-center rounded-full ${checked ? "bg-[#030303]" : "border-[1.5px] border-[#9F9FA9]"}`}
      >
        {checked && <span className="size-2 rounded-full bg-white" />}
      </span>
    </button>
  );
}

/**
 * One charge, full size (Figma "Charge · Needs your OK" … "Opened from Final
 * payment"): the vendor's proof, the amount, the reason, and the customer's
 * decision. Nothing is approved by accident — the button stays grey until
 * they choose.
 */
export function ExtraChargeModal({
  item,
  booking,
  now,
  addsTo,
  onClose,
  onBack,
  onApprove,
  onAsk,
  busy,
  error,
}: {
  item: EDChargeRef;
  booking: EDBooking | undefined;
  now: number;
  /** Where approving puts it: "to my final payment" / "as an extra payment". */
  addsTo: string;
  onClose: () => void;
  /** Opened from the payment: a back arrow returns there. */
  onBack?: () => void;
  onApprove: () => void;
  onAsk: () => void;
  busy: boolean;
  error: string | null;
}) {
  const { charge } = item;
  const [pick, setPick] = useState<"ok" | "ask" | null>(null);
  const [viewer, setViewer] = useState<number | null>(null);
  const kind = vendorTypeLabel(booking?.vendorType);
  const photos = charge.proofPhotos;
  const tax = chargeTaxLine(charge);
  const pending = charge.status === "Pending";

  return (
    <Dialog onClose={onClose} labelledBy="charge-title" width={780}>
      <header className="flex shrink-0 items-start justify-between gap-3 pb-4 pl-4 pr-4 pt-5 sm:pl-6">
        <div className="flex min-w-0 items-start gap-2">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to your payment"
              className="-ml-1 grid size-8 shrink-0 place-items-center rounded-full hover:bg-[#F4F4F5]"
            >
              <ChevronLeft className="h-5 w-5" strokeWidth={2} />
            </button>
          )}
          <div className="min-w-0">
            <h2 id="charge-title" className="text-[16px] font-semibold leading-6">
              {charge.title}
            </h2>
            <p className="text-[12px] leading-[18px] text-[#3F3F47]">
              {kind} · {booking?.packageName ?? "Package"}
            </p>
          </div>
        </div>
        <CloseButton onClose={onClose} size={32} />
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-6 sm:px-6">
        <div className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
          {photos.length ? (
            <button
              type="button"
              onClick={() => setViewer(0)}
              aria-label="See the proof photo"
              className="relative aspect-[3/2] w-full self-start overflow-hidden rounded-xl bg-[#F4F4F5]"
            >
              <VendorPhoto src={photos[0]} alt={`Proof for ${charge.title}`} className="size-full" />
              <span className="absolute bottom-3 left-3 rounded-full bg-[#04222D]/70 px-3 py-1 text-[12px] font-medium text-white">
                Proof from {kind} · {when(charge.raisedAt, now)}
                {photos.length > 1 ? ` · 1 of ${photos.length}` : ""}
              </span>
            </button>
          ) : (
            <div className="flex items-center gap-3 self-start rounded-xl bg-[#F4F4F5] px-4 py-4 text-[12px] leading-[18px] text-[#3F3F47]">
              <FileText className="h-5 w-5 shrink-0" strokeWidth={1.75} />
              No photo. {kind} attached a written note.
            </div>
          )}

          <div className="flex flex-col gap-5">
            <div>
              <p className="text-[12px] font-medium leading-[18px] text-[#3F3F47]">Extra charge</p>
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className={`text-[32px] font-bold leading-10 tracking-[-0.5px] tabular-nums ${notCharged(charge) ? "text-[#9F9FA9] line-through" : ""}`}>
                  {inr(charge.total)}
                </span>
                {pending && (
                  <span className="flex items-center gap-1.5 text-[12px] font-semibold text-[#BB4D00]">
                    <span className="size-1.5 rounded-full bg-[#E17100]" /> Needs your OK
                  </span>
                )}
              </p>
              {tax && <p className="text-[12px] leading-[18px] text-[#71717B]">{tax}</p>}
            </div>
            {charge.reason && (
              <div>
                <p className="text-[12px] font-medium leading-[18px] text-[#3F3F47]">Reason</p>
                <p className="text-[14px] leading-5">{charge.reason}</p>
              </div>
            )}
            <div>
              <p className="mb-2 text-[12px] font-medium leading-[18px] text-[#3F3F47]">Your decision</p>
              {pending ? (
                <div role="radiogroup" aria-label="Your decision" className="grid gap-3">
                  <Choice checked={pick === "ok"} onPick={() => setPick("ok")} title="This looks right" sub={`Add ${inr(charge.total)} ${addsTo}.`} />
                  <Choice
                    checked={pick === "ask"}
                    onPick={() => setPick("ask")}
                    title="Something’s not right"
                    sub="Hold it and ask. I won’t pay it until it’s sorted."
                  />
                </div>
              ) : (
                <DecisionResult charge={charge} now={now} />
              )}
            </div>
          </div>
        </div>
      </div>

      <footer className="grid shrink-0 gap-2 border-t border-[#E4E4E7] px-4 pb-5 pt-4 sm:px-6">
        {error && (
          <p role="alert" className="text-center text-[12px] leading-[18px] text-[#C81E0D]">
            {error}
          </p>
        )}
        {pending ? (
          <button
            type="button"
            disabled={!pick || busy}
            onClick={() => (pick === "ok" ? onApprove() : onAsk())}
            className="w-full rounded-full bg-brand-primary px-7 py-3 text-[16px] font-semibold leading-6 text-white transition-colors hover:bg-[#E14E64] disabled:cursor-not-allowed disabled:bg-[#F4F4F5] disabled:text-[#9F9FA9]"
          >
            {busy ? "Approving…" : pick === "ok" ? `Approve ${inr(charge.total)}` : pick === "ask" ? "Ask about this charge" : "Choose one to continue"}
          </button>
        ) : (
          <button
            type="button"
            onClick={onBack ?? onClose}
            className="w-full rounded-full px-7 py-3 text-[16px] font-semibold leading-6 shadow-[inset_0_0_0_1px_#030303]"
          >
            {onBack ? "Back to your payment" : "Close"}
          </button>
        )}
      </footer>

      {viewer != null && (
        <PhotoViewer
          title={`${charge.title} · proof`}
          photos={photos}
          index={viewer}
          onIndex={setViewer}
          onClose={() => setViewer(null)}
        />
      )}
    </Dialog>
  );
}

/** "N extra charges to approve" (prototype chargesList): every waiting charge, answered in place. */
export function ChargesListModal({
  items,
  bookings,
  now,
  onClose,
  onOpen,
  onApprove,
  onAsk,
  busyId,
  error,
}: {
  items: EDChargeRef[];
  bookings: EDBooking[];
  now: number;
  onClose: () => void;
  onOpen: (item: EDChargeRef) => void;
  onApprove: (item: EDChargeRef) => void;
  onAsk: (item: EDChargeRef) => void;
  busyId: string | null;
  error: string | null;
}) {
  const byRef = new Map(bookings.map((b) => [b.bookingId, b]));
  return (
    <Dialog onClose={onClose} labelledBy="charges-title" width={640}>
      <header className="flex shrink-0 items-start justify-between gap-3 pb-2 pl-6 pr-4 pt-5">
        <div>
          <h2 id="charges-title" className="text-[16px] font-semibold leading-6">
            {items.length} extra charge{items.length === 1 ? "" : "s"} to approve
          </h2>
          <p className="text-[12px] leading-[18px] text-[#3F3F47]">Things you asked vendors to add at the venue. These are not your package prices.</p>
        </div>
        <CloseButton onClose={onClose} size={32} />
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pb-4">
        <ul>
          {items.map((item) => (
            <ChargeRow
              key={item.charge._id}
              item={item}
              booking={byRef.get(item.ref)}
              now={now}
              onOpen={() => onOpen(item)}
              onApprove={() => onApprove(item)}
              onAsk={() => onAsk(item)}
              busy={busyId === item.charge._id}
            />
          ))}
        </ul>
      </div>
      {error && (
        <p role="alert" className="border-t border-[#E4E4E7] px-6 py-3 text-center text-[12px] leading-[18px] text-[#C81E0D]">
          {error}
        </p>
      )}
    </Dialog>
  );
}
