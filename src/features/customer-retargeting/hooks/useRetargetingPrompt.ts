"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError } from "@/lib/apiClient";
import { clearCheckoutSessionId, setCheckoutSessionId } from "@/lib/checkoutSession";
import { dismissRecovery, recordRecoveryImpression, resumeRecovery } from "@/lib/customerRecoveryApi";
import {
  dismissRetargeting,
  getRetargetingPrompt,
  recordRetargetingClick,
  recordRetargetingImpression,
  type RetargetingPrompt,
} from "@/lib/customerRetargetingApi";
import { resolveVendorCategory } from "@/lib/vendorType";

/**
 * Drives the personalized popup for one logged-in customer — whichever
 * campaign the backend picked (abandoned checkout, recently viewed, or
 * similar events; never more than one).
 *
 * Frequency control is split on purpose:
 *   - the backend owns the real rules (priority, inactivity, per-campaign
 *     and customer-wide cooldowns, daily caps), so they hold across devices;
 *   - sessionStorage only holds per-tab UI state: "checked recently" (no
 *     repeat API calls while browsing) and "already shown in this session"
 *     (never re-interrupt with the same popup in the same visit).
 * Booking state and browsing history never live here.
 */

/** Wait this long after landing before checking, so it never pops on load. */
const SHOW_DELAY_MS = 3000;
/**
 * Re-check this often while the tab is open and visible. Visits are short
 * (10-15 minutes), so something that becomes eligible mid-visit should
 * surface within a couple of minutes. One light GET; skipped while the tab
 * is hidden, stopped once a popup is shown.
 */
const RECHECK_INTERVAL_MS = 2 * 60 * 1000;

const checkedKey = (customerId: string) => `eventory_retargeting_checked:${customerId}`;
const handledKey = (customerId: string) => `eventory_retargeting_handled:${customerId}`;
const promptKey = (prompt: RetargetingPrompt) => `${prompt.campaign}:${prompt.id}`;

