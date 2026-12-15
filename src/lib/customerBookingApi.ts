import { apiFetch } from "./apiClient";
import { apiUrl } from "./api";
import { getAccessToken } from "./customerSession";
import type { RawCustomizeRequest as CartCustomizeRequest } from "./customerCartApi";

// Raw shapes returned by /api/customer/bookings/:bookingId (Eventory_V2_backend
// customerBookingController.js's getBookingDetail) — the "My Bookings" /
// booking-detail read model. Populated vendorId uses PUBLIC_VENDOR_FIELDS
// (same whitelist as vendorPublicApi.ts's getVendorPublic), but via a raw
// Mongoose populate().select() rather than that controller's own response
// shaping — id/_id are both optional here since which one actually comes
// through hasn't been confirmed against a live populate.
export interface RawBookingVendor {
  id?: string;
  _id?: string;
  /** What PUBLIC_VENDOR_FIELDS actually projects — pocName is not in that list. */
  businessName?: string;
  // Customer-facing surfaces never show the vendor's business name — only
  // the vendor's own name. businessName has been dropped from this response
  // entirely, not just left empty.
  pocName?: string;
  profilePicture?: string;
  rating?: number;
  reviewsCount?: number;
  bookingsPerYear?: string;
}

export interface RawBookingMilestone {
  _id: string;
  title: string;
  percentage: number | null;
  amount: number;
  dueDate: string | null;
  status: "Pending" | "PaymentDue" | "Received";
  receivedDate: string | null;
  /** Set on the milestone collecting an approved event-day extra charge. */
  extraChargeId?: string | null;
}

/**
 * An event-day extra charge, as the customer sees it (backend
 * extraChargeService.customerChargeView). Only Approved charges are part of
 * the booking's money — via their own milestone (milestoneId).
 */
export interface RawExtraCharge {
  _id: string;
  title: string;
  reason: string | null;
  proofPhotos: string[];
  /** The vendor's price before GST. */
  amount: number;
  taxRatePct: number;
  /** The package's GST is inclusive: nothing was added. */
  taxIncluded: boolean;
  tax: number;
  /** What the customer approves and pays. */
  total: number;
  status: "Pending" | "Approved" | "OnHold" | "Removed" | "Withdrawn";
  raisedBy: "Vendor" | "Admin";
  raisedAt: string;
  decidedBy: "Customer" | "Admin" | "Vendor" | null;
  decidedAt: string | null;
  heldAt: string | null;
  holdTicket: string | null;
  milestoneId: string | null;
  paid: boolean;
}

export interface RawBookingPackageSnapshot {
  name?: string;
  price?: number;
  image?: string;
  vendorType?: string;
  variantType?: string;
}

/** Pending until the vendor decides; the timeline gates on this. */
export type RawRequestStatus = "Pending" | "Accepted" | "Rejected";

export interface RawCustomizeRequest {
  /** Stable since 2026-09-22 — absent on a request that hasn't been saved yet. */
  _id?: string;
  setupId: string;
  itemId: string;
  requestType: "change" | "add" | "remove";
  label: string;
  quantity: number | null;
  type: string | null;
  colours: string[];
  volume: string | null;
  /** The vendor's decision on this one item. Absent on bookings made before the field existed. */
  status?: RawRequestStatus;
  /** When the vendor decided it. */
  respondedAt?: string | null;
  /** Set on follow-up requests sent from Review Proposal; null on ones carried from checkout. */
  requestedAt?: string | null;
  /** The vendor's optional reason, only set while the request is Rejected. */
  vendorNote?: string | null;
}

/**
 * The customer's answer to the vendor's decisions (Booking.proposalResponse).
 * A null status means the vendor's latest decisions haven't been answered —
 * the backend clears it whenever the vendor decides a request.
 */
export interface RawProposalResponse {
  status: "Accepted" | "ChangesRequested" | null;
  respondedAt: string | null;
}

