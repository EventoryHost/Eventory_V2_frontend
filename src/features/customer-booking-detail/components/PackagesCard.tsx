"use client";

import { useState } from "react";
import Image from "next/image";
import { ChevronRight, CircleAlert, CircleX, Clock3, Send } from "lucide-react";
import { OPEN_HELP_EVENT } from "@/features/customer-help/helpContext";
import type { BookingDetailView, BookingPackageRow } from "../types";
import { inr } from "../utils/eventDay";
import { vendorTypeIcon, vendorTypeLabel } from "../utils/vendorTypes";
import Dialog, { CloseButton } from "./event-day/Dialog";
import { OkTick } from "./event-day/glyphs";

type PackageState = "locked" | "reply" | "sent" | "waiting" | "cant" | "cancelled" | "completed";

/** Where one package stands, in the words the design uses (Figma "Package Status Text"). */
function packageState(row: BookingPackageRow, view: BookingDetailView): PackageState {
  if (view.proposalsAwaitingReview.includes(row.reference)) return "reply";
  if (row.reopened) return "sent";
  if (row.statusTone === "completed") return "completed";
  if (row.statusTone === "confirmed") return "locked";
  if (row.statusLabel === "DECLINED") return "cant";
  if (row.statusTone === "cancelled") return "cancelled";
  return "waiting";
}

const STATE_COPY: Record<PackageState, { label: string; tone: string; Icon: React.ComponentType<{ className?: string }> }> = {
  locked: { label: "Locked in", tone: "text-[#008236]", Icon: OkTick },
  completed: { label: "Completed", tone: "text-[#008236]", Icon: OkTick },
  reply: { label: "Needs your reply", tone: "text-[#BB4D00]", Icon: CircleAlert },
  sent: { label: "Request sent", tone: "text-[#BB4D00]", Icon: Send },
  waiting: { label: "Waiting for vendor", tone: "text-[#BB4D00]", Icon: Clock3 },
  cant: { label: "Can’t do your event", tone: "text-[#C81E0D]", Icon: CircleX },
  cancelled: { label: "Cancelled", tone: "text-[#C81E0D]", Icon: CircleX },
};

function StatusText({ state }: { state: PackageState }) {
  const { label, tone, Icon } = STATE_COPY[state];
  return (
    <span className={`flex shrink-0 items-center gap-1.5 text-[14px] font-semibold leading-5 ${tone}`}>
      <Icon className="h-3.5 w-3.5" />
      {label}
    </span>
  );
}

function Thumb({ src, className }: { src?: string; className: string }) {
  return (
    <div className={`relative shrink-0 overflow-hidden rounded-lg border border-[#E4E4E7] bg-[#F4F4F5] ${className}`}>
      {src && <Image src={src} alt="" fill sizes="112px" className="object-cover" />}
    </div>
  );
}

/**
 * "Your packages" (Figma 3990:21195): one line per package with where it
 * stands, so "has X confirmed?" is answered without opening anything.
 * "View" opens the packages sheet; a package waiting on the customer's
 * reply gets its "Review proposal" right here.
 */
