"use client";

import Link from "next/link";
import { useState } from "react";
import { formatPrice } from "@/features/customer-package-detail/utils/formatPrice";
import type { RawBookingRefund } from "@/lib/customerBookingApi";
import { emLabel } from "../../assistant/bookingAnswers";
import type { BookingHelpPackage } from "../../hooks/useBookingHelpData";
import HelpButton from "../HelpButton";
import { Banner, PackagePick, Pill, SmallHead, TokenPill } from "./ui";

// "Cancel package(s)" (Figma Panel/Booking 11–14): choose (step 1 of 2) →
// review what comes back (step 2) → done, with the refund's progress and a
// way to replace the vendor. Charges follow each package's own cancellation template:
// Flexible / Standard / Strict, or the vendor's own policy, where the team
// confirms the refund. Nothing is cancelled until they confirm.
export type CancelStep = "pick" | "review" | "done";

const REASONS = [
  "Event date changed",
  "Event called off or postponed",
  "Found another vendor",
  "Budget changed",
  "Not happy with the vendor’s proposal",
  "Other",
];

const KIND: Record<string, string> = {
  Decorator: "decorators",
  Caterer: "caterers",
  PAV: "photographers",
  DJArtist: "DJs",
  MakeupArtist: "makeup artists",
  VenueProvider: "venues",
};
const kinds = (pkgs: BookingHelpPackage[]) =>
  [...new Set(pkgs.map((p) => KIND[p.vendorType ?? ""] ?? "vendors"))].join(" and ");

const when = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  return `${d.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}, ${d
    .toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true })
    .toUpperCase()}`;
};

const POLICY_TEXT: Record<string, string> = {
  flexible: "Flexible: full refund until 7 days before the event, 50% after.",
  standard: "Standard: full refund until 30 days before the event, none within 14 days. In between, the team confirms the refund.",
  strict: "Strict: the booking amount is non-refundable.",
  custom: "The vendor’s own policy: the team confirms the refund from it.",
};

/** What one package costs to cancel now. */
function moneyLine(p: BookingHelpPackage) {
  const t = p.terms;
  if (!p.paid) return "Nothing paid yet, so no charge";
  if (!t || t.teamDecides) return `${formatPrice(p.paid)} paid · the team confirms the refund`;
  if (t.policy === "strict") return `${formatPrice(p.paid)} paid · non-refundable`;
  if (!t.charges && t.freeNow && t.freeUntil) return `${formatPrice(p.paid)} paid · no charge before ${when(t.freeUntil)}`;
  if (!t.charges) return `${formatPrice(p.paid)} paid · no charge`;
  return `${formatPrice(p.paid)} paid · ${formatPrice(t.charges)} charges`;
}

function totals(pkgs: BookingHelpPackage[]) {
  const paid = pkgs.reduce((t, p) => t + p.paid, 0);
  const team = pkgs.some((p) => p.paid > 0 && (!p.terms || p.terms.teamDecides));
  const back = pkgs.reduce((t, p) => t + (p.paid > 0 ? (p.terms?.refund ?? 0) : 0), 0);
  return { paid, team, back, charges: paid - back };
}

type Props = {
  step: CancelStep;
  packages: BookingHelpPackage[];
  selected: string[];
  onToggle: (reference: string) => void;
  reason: string | null;
  otherReason: string;
  onReason: (reason: string | null) => void;
  onOtherReason: (text: string) => void;
  onReview: () => void;
  onEditPick: () => void;
  onKeep: () => void;
  onConfirm: () => Promise<void>;
  /** Done: the cancelled packages, with their refund records. */
  done: { refs: string[]; refunds: Record<string, RawBookingRefund | null> } | null;
  emName: string | null;
  eventDateLabel: string;
  onReplacement: (text: string) => void;
  onHome: () => void;
};

const H = "px-1 text-[14px] font-semibold leading-[20px] text-[#3f3f47]";
/** Pinned under the scrolling body (Figma: footer with a top rule). */
const FOOTER = "sticky bottom-0 z-[1] mt-auto flex flex-col gap-3 border-t border-[#e4e4e7] bg-white px-4 pb-4 pt-4";

