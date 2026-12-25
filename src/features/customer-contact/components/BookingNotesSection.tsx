"use client";

import { useState } from "react";
import { patchCheckoutSessionBookingNote } from "@/lib/customerCheckoutApi";
import { ApiError } from "@/lib/apiClient";

export type BookingNotesSectionProps = {
  /** "" until the checkout session has loaded — Save is disabled until then. */
  sessionId: string;
  initialNote: string;
  /** Vendors on the order, for the phone header's "Shared to N vendors". */
  vendorCount?: number;
  /** Called after a successful save so the caller can re-fetch validation/canContinue. */
  onSaved?: () => void;
};

/**
 * "Booking Notes" — one note for the whole order, shared by every vendor.
 * Saved directly on the checkout session (CheckoutSession.bookingNote), NOT
 * the cart's own note field.
 *
 * REAL BUG FIXED here (2026-09-25): this used to call customerCartApi.ts's
 * setBookingNote (PUT /customer/cart/note) — the cart's own endpoint. Every
 * cart-mutating endpoint invalidates/cancels the customer's current checkout
 * session as a side effect (a cart edit can no longer be reflected in an
 * already-locked quote), so saving a note here was cancelling the very
 * session this Contact page was working inside of — the next action on the
 * page then 410'd with "This checkout session is cancelled — start a new
 * one." Now uses the session-scoped PATCH .../booking-note endpoint instead,
 * which touches nothing but this session.
 */
export default function BookingNotesSection({ sessionId, initialNote, vendorCount = 0, onSaved }: BookingNotesSectionProps) {
  const [note, setNote] = useState(initialNote);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  // Same "hydrate once" pattern as the other Contact-page sections — the
  // session's bookingNote loads asynchronously after this mounts.
  const [hydrated, setHydrated] = useState(false);
  if (!hydrated && initialNote) {
    setNote(initialNote);
    setHydrated(true);
  }

  async function handleSave() {
    if (!sessionId) return;
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      await patchCheckoutSessionBookingNote(sessionId, note);
      setSaved(true);
      onSaved?.();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't save your note.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="flex w-full max-w-[801px] flex-col gap-4 rounded-[24px] border border-[#E4E4E7] bg-[#FAFAFA] p-[14px] sm:rounded-[16px] sm:border-[#E5E5E5] sm:bg-[#F4F4F5] sm:p-8"
      style={{ boxShadow: "0px 40px 40px 0px #00000005" }}
    >
      <div className="flex flex-col gap-1">
        {/* Phone header: note icon + title, with who it's shared with (Figma 3647:130577). */}
        <div className="flex items-center justify-between sm:hidden">
          <span className="flex items-center gap-3 font-figtree text-[16px] leading-6 font-semibold text-[#0F172A]">
            {/* eslint-disable-next-line @next/next/no-img-element -- static svg from Figma */}
            <img src="/images/customer/contact/note.svg" alt="" width={20} height={20} className="size-5" />
            Booking Note
          </span>
          {vendorCount > 0 && (
            <span className="rounded-[21px] bg-white px-3 py-[5px] font-figtree text-[12px] leading-[14px] font-medium tracking-[-0.24px] text-[#030303]">
              Shared to {vendorCount} {vendorCount === 1 ? "vendor" : "vendors"}
            </span>
          )}
        </div>
        <span className="font-figtree text-[15px] font-semibold text-[#0F172A] max-sm:hidden">Booking Notes</span>
        <span className="font-figtree text-[13px] font-normal leading-[18px] text-[#444748] max-sm:hidden">
          Anything every vendor on this booking should know — timing, access, or special requests.
        </span>
      </div>

      <textarea
        value={note}
        onChange={(e) => {
          setNote(e.target.value);
          setSaved(false);
        }}
        placeholder="Add a note for this booking…"
        rows={3}
        className="w-full resize-none rounded-[12px] border border-[#E4E4E7] max-sm:h-[95px] sm:rounded-[8px] sm:border-[#D4D4D8] bg-white px-4 py-3 font-figtree text-[15px] text-[#101828] outline-none transition-colors placeholder:text-[#9CA3AF] focus:border-[#0F172A]"
      />

      <div className="flex items-center justify-between gap-3">
        <span className="font-figtree text-[12px] font-normal text-[#71717B]">
          {error ? <span className="text-[#E7000B]">{error}</span> : saved ? "Saved." : null}
        </span>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving || note === initialNote}
          className="flex h-10 shrink-0 items-center justify-center rounded-full bg-[#0F172A] px-5 font-figtree text-[13px] font-semibold text-white max-sm:h-auto max-sm:bg-[#09090B] max-sm:px-3 max-sm:py-1.5 max-sm:text-[12px] max-sm:leading-[18px] max-sm:font-normal transition-opacity disabled:opacity-40"
        >
          {saving ? "Saving…" : "Save note"}
        </button>
      </div>
    </div>
  );
}