/**
 * The older "customer asks to add/remove an item, vendor decides" list. A
 * different shape from customizeRequests and kept separate backend-side,
 * but it carries the same Pending/Accepted/Rejected decision, so the
 * timeline has to honour both.
 */
export interface RawChangeRequest {
  _id?: string;
  changeType?: "Add" | "Remove";
  category?: string;
  item?: string;
  qty?: number;
  status?: RawRequestStatus;
  requestedAt?: string | null;
  respondedAt?: string | null;
  /** The vendor's optional reason, only set while the request is Rejected. */
  vendorNote?: string | null;
}

/**
 * One add-on the booking was placed with (Booking.selectedAddOns). Carries
 * what was bought and for how much; the add-on's image/category live on the
 * package it came from, not here.
 */
export interface RawSelectedAddOn {
  addOnId: string | null;
  name: string;
  price: number;
  quantity: number;
}

export interface RawBooking {
  _id: string;
  bookingId: string;
  vendorId: RawBookingVendor | string;
  packageId: string;
  customer: { name: string; phone: string | null; email: string | null };
  eventType: string | null;
  eventDate: string;
  guestRange: { min: number | null; max: number | null };
  location: string | null;
  /** Free-text event window, e.g. "01 : 30 PM" — the model stores strings. */
  startTime: string | null;
  endTime: string | null;
  /** Map deep-link behind "See on map", when the customer supplied one. */
  mapLink: string | null;
  packageSnapshot: RawBookingPackageSnapshot | null;
  paymentType: "FreeBooking" | "AdvancePaid" | "FullPaid";
  status: "NewBooking" | "Viewed" | "InDiscussion" | "Confirmed" | "Declined" | "Cancelled" | "Completed";
  paymentMilestones: RawBookingMilestone[];
  totalAmount: number;
  totalReceived: number;
  /** Eventory's Service & security fee (GST included), frozen at checkout. Checkout folds it into the last milestone. */
  convenienceFee?: number | null;
  notes: string | null;
  /** Status transition trail — the only status timestamps the model keeps. */
  confirmedAt: string | null;
  declinedAt: string | null;
  cancelledAt: string | null;
  /**
   * PDP "Customize items" workshop requests, carried unchanged from cart ->
   * checkout -> booking. setupId/itemId point back into the package's own
   * setups and items (the ids the workshop generated).
   */
  customizeRequests?: RawCustomizeRequest[];
  /** The older add/remove request list — carries the same vendor decision, so progress has to honour it too. */
  changeRequests?: RawChangeRequest[];
  /** Empty on vendor-created bookings, which never go through a cart. */
  selectedAddOns?: RawSelectedAddOn[];
  /** Absent on bookings stored before the field existed — read as unanswered. */
  proposalResponse?: RawProposalResponse | null;
  /**
   * Bumped every time the vendor saves a change to decisions, pricing or
   * milestones. Accept Proposal sends back the version the customer saw, so
   * a proposal the vendor revised meanwhile can't be accepted blind.
   */
  proposalVersion?: number;
  /** When the vendor last sent (revised) the proposal. */
  proposalSentAt?: string | null;
  cancelledBy?: RawCancelledBy;
  /** Set by the admin side; null until an Event Manager is assigned. */
  assignedEmName?: string | null;
  /** What a customer cancellation owes; the team moves `status` along. */
  refund?: RawBookingRefund | null;
  /** Event day: when the vendor checked in, finished setup, cleared up. */
  checkedInAt?: string | null;
  setupCompletedAt?: string | null;
  teardownCompletedAt?: string | null;
  /** The vendor's on-ground contact for the day. */
  groundStaff?: { name: string; phone: string } | null;
  /** Proof-of-setup photo URLs the vendor submitted with setup done. */
  setupPhotos?: string[];
  /** When the vendor asked for the balance on the day (milestones then read PaymentDue). */
  paymentRequestedAt?: string | null;
  /** Changes the customer asked for on the day, and the vendor's latest answer to each. */
  dayRequests?: RawDayRequest[];
  /** Issues raised on the booking (by the customer, the vendor, or from a Help report). */
  issues?: RawBookingIssue[];
  /** Event-day extra charges the vendor raised. */
  extraCharges?: RawExtraCharge[];
  /**
   * The customer event this booking belongs to — shared by every booking
   * from one checkout. null for bookings made outside checkout.
   */
  eventGroupId?: string | null;
  createdAt: string;
}