export default function BookingCancel(props: Props) {
  const { step, packages, selected, emName } = props;
  const active = packages.filter((p) => !p.cancelled);
  const chosen = active.filter((p) => selected.includes(p.reference));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showRules, setShowRules] = useState(false);

  // Free cancellation / online cut-off banner, for what's chosen (or everything).
  const scope = chosen.length ? chosen : active;
  const free = scope.every((p) => p.terms?.freeNow);
  const freeUntil = scope.map((p) => p.terms?.freeUntil).filter((d): d is string => Boolean(d)).sort()[0] ?? null;
  const cancelUntil = scope.map((p) => p.terms?.selfCancelUntil).filter((d): d is string => Boolean(d)).sort()[0] ?? null;
  const banner = free && freeUntil ? (
    <Banner tone="info" icon="/images/customer/help/shield-info.svg">
      Free cancellation until {when(freeUntil)}. After that, packages with a locked slot have charges. You can cancel online
      until {when(cancelUntil)}.
    </Banner>
  ) : (
    <Banner tone="warn" icon="/images/customer/help/clock-warn.svg">
      Packages with a locked slot now have charges, set by each package’s cancellation policy. You can cancel online until{" "}
      {when(cancelUntil)}.
    </Banner>
  );

  if (step === "pick") {
    return (
      <div className="flex w-full flex-col gap-5 px-4 pb-6 pt-4 font-figtree">
        {banner}
        <div className="flex flex-col gap-3">
          <SmallHead>Choose package(s) to cancel</SmallHead>
          <div className="flex flex-col gap-2">
            {packages.map((p) => (
              <PackagePick
                key={p.reference}
                name={p.name}
                sub={[p.vendorName, p.variantLabel].filter(Boolean).join(" · ")}
                image={p.image}
                selected={selected.includes(p.reference)}
                disabled={p.cancelled || !p.cancellable}
                onClick={() => props.onToggle(p.reference)}
                extra={
                  p.cancelled ? (
                    <Pill tone="neutral">Cancelled</Pill>
                  ) : !p.cancellable ? (
                    <Pill tone="neutral">Online cancellation closed</Pill>
                  ) : (
                    <TokenPill paid={p.paid > 0} />
                  )
                }
              />
            ))}
          </div>
          <p className="text-[12px] leading-[18px] text-[#71717b]" aria-live="polite">
            {chosen.length ? `Cancelling ${chosen.length} of ${active.length} package${active.length > 1 ? "s" : ""}` : "Nothing selected yet"}
          </p>
        </div>
        <div role="radiogroup" aria-label="Why are you cancelling?" className="flex flex-col gap-2">
          <p className="flex items-center gap-1.5">
            <span className="text-[14px] font-medium leading-[20px] text-[#3f3f47]">Why are you cancelling?</span>
            <span className="text-[12px] leading-[18px] text-[#71717b]">Optional</span>
          </p>
          {REASONS.map((r) => {
            const on = props.reason === r;
            return (
              <button
                key={r}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => props.onReason(on ? null : r)}
                className={`flex min-h-14 w-full items-center gap-3 rounded-full bg-white text-left ${
                  on ? "border-2 border-[#f0596f] p-[13px]" : "border border-[#e4e4e7] p-3.5 hover:border-[#9f9fa9]"
                }`}
              >
                {on ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src="/images/customer/help/radio-checked.svg" alt="" width={20} height={20} className="block shrink-0" />
                ) : (
                  <span className="size-5 shrink-0 rounded-full border-[1.5px] border-[#9f9fa9]" />
                )}
                <span className={`text-[14px] font-medium leading-[20px] ${on ? "text-[#f0596f]" : "text-[#030303]"}`}>{r}</span>
              </button>
            );
          })}
          {props.reason === "Other" && (
            <textarea
              value={props.otherReason}
              maxLength={200}
              onChange={(e) => props.onOtherReason(e.target.value)}
              placeholder="Tell us in a line (optional)"
              aria-label="Tell us more"
              className="min-h-[72px] w-full resize-y rounded-[12px] border border-[#e4e4e7] px-3.5 py-3 text-[14px] leading-[20px] text-[#030303] outline-none placeholder:text-[#9f9fa9] focus:border-[#030303]"
            />
          )}
        </div>
        <div className="flex flex-col gap-3">
          <HelpButton size="md" className="w-full" disabled={!chosen.length} onClick={props.onReview}>
            {chosen.length ? "Review cancellation" : "Choose at least one package"}
          </HelpButton>
          <p className="text-center text-[12px] leading-[18px] text-[#71717b]">Nothing is cancelled until you confirm on the next screen.</p>
        </div>
      </div>
    );
  }

  if (step === "review") {
    const m = totals(chosen);
    const left = active.filter((p) => !selected.includes(p.reference));
    const back = m.paid === 0 ? formatPrice(0) : m.team ? "To be confirmed" : formatPrice(m.back);
    const note =
      m.paid === 0
        ? "You haven’t paid for this yet, so there’s nothing to charge or refund."
        : m.team
          ? "The team confirms the refund under the vendor’s cancellation policy, usually within a day."
          : m.back === 0
            ? "The charges use up what you paid. You won’t owe anything more."
            : `Your ${chosen.length > 1 ? "packages" : "package"} will be cancelled immediately and you will receive a refund to your original payment method within 10 business days.`;
    const why = props.reason === "Other" && props.otherReason.trim() ? props.otherReason.trim() : props.reason;
    const many = chosen.length > 1;
    return (
      <div className="flex min-h-full w-full flex-col font-figtree">
        <div className="flex flex-col gap-3 p-4">
          <div className="flex flex-col items-start">
            <div className="flex flex-wrap gap-x-[104px] gap-y-2 font-semibold">
              {[
                ["You paid", formatPrice(m.paid)],
                ["You get back", back],
              ].map(([k, v]) => (
                <p key={k} className="flex flex-col">
                  <span className="-mb-1 text-[14px] leading-[20px] text-[#3f3f47]">{k}</span>
                  <span className="text-[24px] leading-[40px] text-[#030303] tabular-nums">{v}</span>
                </p>
              ))}
            </div>
            <button
              type="button"
              aria-expanded={showRules}
              onClick={() => setShowRules((v) => !v)}
              className="px-0.5 text-[12px] leading-[18px] text-[#030303] underline underline-offset-2"
            >
              See Cancellation policies
            </button>
          </div>
          {showRules && (
            <div className="flex flex-col gap-1 rounded-[12px] bg-[#fafafa] px-3 py-2.5 text-[12px] leading-[18px] text-[#3f3f47]">
              {chosen.map((p) => (
                <p key={p.reference}>
                  <b className="font-semibold">{p.vendorName ?? p.name}</b> — {POLICY_TEXT[p.terms?.policy ?? "custom"]}
                </p>
              ))}
            </div>
          )}
          <div className="flex flex-col gap-5">
            {m.paid > 0 && (
              <section className="flex flex-col gap-4">
                <h4 className={H}>Refund details</h4>
                <div className="flex flex-col rounded-[16px] border border-[#e4e4e7] px-4 pb-2 pt-3 text-[14px] leading-[20px] tabular-nums">
                  {[
                    [`Paid for ${many ? "these packages" : "this package"}`, formatPrice(m.paid)],
                    ["Cancellation charges", m.team ? "To be confirmed" : formatPrice(m.charges)],
                  ].map(([k, v]) => (
                    <p key={k} className="flex items-center justify-between gap-3 py-2">
                      <span className="text-[#030303]">{k}</span>
                      <span className="font-medium text-[#3f3f47]">{v}</span>
                    </p>
                  ))}
                  <span className="h-px bg-[#e4e4e7]" />
                  <p className="flex items-center justify-between gap-3 py-2 font-semibold text-[#030303]">
                    <span>You get back</span>
                    <span>{back}</span>
                  </p>
                </div>
              </section>
            )}
            <section className="flex flex-col gap-4">
              <h4 className={H.replace("px-1 ", "")}>What’s being cancelled</h4>
              <div className="flex flex-col divide-y divide-[#e4e4e7] rounded-[16px] border border-[#e4e4e7] px-4 py-1">
                {chosen.map((p) => (
                  <p key={p.reference} className="flex flex-col gap-0.5 py-2.5">
                    <span className="text-[14px] font-medium leading-[20px] text-[#030303]">{p.name}</span>
                    <span className="text-[12px] leading-[18px] text-[#71717b]">
                      {p.vendorName} · {moneyLine(p)}
                    </span>
                  </p>
                ))}
              </div>
              {left.length > 0 && (
                <p className="-mt-2 text-[12px] leading-[18px] text-[#71717b]">{left.map((p) => p.name).join(", ")} stays booked as it is.</p>
              )}
            </section>
            <div className="flex items-center justify-between gap-2 rounded-[12px] border border-[#e4e4e7] p-[13px]">
              <span className="min-w-0 text-[14px] font-semibold leading-[20px] text-[#3f3f47]">
                {why ? `Your reason: ${why}` : "No reason given"}
              </span>
              <button type="button" onClick={props.onEditPick} className="shrink-0 text-[12px] leading-[18px] text-[#030303] underline underline-offset-2">
                {why ? "Change" : "Add one"}
              </button>
            </div>
            <p className="text-[14px] leading-[20px] text-[#3f3f47]">{note}</p>
            {error && (
              <p role="alert" className="-mt-2 text-[12px] leading-[18px] text-[#c81e0d]">
                {error}
              </p>
            )}
          </div>
        </div>
        <div className={FOOTER}>
          <div className="flex gap-2">
            <HelpButton variant="secondary" size="md" medium className="min-w-0 flex-1 px-3" onClick={props.onKeep}>
              Keep my booking
            </HelpButton>
            <HelpButton
              variant="danger"
              size="md"
              className="min-w-0 flex-1 px-3 disabled:opacity-60"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                setError(null);
                try {
                  await props.onConfirm();
                } catch (e) {
                  setError(e instanceof Error ? e.message : "We couldn’t cancel that. Try again, or ask your Event Manager.");
                  setBusy(false);
                }
              }}
            >
              {busy ? "Cancelling…" : `Cancel ${many ? "these packages" : "this package"}`}
            </HelpButton>
          </div>
          <p className="flex items-center gap-2 text-[12px] leading-[18px] text-[#71717b]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/customer/help/info-circle.svg" alt="" width={18} height={18} className="block shrink-0" />
            You can’t undo this once you confirm.
          </p>
        </div>
      </div>
    );
  }

  // Done.
  const done = props.done;
  const gone = packages.filter((p) => done?.refs.includes(p.reference));
  const left = packages.filter((p) => !p.cancelled && !done?.refs.includes(p.reference));
  const refunds = gone.map((p) => done?.refunds[p.reference] ?? p.booking.refund ?? null);
  const paid = refunds.reduce((t, r) => t + (r?.paid ?? 0), 0);
  const team = refunds.some((r) => r?.status === "team_review");
  const back = refunds.reduce((t, r) => t + (r?.amount ?? 0), 0);
  const stage = refunds.some((r) => r?.status === "completed") ? 3 : refunds.some((r) => r?.status === "started") ? 2 : 1;
  const names = gone.map((p) => p.name);
  const replaceKinds = kinds(gone);
  const who = emLabel(emName);
  const card = "flex flex-col gap-3 rounded-[16px] border border-[#e4e4e7] p-4";
  const title = "text-[14px] font-medium leading-[20px] text-[#030303]";
  const text = "text-[14px] leading-[20px] text-[#3f3f47]";
  return (
    <div className="flex min-h-full w-full flex-col font-figtree">
      <div className="flex flex-col gap-6 p-4">
        <div className="flex items-start gap-3 rounded-[16px] border border-[#e4e4e7] p-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/customer/help/check-circle-filled.svg" alt="" width={24} height={24} className="block shrink-0" />
          <p className="flex min-w-0 flex-col gap-1">
            <span className={title}>
              {names.join(" and ")} {names.length > 1 ? "are" : "is"} cancelled
            </span>
            <span className={text}>
              {who.charAt(0).toUpperCase() + who.slice(1)} and the vendor{gone.length > 1 ? "s have" : " has"} been told.
              {left.length ? ` ${left.map((p) => p.name).join(", ")} stays booked as it is.` : ""}
            </span>
          </p>
        </div>

        <div className={card}>
          {paid === 0 ? (
            <p className="flex flex-col gap-1">
              <span className={title}>Nothing to pay or refund</span>
              <span className={text}>You hadn’t paid for {gone.length > 1 ? "these packages" : "this package"} yet.</span>
            </p>
          ) : team ? (
            <p className="flex flex-col gap-1">
              <span className={title}>Refund to be confirmed</span>
              <span className={text}>
                The team confirms how much comes back under the vendor’s cancellation policy, usually within a day. You’ll see it here.
              </span>
            </p>
          ) : back === 0 ? (
            <p className="flex flex-col gap-1">
              <span className={title}>Nothing to refund</span>
              <span className={text}>The charges used up the {formatPrice(paid)} you paid. You don’t owe anything more.</span>
            </p>
          ) : (
            <>
              <p className="flex flex-col gap-1">
                <span className={title}>Refund of {formatPrice(back)}</span>
                <span className={text}>Going back to the account you paid from</span>
              </p>
              <RefundTrack stage={stage} />
              <p className="text-[12px] leading-[18px] text-[#3f3f47]">We’ll update this here as it moves.</p>
            </>
          )}
        </div>

        <div className={card}>
          <p className="flex flex-col gap-1">
            <span className={title}>Need someone else for {props.eventDateLabel}?</span>
            <span className={text}>
              {who.charAt(0).toUpperCase() + who.slice(1)} can suggest {replaceKinds} who are free on your date, or you can browse
              yourself.
              {back ? " Your refund isn’t affected." : ""}
            </span>
          </p>
          <HelpButton
            variant="secondary"
            medium
            className="self-start"
            onClick={() => props.onReplacement(`Please suggest ${replaceKinds} who are free on ${props.eventDateLabel}.`)}
          >
            Show me options
          </HelpButton>
          <Link href="/packages/browse" className="self-start text-[12px] leading-[18px] text-[#030303] underline underline-offset-2">
            or browse packages yourself
          </Link>
        </div>
      </div>
      <div className={FOOTER}>
        <HelpButton variant="secondary" size="md" medium className="w-full" onClick={props.onHome}>
          Back to help
        </HelpButton>
      </div>
    </div>
  );
}

