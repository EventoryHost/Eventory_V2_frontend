"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, X } from "lucide-react";
import { type AddressDraft } from "@/features/customer-account/components/AddressFormModal";
import { INDIAN_STATES } from "@/features/customer-account/data/indianStates";
import { suggestServiceLocations } from "@/lib/customerDiscoveryApi";

/** "Save this venue as" chips (Figma 3642:128093). "Other" asks for a name. */
const VENUE_TYPES = ["Venue", "Banquet", "Home", "Other"] as const;

const LABEL = "text-[14px] font-semibold leading-5 text-[#3F3F47]";
const INPUT =
  "h-12 w-full rounded-[14px] border border-[#EBEBED] bg-white px-[15px] text-[14px] leading-5 text-[#030303] outline-none placeholder:text-[#9F9FA9] focus:border-brand-primary";

type PincodeCheck =
  | { status: "idle" }
  | { status: "checking" }
  | { status: "ok"; cities: string[] }
  | { status: "unavailable" };

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex w-full flex-col gap-3">
      <span className={LABEL}>{label}</span>
      {children}
    </label>
  );
}

function initialType(label: string): { type: (typeof VENUE_TYPES)[number] | ""; name: string } {
  const match = VENUE_TYPES.find((type) => type !== "Other" && type.toLowerCase() === label.trim().toLowerCase());
  if (match) return { type: match, name: "" };
  // A label that isn't one of the chips is a custom venue name → "Other".
  return label.trim() ? { type: "Other", name: label.trim() === "Other" ? "" : label.trim() } : { type: "", name: "" };
}

/**
 * "Add New Address" as the contact page's venue picker shows it (Figma
 * 3642:128093 / 128159 / 128227): no phone or default switch, a pincode that
 * must be somewhere Eventory serves, a city pick, and a venue-name field when
 * "Other" is chosen. Shares the draft shape with the Account address form so
 * both save through the same profile PATCH.
 */
