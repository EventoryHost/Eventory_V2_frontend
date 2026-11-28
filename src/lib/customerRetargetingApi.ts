import { apiFetch } from "./apiClient";
import type { RecoveryPrompt } from "./customerRecoveryApi";

/**
 * Unified personalized popup — Eventory_V2_backend's /api/customer/retargeting.
 * The backend picks at most ONE campaign, in priority order:
 *   ABANDONED_CHECKOUT → RECENTLY_VIEWED → SIMILAR_EVENTS
 * and applies every frequency limit; the client only renders it and reports
 * what the customer did.
 *
 * ABANDONED_CHECKOUT is tracked and resumed through the existing recovery
 * endpoints (lib/customerRecoveryApi.ts); the browsing campaigns use the
 * /:campaignId/* endpoints below.
 */

export interface BrowsingItem {
  packageId: string;
  name: string | null;
  image: string | null;
  vendorType: string | null;
  variantType: string | null;
  eventCategories: string[];
  /** Current live price — shown as "from"; not a quote. */
  startingPrice: number | null;
  /** SIMILAR_EVENTS only: why it was suggested. */
  matchReasons?: ("same_category" | "shared_event_types" | "similar_price")[];
}

export interface RecentlyViewedPrompt {
  campaign: "RECENTLY_VIEWED";
  id: string;
  anchor: {
    packageId: string;
    name: string | null;
    available: true;
    /** The tier they viewed is gone; items[0] is a live sibling tier of the same package. */
    alternative: boolean;
    viewCount: number;
    lastViewedAt: string;
  };
  items: BrowsingItem[];
}

export interface SimilarEventsPrompt {
  campaign: "SIMILAR_EVENTS";
  id: string;
  anchor: {
    packageId: string;
    name: string | null;
    /** false = the package they viewed is no longer offered; items are alternatives. */
    available: boolean;
    vendorType: string | null;
    eventCategories: string[];
  };
  items: BrowsingItem[];
}

export type AbandonedCheckoutPrompt = Omit<RecoveryPrompt, "campaign"> & { campaign: "ABANDONED_CHECKOUT" };

export type RetargetingPrompt = AbandonedCheckoutPrompt | RecentlyViewedPrompt | SimilarEventsPrompt;

export async function getRetargetingPrompt() {
  const data = await apiFetch<{ status: "SUCCESS"; prompt: RetargetingPrompt | null }>("/customer/retargeting", {
    auth: true,
    cache: "no-store",
  });
  return data.prompt;
}

export async function recordRetargetingImpression(campaignId: string) {
  await apiFetch(`/customer/retargeting/${campaignId}/impression`, { method: "POST", auth: true });
}

export async function dismissRetargeting(campaignId: string) {
  await apiFetch(`/customer/retargeting/${campaignId}/dismiss`, { method: "POST", auth: true });
}

/** keepalive: fired right before navigating away, so it must survive the page change. */
export async function recordRetargetingClick(campaignId: string, packageId?: string) {
  await apiFetch(`/customer/retargeting/${campaignId}/click`, {
    method: "POST",
    auth: true,
    body: packageId ? { packageId } : {},
    keepalive: true,
  });
}
