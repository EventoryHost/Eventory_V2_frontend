"use client";

import { useState } from "react";
import { ApiError } from "@/lib/apiClient";
import { patchCheckoutSessionAlternateCoordinator } from "@/lib/customerCheckoutApi";

const FIELD =
  "w-full rounded-2xl border border-[#E4E4E7] bg-white px-3.5 py-3 font-figtree text-[16px] leading-6 text-[#030303] outline-none placeholder:text-[#9F9FA9] focus:border-brand-primary";

export type AlternateCoordinatorSectionProps = {
  /** "" until the checkout session has loaded — fields save silently once it's set. */
  sessionId: string;
  initialName: string;
  initialPhone: string;
  /** Called after a successful save so the caller can re-fetch validation/canContinue. */
  onSaved?: () => void;
};

/**
 * "Add Alternate Coordinator" — one day-of backup contact for the whole
 * order (CheckoutSession.alternateCoordinator, carried onto every Booking
 * this session produces at payment time). Saves on blur rather than on
 * every keystroke, same reasoning as a name field elsewhere in checkout —
 * a partial phone number mid-type would otherwise fail the backend's
 * 10-digit format check on every character.
 */
export default function AlternateCoordinatorSection({
  sessionId,
  initialName,
  initialPhone,
  onSaved,
}: AlternateCoordinatorSectionProps) {
  const [isEnabled, setIsEnabled] = useState(Boolean(initialName || initialPhone));
  const [altName, setAltName] = useState(initialName);
  const [altNumber, setAltNumber] = useState(initialPhone);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Same "hydrate once" pattern as EventTimingSection — the session's
  // alternateCoordinator loads asynchronously after this mounts, but
  // shouldn't clobber a value the customer is already editing on a later
  // refresh of the same page instance.
  const [hydrated, setHydrated] = useState(false);
  if (!hydrated && (initialName || initialPhone)) {
    setAltName(initialName);
    setAltNumber(initialPhone);
    setIsEnabled(true);
    setHydrated(true);
  }

  async function saveName() {
    if (!sessionId || altName === initialName || !altName.trim()) return;
    setSaving(true);
    setError(null);
    try {
      await patchCheckoutSessionAlternateCoordinator(sessionId, { name: altName.trim() });
      onSaved?.();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't save the coordinator's name.");
    } finally {
      setSaving(false);
    }
  }

  async function savePhone() {
    if (!sessionId || altNumber === initialPhone) return;
    // The backend 400s on anything but a 10-digit Indian mobile — save
    // whenever it's actually complete, otherwise wait until it is (an error
    // on every partial digit typed would be noise, not help).
    if (!/^\d{10}$/.test(altNumber)) return;
    setSaving(true);
    setError(null);
    try {
      await patchCheckoutSessionAlternateCoordinator(sessionId, { phone: altNumber });
      onSaved?.();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't save the coordinator's number.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="flex w-full max-w-[801px] flex-col gap-4 rounded-[16px] border border-[#E5E5E5] bg-[#FAFAFA] p-[15px] sm:bg-[#F4F4F5] sm:p-8"
      style={{ boxShadow: "0px 40px 40px 0px #00000005" }}
    >
      <label className="flex items-start gap-3">
        <input
          type="checkbox"
          checked={isEnabled}
          onChange={(e) => setIsEnabled(e.target.checked)}
          className="mt-0.5 h-5 w-5 shrink-0 rounded-[6px] border border-[#D4D4D8] accent-[#0F172A]"
        />
        <div className="flex flex-col gap-1">
          <span className="font-figtree text-[15px] font-semibold text-[#0F172A]">
            Add Alternate Coordinator
          </span>
          <span className="font-figtree text-[13px] font-normal leading-[18px] text-[#444748]">
            Alternate number incase you do not pickup or are not the primary
            site coordinator
          </span>
        </div>
      </label>

      {isEnabled && (
        <>
          <div className="grid grid-cols-1 gap-x-6 gap-y-6 border-t border-[#E5E5E5] pt-[25px] sm:grid-cols-2">
            <label className="flex w-full flex-col gap-2">
              <span className="font-figtree text-[14px] leading-5 font-medium text-[#3F3F47]">Alternate Coordinator Name</span>
              <input
                type="text"
                value={altName}
                onChange={(e) => setAltName(e.target.value)}
                onBlur={() => void saveName()}
                placeholder="Name"
                className={FIELD}
              />
            </label>

            <label className="flex w-full flex-col gap-2">
              <span className="font-figtree text-[14px] leading-5 font-medium text-[#3F3F47]">Alternative Coordinate Number</span>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={altNumber}
                onChange={(e) => setAltNumber(e.target.value.replace(/\D/g, "").slice(0, 10))}
                onBlur={() => void savePhone()}
                placeholder="+91 XXXXX XXXXX"
                className={FIELD}
              />
            </label>
          </div>

          {(error || saving) && (
            <p className={`font-figtree text-[12px] ${error ? "text-[#E7000B]" : "text-[#71717B]"}`}>
              {error ?? "Saving…"}
            </p>
          )}
        </>
      )}
    </div>
  );
}
