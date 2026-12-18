"use client";

import { useState } from "react";
import { emFirst, emLabel } from "../../assistant/bookingAnswers";
import type { BookingHelpPackage } from "../../hooks/useBookingHelpData";
import HelpButton from "../HelpButton";
import HelpTextField from "../HelpTextField";
import type { BookingChangeKind } from "./BookingDoor";
import { changeWindow } from "./BookingDoor";
import { Banner } from "./ui";

// "Can I change this?" (Figma Panel/Booking 07–09) — guest count,
// reschedule, venue. Inside the free-change window (from the package's
// cancellation template) it takes the new value and sends it to the Event
// Manager, who confirms it with the vendor(s); a revised proposal follows.
// After the window the booking can't be changed: it says so, and points
// back to My booking, where cancelling is still open.
export const CHANGE_TITLE: Record<BookingChangeKind, string> = {
  guests: "Change guest count",
  resched: "Reschedule",
  venue: "Change venue",
  custom: "Customise package contents",
};

type Props = {
  kind: BookingChangeKind;
  packages: BookingHelpPackage[];
  emName: string | null;
  guestsLabel?: string;
  onSend: (input: { topic: string; text: string; details: string[] }) => Promise<void>;
  /** Back to the My booking door. */
  onBack: () => void;
  /** The chat the request went to. */
  onOpenChat: () => void;
};

const todayIso = () => {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const when = (iso: string) => {
  const d = new Date(iso);
  return `${d.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}, ${d
    .toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true })
    .toUpperCase()}`;
};

export default function BookingChange({ kind, packages, emName, guestsLabel, onSend, onBack, onOpenChat }: Props) {
  const [guests, setGuests] = useState("");
  const [date, setDate] = useState("");
  const [venue, setVenue] = useState("");
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { free, until } = changeWindow(packages);
  const names = packages.map((p) => p.vendorName ?? p.name).join(" and ");
  const one = packages.length === 1;
  const em = emLabel(emName);

  const value = kind === "guests" ? guests.trim() : kind === "resched" ? date : venue.trim();
  const ready = !sending && Boolean(value) && (kind !== "guests" || Number(guests) > 0);
  const describe = {
    guests: `Tell us the new guest count. ${names} ${one ? "confirms" : "confirm"} it, since it can change the price.`,
    resched: `Pick a new date. ${names} ${one ? "has" : "have"} to confirm ${one ? "it’s" : "they’re"} free.`,
    venue: `Add the new venue. ${names} ${one ? "has" : "have"} to confirm ${one ? "it" : "they"} can set up there.`,
    custom: "",
  }[kind];

  const send = async () => {
    if (!ready) return;
    setSending(true);
    setError(null);
    const line =
      kind === "guests"
        ? `New guest count: ${guests.trim()}`
        : kind === "resched"
          ? `New date: ${new Date(`${date}T00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" })}`
          : `New venue: ${venue.trim()}`;
    try {
      await onSend({
        topic: CHANGE_TITLE[kind],
        text: note.trim() ? `${line}. ${note.trim()}` : line,
        details: [line, `Packages: ${packages.map((p) => `${p.name} (${p.reference})`).join("; ")}`, "Inside the free-change window"],
      });
      setSent(true);
    } catch {
      setError("We couldn’t send that. Check your connection and try again.");
      setSending(false);
    }
  };

  const field =
    "w-full rounded-[12px] border border-[#e4e4e7] px-3.5 py-[11px] text-[14px] leading-[20px] text-[#030303] outline-none placeholder:text-[#9f9fa9] focus:border-[#030303]";

  // Free changes are over: nothing to send.
  if (!free)
    return (
      <div className="flex w-full flex-col gap-5 px-4 pb-6 pt-4 font-figtree">
        <Banner tone="warn" icon="/images/customer/help/clock-warn.svg">
          <b className="font-semibold">No, this can’t be changed now.</b>{" "}
          {until ? `Free changes ended on ${when(until)}, and ` : ""}
          {names} {one ? "has" : "have"} started preparing.
        </Banner>
        <p className="text-[14px] leading-[20px] text-[#71717b]">
          Your booking stays as it is. If you no longer need a package, you can cancel it from My booking.
        </p>
        <HelpButton variant="secondary" size="md" className="w-full" onClick={onBack}>
          Back to My booking
        </HelpButton>
      </div>
    );

  if (sent)
    return (
      <div className="flex w-full flex-col gap-5 px-4 pb-6 pt-4 font-figtree">
        <div className="flex flex-col gap-3 rounded-[16px] border border-[#e4e4e7] px-4 py-3.5">
          <p className="flex items-center gap-2 text-[14px] font-semibold leading-[20px] text-[#030303]">
            <span className="flex size-5 shrink-0 items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/customer/help/tick.svg" alt="" width={14} height={10} className="block" />
            </span>
            Request sent
          </p>
          <p className="text-[14px] leading-[20px] text-[#71717b]">
            {em.charAt(0).toUpperCase() + em.slice(1)} confirms it with {names}. A revised proposal will be sent to you, and
            you’ll review and accept it on your booking page.
          </p>
          <button type="button" onClick={onOpenChat} className="self-start text-[12px] font-medium leading-[18px] text-[#030303] underline underline-offset-2">
            See it in your chat
          </button>
        </div>
        <HelpButton variant="tertiary" size="md" className="w-full rounded-[12px]" onClick={onBack}>
          Back to My booking
        </HelpButton>
      </div>
    );

  return (
    <div className="flex w-full flex-col gap-5 px-4 pb-6 pt-4 font-figtree">
      <Banner tone="info" icon="/images/customer/help/shield-info.svg">
        <b className="font-semibold">Yes, you can still change this.</b> Free changes are open until {until ? when(until) : "the cut-off"}.
      </Banner>
      <p className="text-[14px] leading-[20px] text-[#71717b]">{describe}</p>

      {kind === "guests" && (
        <HelpTextField
          type="number"
          inputMode="numeric"
          min={1}
          placeholder={guestsLabel ? `Now ${guestsLabel}` : "New guest count"}
          value={guests}
          onChange={(e) => setGuests(e.target.value.replace(/\D/g, "").slice(0, 5))}
          leftIcon={null}
          aria-label="New guest count"
        />
      )}
      {kind === "resched" && (
        <input type="date" min={todayIso()} value={date} onChange={(e) => setDate(e.target.value)} aria-label="New date" className={field} />
      )}
      {kind === "venue" && (
        <HelpTextField
          placeholder="Venue name and area"
          value={venue}
          onChange={(e) => setVenue(e.target.value)}
          leftIcon={null}
          aria-label="New venue"
        />
      )}
      <textarea
        value={note}
        maxLength={500}
        onChange={(e) => setNote(e.target.value)}
        placeholder={`Anything ${em} should know? (optional)`}
        aria-label="Note"
        className={`min-h-[72px] resize-y py-3 ${field}`}
      />
      <p className="text-[14px] leading-[20px] text-[#71717b]">
        The vendor{one ? "" : "s"} {one ? "replies" : "reply"} with a revised proposal and price. Nothing changes until you accept it.
      </p>
      {error && (
        <p role="alert" className="-mt-2 text-[12px] leading-[18px] text-[#c81e0d]">
          {error}
        </p>
      )}
      <HelpButton size="md" className="w-full disabled:opacity-45" disabled={!ready} onClick={() => void send()}>
        {sending ? "Sending…" : `Send to ${emFirst(emName) ?? "the Event Manager team"}`}
      </HelpButton>
    </div>
  );
}