export interface RawDayRequest {
  _id: string;
  text: string;
  addedAt: string;
  status: "Pending" | "Updated";
  update: { message: string | null; photos: string[]; sentAt: string } | null;
}

export interface RawBookingIssue {
  _id: string;
  category: string;
  description: string;
  raisedBy: "Vendor" | "Customer";
  status: "Open" | "Resolved";
  raisedAt: string;
  resolvedAt: string | null;
}

export interface RawBookingRefund {
  paid: number;
  /** null = the team decides. */
  amount: number | null;
  charges: number | null;
  policy: string | null;
  status: "team_review" | "pending" | "started" | "completed" | "none";
  startedAt: string | null;
  completedAt: string | null;
}

/** From the package's cancellation template (backend utils/cancellationTerms.js). */
export interface CancellationTerms {
  policy: "flexible" | "standard" | "strict" | "custom";
  policyTitle: string | null;
  paid: number;
  /** null = the team decides. */
  refund: number | null;
  charges: number | null;
  teamDecides: boolean;
  /** Full refund (and free changes) until then; null for strict/custom. */
  freeUntil: string | null;
  freeNow: boolean;
  noRefundFrom: string | null;
  /** Online cancelling closes then (11:59 PM IST the day before). */
  selfCancelUntil: string | null;
  canSelfCancel: boolean;
}

/** GET /customer/bookings/:id/cancellation-preview — the cost of cancelling now. */
export async function getCancellationPreview(bookingId: string) {
  return apiFetch<{
    status: "SUCCESS";
    bookingId: string;
    cancellable: boolean;
    terms: CancellationTerms;
    refund: RawBookingRefund | null;
  }>(`/customer/bookings/${bookingId}/cancellation-preview`, { auth: true });
}

/** POST /customer/bookings/:id/day-requests — an event-day change straight to the vendor's app. */
export async function addDayRequest(bookingId: string, text: string) {
  return apiFetch<{ status: "SUCCESS" }>(`/customer/bookings/${bookingId}/day-requests`, {
    method: "POST",
    auth: true,
    body: { text },
  });
}

/**
 * POST /customer/bookings/:id/extra-charges/:chargeId/approve — "This looks
 * right". `expectedTotal` is the total the customer was shown: a different
 * stored total is refused (409 AMOUNT_CHANGED) and nothing is approved.
 */
export async function approveExtraCharge(bookingId: string, chargeId: string, expectedTotal: number) {
  return apiFetch<{ status: "SUCCESS"; charge: RawExtraCharge }>(
    `/customer/bookings/${bookingId}/extra-charges/${chargeId}/approve`,
    { method: "POST", auth: true, body: { expectedTotal } }
  );
}

/** POST /customer/bookings/:id/cancel — 409 once online cancelling has closed. */
export async function cancelBooking(bookingId: string, reason?: string) {
  return apiFetch<{ status: "SUCCESS"; bookingId: string; refund: RawBookingRefund | null }>(
    `/customer/bookings/${bookingId}/cancel`,
    { method: "POST", auth: true, body: { reason } },
  );
}

/** Who cancelled a Cancelled booking; null/absent on older rows. */
export type RawCancelledBy = "Customer" | "Vendor" | "Admin" | null;

/** One vendor-authored policy slot (models/schemas/policySchema.js). */
export interface RawPolicySlot {
  templateId?: string | null;
  templateTitle?: string | null;
  writtenText?: string | null;
  files?: string[];
}

/**
 * Read LIVE off the package's current policy fields, not frozen onto the
 * booking — the controller flags that caveat itself. There is no structured
 * refund ladder stored anywhere (see cancelBooking's comment), only these
 * template/written/document slots.
 */