export default function PackagesCard({
  view,
  onOpenPackage,
  onReviewProposal,
  compact = false,
}: {
  view: BookingDetailView;
  /** Opens one package's full details (BookingPackagePanel). */
  onOpenPackage: (reference: string) => void;
  onReviewProposal: (reference: string) => void;
  /** Phone/tablet (Figma 4409:136953): a package waiting on the customer is one tappable row. */
  compact?: boolean;
}) {
  const [sheetOpen, setSheetOpen] = useState(false);

  return (
    <section aria-labelledby="packages-title" className={`flex flex-col rounded-2xl border border-[#E4E4E7] bg-white ${compact ? "p-4" : "p-4 sm:p-5"}`}>
      <div className="flex items-center justify-between pb-4">
        <h2 id="packages-title" className={`font-semibold text-[#030303] ${compact ? "text-[16px] leading-6" : "text-[20px] leading-7"}`}>
          Your packages
        </h2>
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          className="flex items-center gap-1 rounded-full text-[14px] font-medium leading-5 text-[#030303] hover:underline"
        >
          View
          <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
        </button>
      </div>

      {compact ? (
        <CompactRows view={view} onReviewProposal={onReviewProposal} />
      ) : (
        <ul className="flex flex-col">
          {view.packages.map((row, index) => {
            const state = packageState(row, view);
            return (
              <li
                key={row.id}
                className={`flex min-h-20 items-center gap-3 py-2 pl-2 pr-1 sm:pr-4 ${index > 0 ? "border-t border-[#E4E4E7]" : ""}`}
              >
                <Thumb src={row.image} className="size-12" />
                <div className="flex min-w-0 flex-1 flex-col">
                  <p className="truncate text-[16px] font-semibold leading-6 text-[#030303]">{row.name}</p>
                  <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 text-[14px] leading-5 text-[#71717B]">
                    <span className="truncate">{row.vendorName ?? "Vendor"}</span>
                    <span aria-hidden>·</span>
                    <StatusText state={state} />
                  </div>
                </div>
                {state === "reply" && (
                  <button
                    type="button"
                    onClick={() => onReviewProposal(row.reference)}
                    className="shrink-0 rounded-full bg-brand-primary px-4 py-2 text-[14px] font-semibold leading-5 text-white transition-colors hover:bg-[#E14E64]"
                  >
                    Review proposal
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {sheetOpen && (
        <PackagesSheet
          view={view}
          onClose={() => setSheetOpen(false)}
          onOpenPackage={(reference) => {
            setSheetOpen(false);
            onOpenPackage(reference);
          }}
        />
      )}
    </section>
  );
}

/**
 * Phone/tablet package rows (Figma 4409:136953 / 4409:137609 / 4409:137402).
 * No room for a button beside the name, so a package waiting on the
 * customer's reply is a tappable row with a chevron (opens Review Proposal),
 * and one whose vendor can't do the event is tinted with "Get help".
 */
function CompactRows({ view, onReviewProposal }: { view: BookingDetailView; onReviewProposal: (reference: string) => void }) {
  return (
    <ul className="flex flex-col overflow-hidden rounded-lg">
      {view.packages.map((row, index) => {
        const state = packageState(row, view);
        const failed = state === "cant" || state === "cancelled";
        const body = (
          <>
            <Thumb src={row.image} className="size-12" />
            <div className="flex min-w-0 flex-1 flex-col">
              <p className="truncate text-[16px] font-semibold leading-6 text-[#030303]">{row.name}</p>
              {failed ? (
                <StatusText state={state} />
              ) : (
                <div className="flex min-w-0 items-center gap-x-1.5 text-[14px] leading-5 text-[#71717B]">
                  <span className="min-w-0 truncate">{row.vendorName ?? "Vendor"}</span>
                  <span aria-hidden>·</span>
                  <StatusText state={state} />
                </div>
              )}
              {failed && (
                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new CustomEvent(OPEN_HELP_EVENT))}
                  className="self-start py-1.5 text-[14px] font-semibold leading-5 text-[#F0596F] hover:underline"
                >
                  Get help
                </button>
              )}
            </div>
          </>
        );
        const rowClass = `flex w-full items-center gap-3 py-2 pl-2 text-left ${index > 0 ? "border-t border-[#EBEBEB]" : ""} ${
          failed ? "bg-[#FFF2F1] pr-1.5" : "bg-white pr-1"
        }`;
        return (
          <li key={row.id}>
            {state === "reply" ? (
              <button
                type="button"
                onClick={() => onReviewProposal(row.reference)}
                aria-label={`${row.name}: review proposal`}
                className={`${rowClass} transition-colors hover:bg-[#FAFAFA]`}
              >
                {body}
                <ChevronRight aria-hidden className="h-4 w-4 shrink-0 text-[#F0596F]" strokeWidth={1.75} />
              </button>
            ) : (
              <div className={rowClass}>{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** The "Your packages" side sheet (prototype pkgsDlg / Figma "Package Card (Sheet)"). */
function PackagesSheet({
  view,
  onClose,
  onOpenPackage,
}: {
  view: BookingDetailView;
  onClose: () => void;
  onOpenPackage: (reference: string) => void;
}) {
  const priceOf = (reference: string) => view.eventBookings.find((b) => b.bookingId === reference)?.totalAmount;

  return (
    <Dialog onClose={onClose} labelledBy="packages-sheet-title" variant="sheet" width={681}>
      <header className="flex shrink-0 items-start justify-between pl-6 pr-[19px] pt-10">
        <div>
          <h2 id="packages-sheet-title" className="text-[24px] font-semibold leading-8">
            Your packages
          </h2>
          <p className="ml-0.5 mt-px text-[14px] leading-5 text-[#71717B]">
            {view.packages.length} {view.packages.length === 1 ? "package" : "packages"}
          </p>
        </div>
        <CloseButton onClose={onClose} size={32} />
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pb-6 pt-8">
        <ul className="grid gap-6">
          {view.packages.map((row) => {
            const icon = vendorTypeIcon(row.vendorType);
            const price = priceOf(row.reference);
            return (
              <li key={row.id} className="flex justify-between gap-4 rounded-2xl border border-[#E4E4E7] bg-white p-4">
                <div className="flex min-w-0 flex-1 gap-3">
                  <Thumb src={row.image} className="h-[122px] w-[111px]" />
                  <div className="flex min-w-0 flex-col justify-between gap-3">
                    <div>
                      <span className="inline-flex h-[22px] items-center gap-[5px] rounded-[52px] bg-[linear-gradient(90deg,#fff_0%,#FFE5E9_80%)] py-0.5 pl-px pr-2 text-[11px] font-semibold uppercase leading-[18px] tracking-[-0.01em] text-[#49040E]">
                        {icon && <Image src={icon} alt="" width={18} height={18} className="size-[18px] rounded-[3px] object-contain" />}
                        {vendorTypeLabel(row.vendorType)}
                      </span>
                      <p className="mt-1 text-[16px] font-medium leading-6 text-[#030303]">{row.name}</p>
                      <p className="mt-0.5 text-[14px] leading-5 text-[#3F3F47]">{row.vendorName ?? "Vendor"}</p>
                    </div>
                    <div className="grid gap-1">
                      <StatusText state={packageState(row, view)} />
                      <button
                        type="button"
                        onClick={() => onOpenPackage(row.reference)}
                        className="inline-flex items-center gap-0.5 text-left text-[14px] font-medium leading-5 text-[#3F3F47] underline-offset-[3px] hover:underline"
                      >
                        View full details
                        <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>
                </div>
                {price != null && price > 0 && (
                  <p className="whitespace-nowrap text-[16px] font-semibold leading-6 text-[#030303]">{inr(price)}</p>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </Dialog>
  );
}