/** Cancelled → Refund started → In your account (Figma "Tracker"). */
function RefundTrack({ stage }: { stage: 1 | 2 | 3 }) {
  const steps = [
    { label: "Cancelled", sub: "Today", state: "done" },
    { label: "Refund started", sub: stage >= 2 ? "Done" : "In progress", state: stage >= 2 ? "done" : "now" },
    { label: "In your account", sub: stage === 3 ? "Done" : "", state: stage === 3 ? "done" : stage === 2 ? "now" : "todo" },
  ] as const;
  const DOT = { done: "track-done.svg", now: "track-now.svg", todo: "track-todo.svg" };
  return (
    <div className="relative grid grid-cols-3">
      {/* Rails between the dot centres: done = black, still to come = grey. */}
      <span className="absolute left-[16.67%] top-[9px] h-0.5 w-[33.33%] bg-[#030303]" />
      <span className={`absolute left-1/2 top-[9px] h-0.5 w-[33.33%] ${stage >= 2 ? "bg-[#030303]" : "bg-[#e4e4e7]"}`} />
      {steps.map((s) => (
        <div key={s.label} className="relative flex flex-col items-center gap-1.5 px-1 text-center text-[12px] leading-[18px] text-[#030303]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/images/customer/help/${DOT[s.state]}`} alt="" width={20} height={20} className="relative block" />
          {s.label}
          <span className={s.state === "now" ? "text-[#e17100]" : "text-[#9f9fa9]"}>{s.sub || "\u00a0"}</span>
        </div>
      ))}
    </div>
  );
}
