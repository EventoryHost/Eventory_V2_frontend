"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  getWhatsAppConsent,
  setWhatsAppConsent,
  type WhatsAppConsent,
  type WhatsAppConsentSource,
} from "@/lib/customerWhatsAppApi";

/**
 * The WhatsApp updates switch, on Account → Settings and on Profile
 * Information — where customers turn them on or off (the popup only asks).
 * Reads and writes the consent route directly, so it always shows what the
 * backend will act on. [source] records which page the change came from.
 */
export default function WhatsAppConsentToggle({
  phone,
  source,
}: {
  phone?: string;
  source: Extract<WhatsAppConsentSource, "settings" | "profile">;
}) {
  const [consent, setConsent] = useState<WhatsAppConsent | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getWhatsAppConsent()
      .then((value) => !cancelled && setConsent(value))
      .catch(() => !cancelled && setLoadFailed(true));
    return () => {
      cancelled = true;
    };
    // Re-read when the number changes: consent is tied to the number.
  }, [phone]);

  const toggle = async () => {
    if (!consent || saving) return;
    setSaving(true);
    setError(null);
    setWarning(null);
    try {
      const result = await setWhatsAppConsent(!consent.optedIn, source);
      setConsent(result.consent);
      if (result.warning) setWarning(result.warning);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save that. Try again.");
    } finally {
      setSaving(false);
    }
  };

  const on = Boolean(consent?.optedIn);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <span id="whatsapp-updates-label" className="text-[14px] leading-5 text-[#71717B]">
            WhatsApp Updates
          </span>
          <span className="text-[14px] leading-5 text-[#030303]">
            Booking, payment and event-day updates on WhatsApp
          </span>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-labelledby="whatsapp-updates-label"
          onClick={toggle}
          disabled={!consent || saving}
          className={`relative mt-1 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/40 focus-visible:ring-offset-2 disabled:opacity-60 ${
            on ? "bg-brand-primary" : "bg-[#D4D4D8]"
          }`}
        >
          <span
            className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
              on ? "translate-x-[22px]" : "translate-x-[2px]"
            }`}
          />
        </button>
      </div>
      {consent && !consent.isPhoneVerified && (
        <p className="text-[12px] leading-[18px] text-[#71717B]">
          {source === "profile" ? (
            "Add and verify your mobile number above to receive these messages."
          ) : (
            <>
              Add and verify your mobile number in{" "}
              <Link href="/account/profile" className="font-medium text-brand-primary hover:underline">
                Profile Information
              </Link>{" "}
              to receive these messages.
            </>
          )}
        </p>
      )}
      {loadFailed && (
        <p className="text-[12px] leading-[18px] text-[#C81E0D]">Couldn&apos;t load this setting. Refresh to try again.</p>
      )}
      {warning && <p className="text-[12px] leading-[18px] text-[#71717B]">{warning}</p>}
      {error && <p className="text-[12px] leading-[18px] text-[#C81E0D]">{error}</p>}
    </div>
  );
}
