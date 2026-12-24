"use client";

import type { BookingHelpPackage } from "../../hooks/useBookingHelpData";
import HelpButton from "../HelpButton";
import { Pill } from "./ui";

// "Customisation status" (Figma Panel/Booking 10): every package at once,
// each with its own tracker — request sent → vendor's proposal → confirmed. The booking stays
// confirmed either way; customisation runs alongside it.
type Props = {
  packages: BookingHelpPackage[];
  awaitingReview: string[];
  onReview: (reference: string) => void;
};

const day = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "");

type StepState = "done" | "now" | "fin" | "todo";
type Step = { label: string; sub: string; state: StepState };

export default function BookingCustomisation({ packages, awaitingReview, onReview }: Props) {
  const active = packages.filter((p) => !p.cancelled);
  return (
    <div className="flex w-full flex-col gap-5 px-4 pb-6 pt-4 font-figtree">
      <p className="text-[14px] leading-[20px] text-[#71717b]">
        Your booking stays confirmed either way. Customisation requests run alongside it.
      </p>
      {active.map((p) => {
        const reqs = p.booking.customizeRequests ?? [];
        const sentAt = reqs.map((r) => r.requestedAt).filter((d): d is string => Boolean(d)).sort()[0] ?? p.booking.createdAt;
        const pending = reqs.some((r) => !r.status || r.status === "Pending");
        const answeredAt = reqs.map((r) => r.respondedAt).filter((d): d is string => Boolean(d)).sort().pop();
        const waiting = awaitingReview.includes(p.reference);
        const accepted = p.booking.proposalResponse?.status === "Accepted" && !pending && !waiting;
        const version = p.booking.proposalVersion ?? 0;
        const steps: Step[] = !reqs.length
          ? []
          : [
              { label: "Request sent", sub: day(sentAt), state: "done" },
              {
                label: waiting ? (version > 1 ? `Revision ${version}` : "Revised proposal") : "Vendor proposal",
                sub: pending ? "With the vendor" : waiting ? "Waiting for you" : day(answeredAt),
                state: pending || waiting ? "now" : "done",
              },
              { label: "Confirmed", sub: accepted ? day(p.booking.proposalResponse?.respondedAt) : "", state: accepted ? "fin" : "todo" },
            ];
        return (
          <div key={p.reference} className="flex flex-col gap-3 rounded-[16px] border border-[#e4e4e7] px-4 py-3.5">
            <p className="flex flex-col text-[14px] leading-[20px]">
              <span className="font-semibold text-[#030303]">{p.vendorName ?? p.name}</span>
              <span className="text-[#71717b]">{p.name}</span>
            </p>
            {!steps.length ? (
              <p className="text-[12px] leading-[18px] text-[#71717b]">No changes requested. It’s as on the package.</p>
            ) : (
              <Tracker steps={steps} />
            )}
            {waiting ? (
              <HelpButton variant="dark" className="self-start" onClick={() => onReview(p.reference)}>
                Review on your booking page
              </HelpButton>
            ) : accepted ? (
              <span className="self-start">
                <Pill tone="confirmed">Customisation confirmed</Pill>
              </span>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

/** Figma "Tracker": each step has a rail in and out; a rail is black once the step before it is done. */
function Tracker({ steps }: { steps: Step[] }) {
  const reached = (s?: Step) => s?.state === "done" || s?.state === "fin" || s?.state === "now";
  return (
    <div className="flex items-start">
      {steps.map((s, i) => {
        const railIn = i === 0 ? "" : reached(s) ? "bg-[#030303]" : "bg-[#e4e4e7]";
        const railOut = i === steps.length - 1 ? "" : reached(steps[i + 1]) ? "bg-[#030303]" : "bg-[#e4e4e7]";
        return (
          <div key={s.label} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
            <div className="flex w-full items-center">
              <span className={`h-0.5 flex-1 ${railIn}`} />
              <span
                className={`flex size-5 shrink-0 items-center justify-center rounded-full border-2 ${
                  s.state === "done"
                    ? "border-[#030303] bg-[#030303]"
                    : s.state === "fin"
                      ? "border-[#008236] bg-[#008236]"
                      : s.state === "now"
                        ? "border-[#bb4d00] bg-white shadow-[0_0_0_4px_#fffbeb]"
                        : "border-[#e4e4e7] bg-white"
                }`}
              >
                {(s.state === "done" || s.state === "fin") && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src="/images/customer/help/step-tick.svg" alt="" width={8} height={6} className="block" />
                )}
              </span>
              <span className={`h-0.5 flex-1 ${railOut}`} />
            </div>
            <span className="w-full text-center text-[12px] font-medium leading-[18px] text-[#030303]">{s.label}</span>
            {s.sub && <span className="w-full text-center text-[12px] leading-[18px] text-[#71717b]">{s.sub}</span>}
          </div>
        );
      })}
    </div>
  );
}
