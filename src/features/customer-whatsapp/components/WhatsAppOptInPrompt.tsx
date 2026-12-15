"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, BellRing, CalendarCheck, CreditCard, Loader2, MessageCircle, X } from "lucide-react";
import { getWhatsAppConsent, setWhatsAppConsent } from "@/lib/customerWhatsAppApi";

// Asked of every signed-in customer who hasn't opted in. "Not now",
// "No thanks" or closing it hides it for the rest of this visit, and it
// asks again on the next one; only a yes ends it (the backend keeps the
// answer, so it holds across devices).
const SHOW_DELAY_MS = 3500;
// Another dialog (the retargeting popup, a modal) is open: look again later
// rather than stacking two.
const BUSY_RECHECK_MS = 5000;

// sessionStorage lasts for one visit: this tab, reloads included. A new
// tab or a later visit starts clean, so the question comes back.
const snoozeKey = (customerId: string) => `eventory_whatsapp_optin_snoozed:${customerId}`;

function snoozedThisVisit(customerId: string): boolean {
  try {
    return window.sessionStorage.getItem(snoozeKey(customerId)) === "1";
  } catch {
    return false;
  }
}

function snooze(customerId: string) {
  try {
    window.sessionStorage.setItem(snoozeKey(customerId), "1");
  } catch {
    // Storage blocked: it may ask again on reload, which is acceptable.
  }
}

const otherDialogOpen = (own: HTMLElement | null) =>
  Array.from(document.querySelectorAll('[role="dialog"][aria-modal="true"]')).some((el) => el !== own);

const BENEFITS = [
  { icon: CalendarCheck, text: "Booking confirmations and vendor replies" },
  { icon: CreditCard, text: "Payment receipts and due-date reminders" },
  { icon: BellRing, text: "A reminder the day before your event" },
];

/**
 * Asks a signed-in customer to turn on WhatsApp updates. Mount once in the
 * customer layout, keyed by customer id. Shown to every signed-in customer
 * who hasn't opted in — those already signed in, and those who said no
 * before, included — so the new feature reaches everyone. Only a yes
 * turns messages on. Without a verified phone the opt-in is still
 * recorded, and messages start once the number is verified. Account →
 * Settings and Profile Information have the on/off switch.
 */
export default function WhatsAppOptInPrompt({
  customerId,
  phone,
  isPhoneVerified,
  enabled,
}: {
  customerId: string | null;
  phone?: string;
  isPhoneVerified: boolean;
  enabled: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!enabled || !customerId || done) return;
    if (snoozedThisVisit(customerId)) return;

    let cancelled = false;
    let timer: number | undefined;

    const check = async () => {
      if (cancelled) return;
      if (document.visibilityState === "hidden" || otherDialogOpen(null)) {
        timer = window.setTimeout(check, BUSY_RECHECK_MS);
        return;
      }
      try {
        const consent = await getWhatsAppConsent();
        // Opted in: nothing to ask. Never answered or said no: ask again.
        if (cancelled || consent.optedIn) return;
        // The retargeting popup starts at 3s too; it may have opened
        // while this request was out.
        if (otherDialogOpen(null)) {
          timer = window.setTimeout(check, BUSY_RECHECK_MS);
          return;
        }
        setOpen(true);
      } catch {
        // Offline or signed out: try again on the next page load.
      }
    };

    timer = window.setTimeout(check, SHOW_DELAY_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [enabled, customerId, done]);

  const dismiss = useCallback(() => {
    if (saving) return;
    if (customerId) snooze(customerId);
    setOpen(false);
    setDone(true);
  }, [customerId, saving]);

  const answer = async (optIn: boolean) => {
    setSaving(true);
    setError(null);
    try {
      await setWhatsAppConsent(optIn, "settings");
      // A no is recorded (nothing is sent) and asked again next visit.
      if (!optIn && customerId) snooze(customerId);
      setOpen(false);
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save that. Try again.");
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    dialogRef.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") dismiss();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, dismiss]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[9999] flex items-end justify-center sm:items-center sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/50"
            onClick={dismiss}
          />
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            initial={{ opacity: 0, y: 32 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 32 }}
            transition={{ type: "spring", stiffness: 380, damping: 34 }}
            className="relative max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white shadow-xl sm:max-w-[420px] sm:rounded-3xl"
          >
            <button
              type="button"
              aria-label="Close"
              onClick={dismiss}
              disabled={saving}
              className="absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full text-neutral-secondary transition-colors hover:bg-black/5 hover:text-brand-950 disabled:opacity-60"
            >
              <X size={16} />
            </button>

            <div className="px-5 pt-6 pb-6 sm:px-6">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E7F8EE] text-[#128C4A]">
                <MessageCircle className="h-6 w-6" aria-hidden />
              </span>
              <h2 id={titleId} className="mt-4 font-figtree text-[20px] leading-tight font-bold text-brand-950">
                Get booking updates on WhatsApp?
              </h2>
              <p className="mt-1.5 font-figtree text-[13px] leading-relaxed text-neutral-secondary">
                {phone && isPhoneVerified ? (
                  <>
                    We&apos;ll message <span className="font-semibold text-brand-950">{phone}</span> about your bookings.
                    No promotions.
                  </>
                ) : (
                  "We'll message you about your bookings. No promotions."
                )}
              </p>
              {!isPhoneVerified && (
                <p className="mt-2 rounded-xl bg-neutral-subtle px-3 py-2 font-figtree text-[12px] leading-snug text-neutral-secondary">
                  Messages start once your mobile number is verified. You can{" "}
                  {phone ? "verify it" : "add it"} in{" "}
                  <Link href="/account/profile" onClick={dismiss} className="font-semibold text-brand-primary hover:underline">
                    Profile Information
                  </Link>
                  .
                </p>
              )}

              <ul className="mt-4 flex flex-col gap-2.5">
                {BENEFITS.map(({ icon: Icon, text }) => (
                  <li key={text} className="flex items-center gap-2.5 font-figtree text-[13px] text-brand-950">
                    <Icon className="h-4 w-4 shrink-0 text-brand-primary" aria-hidden />
                    {text}
                  </li>
                ))}
              </ul>

              {error && (
                <div
                  role="alert"
                  className="mt-4 flex items-start gap-2 rounded-xl bg-error-subtle px-3 py-2.5 font-figtree text-[13px] text-error-700"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                  <span>{error}</span>
                </div>
              )}

              <div className="mt-5 flex flex-col gap-2">
                <button
                  data-autofocus
                  type="button"
                  onClick={() => answer(true)}
                  disabled={saving}
                  aria-busy={saving}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-primary py-3 font-figtree text-[15px] font-bold text-white transition-opacity outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-brand-primary/40 focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-80"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                  Turn on WhatsApp updates
                </button>
                <button
                  type="button"
                  onClick={() => answer(false)}
                  disabled={saving}
                  className="w-full rounded-xl py-2.5 font-figtree text-[14px] font-semibold text-neutral-secondary transition-colors hover:text-brand-950 disabled:opacity-60"
                >
                  No thanks
                </button>
              </div>
              <p className="mt-3 text-center font-figtree text-[11px] leading-snug text-neutral-tertiary">
                You can change this anytime in Account → Settings.
              </p>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
