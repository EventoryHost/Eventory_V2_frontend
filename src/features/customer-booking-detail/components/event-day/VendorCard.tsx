"use client";

import { useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Maximize2, MessageSquareText, UserRound } from "lucide-react";
import {
  type EDBooking,
  type EDChargeRef,
  type EDStep,
  type EDUpdate,
  type EDVendorProgress,
  clock,
  relativeClock,
} from "../../utils/eventDay";
import Dialog, { CloseButton } from "./Dialog";
import { type ChargeActions, ChargeRow } from "./ExtraCharges";
import VendorPhoto from "./VendorPhoto";
import { StepCurrent, StepDone, StepUpcoming } from "./glyphs";

function Avatar({ src, size }: { src?: string; size: number }) {
  return (
    <div
      style={{ width: size, height: size }}
      className="relative shrink-0 overflow-hidden rounded-lg border border-[#E4E4E7] bg-[#F4F4F5]"
    >
      {src && <Image src={src} alt="" fill sizes={`${size}px`} className="object-cover" />}
    </div>
  );
}

function StepGlyph({ state }: { state: EDStep["state"] }) {
  if (state === "done") return <StepDone size={24} />;
  if (state === "current") return <StepCurrent />;
  return <StepUpcoming />;
}

/** The vendor's step bar (Figma "Stepper"): green done steps, amber current, grey ahead. */
function Stepper({ progress }: { progress: EDVendorProgress }) {
  const { steps } = progress;
  return (
    <div role="img" aria-label={`${progress.doneCount} of ${steps.length} steps done`} className="flex min-w-0 flex-1 items-center">
      {steps.map((step, i) => (
        <div key={step.key} className={`flex items-center ${i < steps.length - 1 ? "min-w-0 flex-1" : ""}`}>
          <span className="grid size-6 shrink-0 place-items-center">
            <StepGlyph state={step.state} />
          </span>
          {i < steps.length - 1 && (
            <span aria-hidden className={`mx-px h-0.5 min-w-2 flex-1 ${step.state === "done" ? "bg-[#00A63E]" : "bg-[#E4E4E7]"}`} />
          )}
        </div>
      ))}
    </div>
  );
}