export default function VenueAddressModal({
  initial,
  isEditing,
  isBusy,
  onSave,
  onClose,
}: {
  initial: AddressDraft;
  isEditing: boolean;
  isBusy: boolean;
  onSave: (draft: AddressDraft) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<AddressDraft>(initial);
  const start = initialType(initial.label);
  const [type, setType] = useState<(typeof VENUE_TYPES)[number] | "">(start.type);
  const [venueName, setVenueName] = useState(start.name);
  const [pincodeCheck, setPincodeCheck] = useState<PincodeCheck>({ status: "idle" });
  const [error, setError] = useState<string | null>(null);

  function set<K extends keyof AddressDraft>(key: K, value: AddressDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  // Is this pincode somewhere Eventory serves? The same serviceable-locality
  // dataset the PDP's location box searches; a network failure doesn't block.
  const pincode = draft.pincode.trim();
  useEffect(() => {
    if (!/^\d{6}$/.test(pincode)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- derived from the typed pincode
      setPincodeCheck({ status: "idle" });
      return;
    }
    let cancelled = false;
    const controller = new AbortController();
    setPincodeCheck({ status: "checking" });
    suggestServiceLocations(pincode, controller.signal)
      .then((list) => {
        if (cancelled) return;
        const matches = list.filter((item) => item.pincode === pincode);
        if (matches.length === 0) {
          setPincodeCheck({ status: "unavailable" });
          return;
        }
        const cities = Array.from(new Set(matches.map((item) => item.city).filter(Boolean)));
        setPincodeCheck({ status: "ok", cities });
        setDraft((current) => (current.city || cities.length !== 1 ? current : { ...current, city: cities[0] }));
      })
      .catch(() => {
        if (!cancelled) setPincodeCheck({ status: "idle" });
      });
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [pincode]);

  const unavailable = pincodeCheck.status === "unavailable";
  const cityOptions = Array.from(
    new Set([...(pincodeCheck.status === "ok" ? pincodeCheck.cities : []), draft.city].filter(Boolean))
  );

  function handleSave() {
    if (unavailable) return;
    const hasAddress = [draft.line1, draft.line2, draft.city, draft.pincode].some((value) => value.trim());
    if (!hasAddress) {
      setError("Fill in at least one line of the address.");
      return;
    }
    if (type === "Other" && !venueName.trim()) {
      setError("Give this venue a name.");
      return;
    }
    setError(null);
    onSave({ ...draft, label: type === "Other" ? venueName.trim() : type });
  }

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      <div className="fixed inset-0 z-[9999] flex items-start justify-center overflow-y-auto p-4 max-md:items-end max-md:overflow-hidden max-md:p-0">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/50"
        />

        <motion.div
          role="dialog"
          aria-modal
          aria-label={isEditing ? "Edit address" : "Add new address"}
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          className="relative my-8 flex w-full max-w-[600px] flex-col gap-6 rounded-2xl border border-[#E4E4E7] bg-white p-5 max-md:my-0 max-md:max-h-[92dvh] max-md:max-w-none max-md:overflow-y-auto max-md:gap-0 max-md:rounded-b-none max-md:rounded-t-3xl max-md:border-0 max-md:p-0 max-md:shadow-[0_-8px_30px_#0303031f]"
        >
          {/* Phone: bottom sheet with a grab handle, like the location sheet (Figma 3647:130902). */}
          <div className="flex justify-center pt-2 md:hidden">
            <span className="h-1 w-10 rounded-sm bg-[#E4E4E7]" />
          </div>

          <div className="flex items-center justify-between max-md:px-4 max-md:py-3">
            <h2 className="text-[20px] font-semibold text-[#030303] max-md:leading-7">{isEditing ? "Edit Address" : "Add New Address"}</h2>
            <button type="button" onClick={onClose} aria-label="Close" className="text-[#030303]">
              <X className="h-[18px] w-[18px] max-md:hidden" />
              {/* eslint-disable-next-line @next/next/no-img-element -- static svg from Figma */}
              <img src="/images/customer/contact/close-circle.svg" alt="" width={28} height={28} className="size-7 md:hidden" />
            </button>
          </div>

          <div className="flex flex-col gap-4 max-md:border-t max-md:border-[#F4F4F5] max-md:px-4 max-md:pt-3 max-md:pb-4">
            <div className="flex flex-col gap-4">
              <Field label="Full Name">
                <input
                  value={draft.fullName}
                  onChange={(event) => set("fullName", event.target.value)}
                  placeholder="John Doe"
                  className={INPUT}
                />
              </Field>

              <Field label="Flat/House No., Building, Company/Appartment">
                <input
                  value={draft.line1}
                  onChange={(event) => set("line1", event.target.value)}
                  maxLength={200}
                  placeholder="e.g. Grand Ballroom, 2nd floor"
                  className={INPUT}
                />
              </Field>

              <Field label="Area/Street, Sector, Village">
                <input
                  value={draft.line2}
                  onChange={(event) => set("line2", event.target.value)}
                  maxLength={200}
                  placeholder="Panchasakha nagar"
                  className={INPUT}
                />
              </Field>

              <Field label="Landmark (optional)">
                <input
                  value={draft.landmark}
                  onChange={(event) => set("landmark", event.target.value)}
                  placeholder="Eg. Near Kasturba Hospital"
                  className={INPUT}
                />
              </Field>

              <div className="flex flex-col gap-3">
                <label htmlFor="venue-pincode" className={LABEL}>
                  Pincode
                </label>
                <div className="flex flex-col gap-1">
                  <input
                    id="venue-pincode"
                    inputMode="numeric"
                    value={draft.pincode}
                    onChange={(event) => set("pincode", event.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="23456"
                    aria-invalid={unavailable}
                    className={`${INPUT} ${unavailable ? "!border-[#C81E0D]" : ""}`}
                  />
                  {unavailable && (
                    <p className="text-[11px] leading-4 text-[#C81E0D]">Currently not available at this location.</p>
                  )}
                </div>
              </div>

              <div className="flex w-full items-start gap-4">
                <div className="flex min-w-0 flex-1">
                  <Field label="Town/ City">
                    <div className="relative">
                      <select
                        value={draft.city}
                        onChange={(event) => set("city", event.target.value)}
                        className={`${INPUT} appearance-none pr-10 font-medium ${draft.city ? "text-[#3F3F47]" : "text-[#71717B]"}`}
                      >
                        <option value="">Choose City</option>
                        {cityOptions.map((city) => (
                          <option key={city} value={city}>
                            {city}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#3F3F47]" />
                    </div>
                  </Field>
                </div>
                <div className="flex min-w-0 flex-1">
                  <Field label="State">
                    <div className="relative">
                      <select
                        value={draft.state}
                        onChange={(event) => set("state", event.target.value)}
                        className={`${INPUT} appearance-none pr-10 font-medium ${draft.state ? "text-[#3F3F47]" : "text-[#71717B]"}`}
                      >
                        <option value="">Choose a state</option>
                        {INDIAN_STATES.map((state) => (
                          <option key={state} value={state}>
                            {state}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#3F3F47]" />
                    </div>
                  </Field>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-3">
                <p className="text-[14px] font-semibold leading-5 text-[#71717B]">Save this venue as</p>
                <div className="flex flex-wrap items-center gap-3">
                  {VENUE_TYPES.map((option) => {
                    const isSelected = type === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setType(isSelected ? "" : option)}
                        aria-pressed={isSelected}
                        className={`rounded-[50px] px-3 py-1.5 text-[14px] leading-5 font-medium transition-colors ${
                          isSelected ? "bg-brand-primary text-[#FAFAFA]" : "bg-[#F4F4F5] text-[#71717B] hover:bg-[#E4E4E7]"
                        }`}
                      >
                        {option}
                      </button>
                    );
                  })}
                </div>
              </div>

              {type === "Other" && (
                <Field label="Venue name">
                  <input
                    value={venueName}
                    onChange={(event) => setVenueName(event.target.value)}
                    maxLength={60}
                    placeholder="E.g Suraj's venue"
                    className="h-14 w-full rounded-2xl border border-[#E4E4E7] bg-white px-3.5 text-[16px] leading-6 text-[#030303] outline-none placeholder:text-[#9F9FA9] focus:border-brand-primary"
                  />
                </Field>
              )}
            </div>
          </div>

          {error && <p className="text-[12px] leading-[18px] text-[#C81E0D] max-md:px-4">{error}</p>}

          <div className="flex w-full flex-col items-end gap-5 max-md:border-t max-md:border-[#F4F4F5] max-md:px-4 max-md:pt-4 max-md:pb-4">
            <span aria-hidden className="h-px w-full bg-[#E4E4E7] max-md:hidden" />
            <div className="flex items-center gap-5">
              <button
                type="button"
                onClick={onClose}
                className="rounded-[37px] px-6 py-3 text-[16px] leading-6 font-semibold text-[#71717B]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isBusy || unavailable}
                onClick={handleSave}
                className="rounded-[37px] bg-brand-primary px-6 py-3 text-[16px] leading-6 font-semibold text-[#FAFAFA] disabled:opacity-60"
              >
                {isBusy ? "Saving…" : "Save Address"}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>,
    document.body
  );
}
