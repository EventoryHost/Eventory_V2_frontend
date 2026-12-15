import { apiFetch } from "./apiClient";
import { getAccessToken } from "./customerSession";

/**
 * Server-side "Viewed Items" (Eventory_V2_backend's POST /api/customer/viewed,
 * ViewedItem model) — the account's own browsing history, used for
 * personalized suggestions (recently viewed / similar events).
 *
 * Logged-in customers only: a guest's views stay in this browser's
 * localStorage (lib/recentlyViewed.ts) and are never sent anywhere.
 * Best-effort — a failure never affects the page.
 */
export function recordViewedPackage(packageId: string) {
  if (!packageId || !getAccessToken()) return;
  apiFetch("/customer/viewed", { method: "POST", auth: true, body: { packageId } }).catch(() => {});
}
