import { apiFetch } from "./apiClient";

/**
 * Abandoned-checkout recovery ("Still interested? Your booking is waiting!")
 * — Eventory_V2_backend's /api/customer/recovery. Every call requires a
 * logged-in customer; the backend scopes everything to that account.
 *
 * Eligibility (inactivity window, payment state, availability, dismissal
 * and impression caps) is decided entirely server-side — the client only
 * renders what it's given and reports what the customer did.
 */

export interface RecoveryItem {
  packageId: string;
  name: string | null;
  image: string | null;
  vendorType: string | null;
  eventType: string | null;
  date: string | null;
  timeSlot: string | null;
  guestCount: number | null;
  location: string | null;
  quantity: number;
  /** false = the vendor no longer shows this date as available. */
  dateAvailable: boolean | null;
}

export interface RecoveryPrompt {
  id: string;
  campaign: "abandoned_checkout";
  lastActivityAt: string;
  /** "failed" = a previous payment attempt didn't go through. */
  paymentState: "none" | "failed";
  items: RecoveryItem[];
  unavailableItemCount: number;
}

export type RecoveryResume =
  | { action: "checkout"; checkoutSessionId: string | null; unavailableItemCount: number }
  | { action: "package"; packageId: string; unavailableItemCount: number };

export async function getRecoveryPrompt() {
  const data = await apiFetch<{ status: "SUCCESS"; recovery: RecoveryPrompt | null }>("/customer/recovery", {
    auth: true,
    cache: "no-store",
  });
  return data.recovery;
}

export async function recordRecoveryImpression(recoveryId: string) {
  await apiFetch(`/customer/recovery/${recoveryId}/impression`, { method: "POST", auth: true });
}

export async function dismissRecovery(recoveryId: string) {
  await apiFetch(`/customer/recovery/${recoveryId}/dismiss`, { method: "POST", auth: true });
}

export async function resumeRecovery(recoveryId: string) {
  const data = await apiFetch<{ status: "SUCCESS"; resume: RecoveryResume }>(`/customer/recovery/${recoveryId}/resume`, {
    method: "POST",
    auth: true,
  });
  return data.resume;
}