function readSession(key: string): string | null {
  try {
    return window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeSession(key: string, value: string) {
  try {
    window.sessionStorage.setItem(key, value);
  } catch {
    // Storage blocked (private mode etc.) — the backend caps still apply.
  }
}

function handledKeys(customerId: string): string[] {
  try {
    const parsed: unknown = JSON.parse(readSession(handledKey(customerId)) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}

function markHandled(customerId: string, key: string) {
  const keys = handledKeys(customerId);
  if (!keys.includes(key)) writeSession(handledKey(customerId), JSON.stringify([...keys, key].slice(-30)));
}

/** A "recently viewed" popup about the very package page they're on adds nothing. */
function isRedundantHere(prompt: RetargetingPrompt) {
  return prompt.campaign === "RECENTLY_VIEWED" && prompt.items.some((i) => window.location.pathname === `/packages/${i.packageId}`);
}

/** Listing page for "Explore Similar Events": same category, and the event type when known. */
export function similarListingHref(prompt: RetargetingPrompt) {
  if (prompt.campaign !== "SIMILAR_EVENTS") return "/packages";
  const params = new URLSearchParams();
  const category = resolveVendorCategory(prompt.anchor.vendorType)?.category;
  if (category && category !== "all") params.set("category", category);
  const eventType = prompt.anchor.eventCategories[0];
  if (eventType) params.set("eventType", eventType);
  const query = params.toString();
  return query ? `/packages?${query}` : "/packages";
}

export type ResumeError = { kind: "payment_pending" | "already_booked" | "unavailable" | "network"; message: string };

export function useRetargetingPrompt({ customerId, enabled }: { customerId: string | null; enabled: boolean }) {
  const router = useRouter();
  const [prompt, setPrompt] = useState<RetargetingPrompt | null>(null);
  const [open, setOpen] = useState(false);
  const [resuming, setResuming] = useState(false);
  const [resumeError, setResumeError] = useState<ResumeError | null>(null);
  const busyRef = useRef(false);

  // State is per customer: the caller keys this component by customerId, so
  // a logout or account switch remounts it with nothing carried over.
  useEffect(() => {
    if (!enabled || !customerId) return;

    let cancelled = false;
    let timer: number | undefined;

    const schedule = (ms: number) => {
      timer = window.setTimeout(check, ms);
    };

    async function check() {
      if (cancelled || !customerId) return;
      if (document.visibilityState === "hidden") return schedule(RECHECK_INTERVAL_MS);
      writeSession(checkedKey(customerId), String(Date.now()));
      try {
        const next = await getRetargetingPrompt();
        if (cancelled) return;
        if (next && next.items.length > 0 && !handledKeys(customerId).includes(promptKey(next)) && !isRedundantHere(next)) {
          setPrompt(next);
          setOpen(true);
          markHandled(customerId, promptKey(next));
          const record = next.campaign === "ABANDONED_CHECKOUT" ? recordRecoveryImpression : recordRetargetingImpression;
          record(next.id).catch(() => {});
          return; // shown — stop checking on this page
        }
      } catch {
        // A failed check just means no popup this time — never surface an
        // error for something the customer didn't ask for.
      }
      schedule(RECHECK_INTERVAL_MS);
    }

    // Shared across page navigations in this tab, so moving between pages
    // doesn't fire an extra request each time.
    const lastChecked = Number(readSession(checkedKey(customerId)) ?? 0);
    const sinceLastCheck = Date.now() - lastChecked;
    schedule(Math.max(SHOW_DELAY_MS, lastChecked ? RECHECK_INTERVAL_MS - sinceLastCheck : 0));

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [customerId, enabled]);

  const dismiss = useCallback(() => {
    if (busyRef.current || !prompt) return;
    setOpen(false);
    // After a failed resume the popup is simply closed, not "dismissed".
    if (resumeError) return;
    const record = prompt.campaign === "ABANDONED_CHECKOUT" ? dismissRecovery : dismissRetargeting;
    record(prompt.id).catch(() => {});
  }, [prompt, resumeError]);

  /** ABANDONED_CHECKOUT: "Continue Booking" — re-validated server-side first. */
  const resume = useCallback(async () => {
    if (!prompt || prompt.campaign !== "ABANDONED_CHECKOUT" || busyRef.current) return;
    busyRef.current = true;
    setResuming(true);
    setResumeError(null);
    try {
      const result = await resumeRecovery(prompt.id);
      if (result.action === "checkout") {
        if (result.checkoutSessionId) setCheckoutSessionId(result.checkoutSessionId);
        // No live session: the checkout page builds a fresh one from the
        // restored cart selection, re-locking price and re-checking availability.
        else clearCheckoutSessionId();
        router.push("/booking-summary");
      } else {
        router.push(`/packages/${result.packageId}`);
      }
      setOpen(false);
    } catch (err) {
      const code = err instanceof ApiError ? err.code : undefined;
      const message = err instanceof ApiError ? err.message : "We couldn't reach Eventory. Check your connection and try again.";
      if (code === "PAYMENT_PENDING") setResumeError({ kind: "payment_pending", message });
      else if (code === "ALREADY_BOOKED") setResumeError({ kind: "already_booked", message });
      else if (err instanceof ApiError && (err.status === 410 || err.status === 404)) setResumeError({ kind: "unavailable", message });
      else setResumeError({ kind: "network", message });
    } finally {
      busyRef.current = false;
      setResuming(false);
    }
  }, [prompt, router]);

  /**
   * Browsing campaigns: open one suggested package, or (no packageId) the
   * main CTA — the package itself for RECENTLY_VIEWED, the filtered listing
   * for SIMILAR_EVENTS. Just navigation: no checkout state is touched.
   */
  const explore = useCallback(
    (packageId?: string) => {
      if (!prompt || prompt.campaign === "ABANDONED_CHECKOUT" || busyRef.current) return;
      busyRef.current = true;
      const target =
        packageId ?? (prompt.campaign === "RECENTLY_VIEWED" ? prompt.items[0]?.packageId : undefined);
      recordRetargetingClick(prompt.id, target).catch(() => {});
      setOpen(false);
      router.push(target ? `/packages/${target}` : similarListingHref(prompt));
      busyRef.current = false;
    },
    [prompt, router]
  );

  return { prompt, open, resuming, resumeError, dismiss, resume, explore, close: () => setOpen(false) };
}