export interface RawBookingCancellationPolicy {
  cancellationPolicy: RawPolicySlot | null;
  lastMinutePolicy: RawPolicySlot | null;
  generalPolicies: RawPolicySlot[];
  note: string;
}

/** One row of the price breakdown the detail endpoint synthesizes. */
export interface RawPriceCharge {
  label: string;
  amount: number;
  type: "Base" | "Fee" | "Tax";
}

/** One keyed row of the vendor's pricing (utils/pricingBreakdown.js). Deductions carry negative amounts. */
export interface RawPricingRow {
  key:
    | "itemsAdded"
    | "substituteItemsAdded"
    | "addonsAdded"
    | "additionalCharges"
    | "itemsRemoved"
    | "addonsRemoved"
    | "discountAllowed";
  label: string;
  amount: number;
}

/** The structured breakdown behind priceBreakdown.charges — what Review Proposal labels row by row. */
export interface RawPricingBreakdown {
  originalPackagePrice: number;
  additions: RawPricingRow[];
  deductions: RawPricingRow[];
  subtotal: number;
  tax: { label: string; ratePct: number; amount: number };
  finalAmount: number;
}

export interface RawBookingDetailResponse {
  status: "SUCCESS";
  booking: RawBooking;
  priceBreakdown: {
    charges: RawPriceCharge[];
    subtotal: number;
    taxAmount: number;
    discountAmount: number;
    totalAmount: number;
    /** 2026-09-10: new — the platform fee for this booking (0 when not applicable). */
    convenienceFee?: number;
    /** 2026-09-10: new — totalAmount + convenienceFee. amountDue is now measured against this. */
    grandTotal?: number;
    totalReceived: number;
    amountDue: number;
  };
  /** Absent from a backend older than the Review Proposal endpoints. */
  pricingBreakdown?: RawPricingBreakdown;
  paymentTimeline: RawBookingMilestone[];
  cancellationPolicy: RawBookingCancellationPolicy;
  /** Event-manager contact. `available` is false everywhere today — no EM
      system exists in the backend, which says so in the payload itself. */
  emContact: { available: boolean; note: string };
}

export async function getBookingDetail(bookingId: string) {
  return apiFetch<RawBookingDetailResponse>(`/customer/bookings/${bookingId}`, { auth: true });
}

/** One booking of an event group, in the same shape GET /customer/bookings/:id returns. */
export type RawBookingGroupEntry = Omit<RawBookingDetailResponse, "status">;

export interface RawBookingGroupResponse {
  status: "SUCCESS";
  /** null when the opened booking was made outside checkout (grouped by event type + day). */
  eventGroupId: string | null;
  focalBookingId: string;
  /** The opened booking first, then the rest by event date. */
  bookings: RawBookingGroupEntry[];
}

/**
 * GET /customer/bookings/:id/group — every booking in the opened booking's
 * event (one checkout = one event), each with its full detail. What the
 * Booking Details page renders as one event.
 */
export async function getBookingGroup(bookingId: string) {
  return apiFetch<RawBookingGroupResponse>(`/customer/bookings/${encodeURIComponent(bookingId)}/group`, { auth: true });
}

/** 409 codes Accept Proposal can come back with (ApiError.code). */
export const PROPOSAL_CHANGED = "PROPOSAL_CHANGED";
export const SLOT_TAKEN = "SLOT_TAKEN";

/**
 * Review Proposal → "Accept Proposal". The vendor then confirms (or
 * declines) the booking; only one confirmed before and reopened by new
 * requests is confirmed straight away (bookingStatus "Confirmed"). Sends the
 * proposalVersion the customer was looking at: the backend 409s with
 * PROPOSAL_CHANGED if the vendor revised it since, SLOT_TAKEN if the vendor's
 * date went to another booking, and plainly while any request is Pending.
 */