/** One update line (Figma "Updates section" row). */
function UpdateRow({
  update,
  vendorImage,
  vendorName,
  now,
  large,
  onPhoto,
}: {
  update: EDUpdate;
  vendorImage?: string;
  vendorName: string;
  now: number;
  large?: boolean;
  onPhoto: (photos: string[], index: number) => void;
}) {
  const mine = update.from === "you";
  return (
    <div className={`flex items-start ${large ? "gap-3" : "gap-2.5"}`}>
      {mine ? (
        <div
          style={{ width: large ? 64 : 48, height: large ? 64 : 48 }}
          className="grid shrink-0 place-items-center rounded-lg bg-[#FEF5F7] text-[#B91D34]"
        >
          <UserRound className="h-5 w-5" strokeWidth={1.75} />
        </div>
      ) : (
        <Avatar src={vendorImage} size={large ? 64 : 48} />
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-start justify-between gap-3">
          <p className="min-w-0 text-[14px] font-medium leading-5 text-[#030303] [overflow-wrap:anywhere]">{update.message}</p>
          <time className="shrink-0 whitespace-nowrap text-[12px] font-medium leading-[18px] text-[#9F9FA9]">
            {relativeClock(update.at, now)}
          </time>
        </div>
        {update.quote && <p className="text-[12px] leading-[18px] text-[#71717B]">To your request: “{update.quote}”</p>}
        {update.waiting && <p className="text-[12px] leading-[18px] text-[#71717B]">Waiting for {vendorName} to reply</p>}
        {update.photos.length > 0 && (
          <div className="mt-1 flex flex-wrap gap-1.5">
            {update.photos.slice(0, 6).map((src, i) => (
              <button
                key={src + i}
                type="button"
                onClick={() => onPhoto(update.photos, i)}
                aria-label={`Open photo ${i + 1} of ${update.photos.length}`}
                className="size-9 overflow-hidden rounded-lg bg-[#F4F4F5] shadow-[inset_0_0_0_1px_rgba(0,0,0,0.08)] transition-transform active:scale-95"
              >
                <VendorPhoto src={src} className="size-full" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * A vendor on the event day (Figma "ED / Vendor card"). Before they arrive
 * it's the compact dashed row; from check-in on, the full card: package
 * and vendor, the status well with the step bar (expand → step times and
 * every update), the latest update, the extra charges they raised
 * ("Extra Requests", answered right there), and "Raise a query".
 */
export default function VendorCard({
  booking,
  progress,
  updates,
  now,
  canRaiseQuery,
  onRaiseQuery,
  charges,
  chargeActions,
}: {
  booking: EDBooking;
  progress: EDVendorProgress;
  updates: EDUpdate[];
  now: number;
  canRaiseQuery: boolean;
  onRaiseQuery: (reference: string) => void;
  /** This vendor's extra charges (not withdrawn ones). */
  charges: EDChargeRef[];
  chargeActions: ChargeActions;
}) {
  const [modal, setModal] = useState<null | "timeline" | "updates">(null);
  const [photos, setPhotos] = useState<{ list: string[]; index: number } | null>(null);
  const late = progress.state === "late";

  // A charge needs to be seen even before the vendor checks in.
  if (progress.state === "upcoming" && charges.length === 0) {
    return (
      <article
        aria-label={booking.vendorName}
        className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-2xl border border-dashed border-[#E4E4E7] px-5 pb-2 pt-3"
      >
        <p className="min-w-0 truncate text-[14px] leading-5">
          <span className="font-semibold text-[#3F3F47]">{booking.vendorName}</span>
          <span className="text-[#9F9FA9]"> · {booking.packageName}</span>
        </p>
        <span className="text-[12px] leading-[18px] text-[#3F3F47]">{progress.status}</span>
      </article>
    );
  }

  return (
    <article aria-label={booking.vendorName} className="flex flex-col gap-4 rounded-2xl border border-[#E4E4E7] bg-white p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <Avatar src={booking.image} size={46} />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5 px-0.5">
          <p className="line-clamp-2 text-[16px] font-semibold leading-6 text-[#030303] sm:line-clamp-1">{booking.packageName}</p>
          <p className="truncate text-[14px] font-medium leading-5 text-[#71717B]">{booking.vendorName}</p>
        </div>
        {canRaiseQuery && (
          <button
            type="button"
            onClick={() => onRaiseQuery(booking.bookingId)}
            className="shrink-0 text-[14px] font-semibold leading-5 text-[#030303] underline"
          >
            Raise a query
          </button>
        )}
      </div>

      <div className="flex flex-col gap-2 rounded-xl bg-[#F4F4F5] px-3.5 py-3">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <p className={`text-[14px] font-semibold leading-5 ${late ? "text-[#BB4D00]" : "text-[#030303]"}`}>{progress.status}</p>
          {progress.detail && <p className="text-[12px] font-medium leading-[18px] text-[#71717B]">{progress.detail}</p>}
        </div>
        <div className="flex items-center gap-3">
          <Stepper progress={progress} />
          <button
            type="button"
            onClick={() => setModal("timeline")}
            aria-label={`Show step times for ${booking.vendorName}`}
            className="grid size-[34px] shrink-0 place-items-center rounded-full bg-white text-[#04222D] shadow-[0_1px_2px_rgba(0,0,0,0.06)] transition-transform active:scale-95"
          >
            <Maximize2 className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
        <p className="text-[12px] font-medium leading-[18px] text-[#3F3F47]">{progress.caption}</p>
      </div>

      {updates.length > 0 && (
        <div className="flex flex-col gap-3 border-t border-[#F4F4F5] pt-3">
          <div className="flex items-center justify-between">
            <h4 className="text-[16px] font-semibold leading-6 text-[#030303]">Updates by Vendor</h4>
            <button type="button" onClick={() => setModal("updates")} className="text-[14px] font-semibold leading-5 text-[#030303] underline">
              See all ({updates.length})
            </button>
          </div>
          <UpdateRow
            update={updates[0]}
            vendorImage={booking.image}
            vendorName={booking.vendorName}
            now={now}
            onPhoto={(list, index) => setPhotos({ list, index })}
          />
        </div>
      )}

      {charges.length > 0 && (
        <div className="flex flex-col border-t border-[#F4F4F5] pt-3">
          <h4 className="text-[16px] font-semibold leading-6 text-[#030303]">Extra Requests</h4>
          <p className="text-[12px] leading-[18px] text-[#71717B]">Added at the venue. Not part of your package price.</p>
          <ul className="mt-1">
            {charges.map((item) => (
              <ChargeRow
                key={item.charge._id}
                item={item}
                booking={booking}
                now={now}
                onOpen={() => chargeActions.onOpen(item)}
                onApprove={() => chargeActions.onApprove(item)}
                onAsk={() => chargeActions.onAsk(item)}
                busy={chargeActions.busyId === item.charge._id}
              />
            ))}
          </ul>
        </div>
      )}

      {modal && (
        <VendorModal
          booking={booking}
          progress={progress}
          updates={updates}
          now={now}
          tab={modal}
          onTab={setModal}
          onClose={() => setModal(null)}
          onPhoto={(list, index) => setPhotos({ list, index })}
          canRaiseQuery={canRaiseQuery}
          onRaiseQuery={() => {
            setModal(null);
            onRaiseQuery(booking.bookingId);
          }}
        />
      )}
      {photos && (
        <PhotoViewer
          title={`${booking.vendorName} · photos`}
          photos={photos.list}
          index={photos.index}
          onIndex={(index) => setPhotos({ ...photos, index })}
          onClose={() => setPhotos(null)}
        />
      )}
    </article>
  );
}

/** Step times + every update, as tabs (prototype cardModal / Figma "Event day · Modal · States"). */
function VendorModal({
  booking,
  progress,
  updates,
  now,
  tab,
  onTab,
  onClose,
  onPhoto,
  canRaiseQuery,
  onRaiseQuery,
}: {
  booking: EDBooking;
  progress: EDVendorProgress;
  updates: EDUpdate[];
  now: number;
  tab: "timeline" | "updates";
  onTab: (tab: "timeline" | "updates") => void;
  onClose: () => void;
  onPhoto: (photos: string[], index: number) => void;
  canRaiseQuery: boolean;
  onRaiseQuery: () => void;
}) {
  const tabs = [
    { key: "timeline" as const, label: "Timeline" },
    { key: "updates" as const, label: "Updates", count: updates.length },
  ];
  return (
    <Dialog onClose={onClose} labelledBy={`vm-${booking.bookingId}`} width={560}>
      <header className="flex shrink-0 items-start justify-between gap-3 pb-3 pl-6 pr-4 pt-5">
        <div className="min-w-0">
          <h2 id={`vm-${booking.bookingId}`} className="text-[16px] font-semibold leading-6">
            {booking.packageName}
          </h2>
          <p className="text-[14px] leading-5 text-[#71717B]">{booking.vendorName}</p>
        </div>
        <CloseButton onClose={onClose} />
      </header>

      <div role="tablist" aria-label="Vendor details" className="mx-6 mb-4 flex shrink-0 gap-1 rounded-full bg-[#F4F4F5] p-1">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => onTab(t.key)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight" || e.key === "ArrowLeft") onTab(tab === "timeline" ? "updates" : "timeline");
            }}
            className={`flex h-9 flex-1 items-center justify-center gap-2 rounded-full text-[14px] font-medium transition-colors ${
              tab === t.key ? "bg-white text-[#030303] shadow-[0_1px_2px_rgba(0,0,0,0.06)]" : "text-[#3F3F47]"
            }`}
          >
            {t.label}
            {t.count != null && <small className="text-[12px] text-[#71717B]">{t.count}</small>}
          </button>
        ))}
      </div>

      <div role="tabpanel" className="min-h-[220px] flex-1 overflow-y-auto overscroll-contain px-5 sm:h-[344px] sm:flex-none">
        {tab === "timeline" ? (
          <ol className="grid pt-2">
            {progress.steps.map((step) => (
              <li key={step.key} className="grid grid-cols-[24px_minmax(0,1fr)_auto] items-center gap-3 py-2">
                <span className="grid place-items-center">
                  <StepGlyph state={step.state} />
                </span>
                <span className={`text-[14px] leading-5 ${step.state === "upcoming" ? "text-[#71717B]" : "font-medium text-[#030303]"}`}>
                  {step.label}
                </span>
                <time className="text-[12px] leading-[18px] text-[#71717B]">
                  {step.at == null
                    ? "—"
                    : step.state === "upcoming"
                      ? `about ${relativeClock(step.at, now)}`
                      : step.key === "service" && step.state === "current"
                        ? `since ${clock(step.at)}`
                        : relativeClock(step.at, now)}
                </time>
              </li>
            ))}
          </ol>
        ) : updates.length ? (
          <ul>
            {updates.map((u, i) => (
              <li key={u.id} className={i === 0 ? "pb-5 pt-2" : "border-t border-[#E4E4E7] py-5"}>
                <UpdateRow update={u} vendorImage={booking.image} vendorName={booking.vendorName} now={now} large onPhoto={onPhoto} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="grid justify-items-start gap-4 pt-2">
            <span className="grid size-14 place-items-center rounded-full bg-[#F4F4F5] text-[#3F3F47]">
              <MessageSquareText className="h-7 w-7" strokeWidth={1.5} />
            </span>
            <div>
              <p className="text-[16px] font-semibold leading-6">Nothing from {booking.vendorName} yet</p>
              <p className="mt-2 max-w-[36ch] text-[14px] leading-5 text-[#3F3F47]">
                Replies and updates from the vendor will appear here. You can raise a query any time while they’re working.
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="shrink-0 border-t border-[#E4E4E7] px-6 pb-5 pt-4">
        {canRaiseQuery ? (
          <button type="button" onClick={onRaiseQuery} className="text-[14px] font-semibold leading-5 text-[#030303] underline">
            Raise a query
          </button>
        ) : (
          <span className="block h-5" />
        )}
      </div>
    </Dialog>
  );
}

/** Full-size vendor photos with a thumbnail strip and arrow-key navigation. */
export function PhotoViewer({
  title,
  photos,
  index,
  onIndex,
  onClose,
}: {
  title: string;
  photos: string[];
  index: number;
  onIndex: (index: number) => void;
  onClose: () => void;
}) {
  const n = Math.min(Math.max(0, index), photos.length - 1);
  const go = (delta: number) => onIndex((n + delta + photos.length) % photos.length);
  return (
    <Dialog onClose={onClose} labelledBy="photo-viewer-title" width={720}>
      <div
        className="flex min-h-0 flex-1 flex-col"
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(1);
          if (e.key === "ArrowLeft") go(-1);
        }}
      >
        <header className="flex shrink-0 items-start justify-between gap-3 pb-3 pl-6 pr-4 pt-5">
          <div>
            <h2 id="photo-viewer-title" className="text-[16px] font-semibold leading-6">
              {title}
            </h2>
            <p className="text-[14px] leading-5 text-[#71717B]">Shared by the vendor from the venue</p>
          </div>
          <CloseButton onClose={onClose} />
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-5">
          <div className="relative grid aspect-[4/3] place-items-center overflow-hidden rounded-xl bg-[#F4F4F5]">
            <VendorPhoto src={photos[n]} alt={`Photo ${n + 1} of ${photos.length}`} className="size-full !object-contain" />
            {photos.length > 1 && (
              <>
                <button type="button" onClick={() => go(-1)} aria-label="Previous photo" className="absolute left-3 grid size-9 place-items-center rounded-full bg-white/90 shadow">
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button type="button" onClick={() => go(1)} aria-label="Next photo" className="absolute right-3 grid size-9 place-items-center rounded-full bg-white/90 shadow">
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}
          </div>
          <p className="mt-3 text-[12px] leading-[18px] text-[#71717B]">
            Photo {n + 1} of {photos.length}
          </p>
          {photos.length > 1 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {photos.map((src, i) => (
                <button
                  key={src + i}
                  type="button"
                  onClick={() => onIndex(i)}
                  aria-current={i === n}
                  aria-label={`Photo ${i + 1}`}
                  className={`size-14 overflow-hidden rounded-lg ${i === n ? "ring-2 ring-[#030303]" : "opacity-70"}`}
                >
                  <VendorPhoto src={src} className="size-full" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </Dialog>
  );
}