export async function acceptProposal(bookingId: string, proposalVersion?: number) {
  return apiFetch<{
    status: "SUCCESS";
    proposalResponse: RawProposalResponse;
    bookingStatus?: RawBooking["status"];
    booking?: RawBooking;
  }>(`/customer/bookings/${bookingId}/proposal/accept`, {
    method: "POST",
    auth: true,
    body: proposalVersion === undefined ? {} : { proposalVersion },
  });
}

/** A follow-up "Customize items" request — the same shape the cart sends (toCustomizeRequestPayload). */
export type NewCustomizeRequest = CartCustomizeRequest;

/**
 * Review Proposal → "Still Needs Changes" → Update Package. Appended as
 * Pending for the vendor to decide; the booking moves to InDiscussion — a
 * Confirmed one included (it reopens, keeping confirmedAt and its date).
 */
export async function addCustomizeRequests(bookingId: string, requests: NewCustomizeRequest[]) {
  return apiFetch<{
    status: "SUCCESS";
    customizeRequests: RawCustomizeRequest[];
    proposalResponse: RawProposalResponse;
    bookingStatus?: RawBooking["status"];
  }>(
    `/customer/bookings/${bookingId}/customize-requests`,
    { method: "POST", auth: true, body: { requests } }
  );
}

/**
 * GET /customer/bookings/:bookingId/invoice — a PDF, not JSON, so it can't go
 * through apiFetch (which always parses a JSON body). Per-booking only: the
 * backend notes a consolidated multi-vendor invoice isn't built.
 */
export async function downloadBookingInvoice(bookingId: string): Promise<Blob> {
  const token = getAccessToken();
  const response = await fetch(apiUrl(`/customer/bookings/${bookingId}/invoice`), {
    credentials: "include",
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (!response.ok) throw new Error("Could not download that invoice");
  return response.blob();
}

// --- "My Bookings" list (GET /api/customer/bookings) ---------------------
//
// The list endpoint selects a narrower field set than getBookingDetail
// (BOOKING_LIST_FIELDS in customerBookingController.js), so it gets its own
// type rather than reusing RawBooking — no customer/guestRange/notes/
// paymentMilestones come back here. `amountDue` is computed per row by the
// controller, not stored.

export type BookingTab = "active" | "past" | "cancelled";

export interface RawBookingListItem {
  _id: string;
  bookingId: string;
  vendorId: RawBookingVendor | string;
  packageId: string;
  eventType: string | null;
  eventDate: string;
  location: string | null;
  packageSnapshot: RawBookingPackageSnapshot | null;
  paymentType: RawBooking["paymentType"];
  status: RawBooking["status"];
  totalAmount: number;
  /** totalAmount + service fee — the figure the customer was quoted. */
  grandTotal?: number;
  totalReceived: number;
  amountDue: number;
  createdAt: string;
  /** Set once the booking is confirmed; kept when a confirmed booking is reopened (status back to InDiscussion). */
  confirmedAt?: string | null;
  cancelledBy?: RawCancelledBy;
  /** Both request lists, so the timeline can require "vendor accepted everything". */
  changeRequests?: RawChangeRequest[];
  customizeRequests?: RawCustomizeRequest[];
  proposalResponse?: RawProposalResponse | null;
}

export interface RawBookingsResponse {
  status: "SUCCESS";
  count: number;
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  /** Badge counts across the customer's whole booking list — unaffected by `q`. */
  counts: Record<BookingTab, number>;
  bookings: RawBookingListItem[];
}

export interface GetBookingsParams {
  tab?: BookingTab;
  q?: string;
  sort?: "newest" | "eventDate_asc" | "eventDate_desc" | "amount_desc";
  page?: number;
  limit?: number;
}

function toQueryString(params: object) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") search.set(key, String(value));
  });
  const query = search.toString();
  return query ? `?${query}` : "";
}

export async function getBookings(params: GetBookingsParams = {}) {
  return apiFetch<RawBookingsResponse>(`/customer/bookings${toQueryString(params)}`, { auth: true });
}
