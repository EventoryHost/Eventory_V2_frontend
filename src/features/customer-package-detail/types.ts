// Domain types for the customer-facing Package Detail (product description) page.
// Shaped to mirror what the backend "package detail" endpoint is expected to
// return, so `services/getPackageDetail.ts` can swap its mock data for a real
// `fetch` without any component needing to change.
//
// `image` fields are optional everywhere on purpose: until real photography
// is wired up, components fall back to a placeholder container rather than
// faking content (see PlaceholderMedia in src/features/customer-packages).

export interface GalleryImage {
  id: string;
  image?: string;
  alt: string;
  /** Photo or video — drives the Photos / Videos filters in the media modal. Undefined means photo. */
  type?: "image" | "video";
  /** Who uploaded it. Only the vendor's own package media exists today; customer uploads will arrive as "customer". */
  source?: "vendor" | "customer";
}

export interface PackageVariant {
  id: string;
  label: string;
  image?: string;
  setupsCount: number;
  itemsCount: number;
  description: string;
  /** Short bullet list shown on the variant card ("2 setups — stage + entrance arch"). */
  features?: string[];
  price: number;
  originalPrice?: number;
  badge?: string;
  /** "starting tier" for the cheapest variant, "+₹14,000 vs Basic" for the rest. */
  compareNote?: string;
}

export interface ColourOption {
  id: string;
  label: string;
  /** Hex swatch shown as a small dot next to the colour name. */
  swatch: string;
}

// A single line item inside a setup's workshop. Editing one of these *is* a
// live customer request (see CustomizeRequest below) — there's no separate
// "request" record, the request is derived by diffing against the
// `original*` fields. `type`/`colours`/quantity attributes are optional
// because the real backend doesn't send them yet (setups only have
// name + qty) — the workshop just hides whichever section has no data.
export interface IncludedItemLine {
  id: string;
  label: string;
  qty: number;
  originalQty: number;
  /** This item's own price, when the vendor priced it individually rather than only at the setup level. Undefined hides the price row rather than showing a fabricated ₹0. */
  price?: number;
  /** Free-text display category, e.g. "Flowers", "Furniture". */
  category?: string;
  typeLabel?: string;
  typeOptions?: string[];
  type?: string;
  originalType?: string;
  colourOptions?: ColourOption[];
  /** Selected colour id — the vendor's own palette (colourOptions). Single-
   * select (radio group), freely changeable (item-details section, SetupDetailPanel.tsx)
   * and NEVER a request: "these are the options the vendor already provides." */
  colours?: string[];
  originalColours?: string[];
  /**
   * Colour ids picked from the extended palette (data/extendedColorPalette.ts)
   * via the Customize items modal — the only way a colour choice becomes a
   * real request. Multi-select. Empty/undefined until the customer picks at
   * least one there; distinct from `colours` above, which the vendor's own
   * swatches use and which never generates a request no matter what's selected.
   */
  customColours?: string[];
  originalCustomColours?: string[];
  /** Decorator-only — how full/dense the item should look (Low/Medium/High). Undefined when the vendor never set one. */
  volumeOptions?: string[];
  volume?: string;
  originalVolume?: string;
  /** Unit qty is measured in (e.g. "Feet", "Pcs", "Meters") — shown alongside qty, e.g. "50 Feet". Undefined when the vendor never set one (older/simpler items). */
  unit?: string;
  /** Free-text size/dimensions, when the vendor entered one — rare but real when present. */
  dimensions?: string;
  /** Numeric length (paired with `unit`, e.g. 22 + "Feet") — Decorator-only, set on items like balloon garlands/strings. Distinct from `dimensions` (free text) and from `qty`'s own unit pairing; real schema field, previously never read at all. */
  length?: number;
  /** This specific item's own description, distinct from the setup-level one — rare but real when present. */
  itemDescription?: string;
  /** Introduced via "Add an item" in the workshop — never shows a strikethrough. */
  isNew?: boolean;
  /** Flagged for removal via the workshop — locks the other attribute controls. */
  removalRequested?: boolean;
}

export type CustomizeRequestType = "change" | "add" | "remove";

// Derived (not stored) view of a pending workshop edit, used to render the
// "Your requests" list on the setup summary.
export interface CustomizeRequest {
  key: string;
  setupId: string;
  setupTitle: string;
  itemId: string;
  item: IncludedItemLine;
  requestType: CustomizeRequestType;
}

export interface WorkshopCategoryDef {
  id: string;
  label: string;
  typeLabel: string;
  typeOptions: string[];
}

export interface IncludedItemDetail {
  label: string;
  value: string;
  /** Count of additional values beyond `value` (e.g. value="Chair Decor", moreCount=2 -> "Chair Decor, +2 more"). Only set when the underlying field is a real array with more than one entry. */
  moreCount?: number;
  /** The full list `value`/`moreCount` were derived from — what "+N more" expands to reveal. Only set alongside moreCount. */
  allValues?: string[];
}

export interface IncludedItemEntry {
  id: string;
  image?: string;
  title: string;
  /** Vendor-authored free text describing this item — only exists on the schema for Decorator/PAV/DJArtist; Caterer/VenueProvider/MakeupArtist have no such field, so this stays undefined there rather than showing a placeholder. */
  description?: string;
  /** Vendor-type-specific facts (Decorator: Decorating/Structures Included/Theme; PAV: Style/Quantity/Delivery; etc). */
  details: IncludedItemDetail[];
  /** Decorator-only — the setup's applied theme tag(s), shown as a pill picker in the setup detail view. Undefined for vendor types with no theme concept. */
  themeOptions?: string[];
  price: number;
  /** The setup's own price before the team & equipment charge is spread across the setups (price above includes that share). */
  basePrice?: number;
  items: IncludedItemLine[];
}

export type VendorRequirementIcon = "electricity" | "stage" | "ac" | "room" | "vehicle" | "permission" | "storage" | "water" | "parking" | "lighting" | "security";

/** Raw, real facts about a package that feed the "Know before you book" modal. */
export interface InstructionFacts {
  vendorType: string;
  /** Hours of setup lead time (already normalised to hours). */
  setupHours?: number;
  crewMin?: number;
  crewMax?: number;
  crewRoles: string[];
  /** Distinct Indoor / Outdoor / Both values the vendor set across the package's setups. */
  placements: string[];
  /** Distinct item types across the package's setups ("Flowers", "Balloons", ...). */
  itemTypes: string[];
  hasColourOptions: boolean;
}

export interface VendorRequirement {
  id: string;
  label: string;
  icon: VendorRequirementIcon;
  description?: string;
  /** "must" = required before the crew can work; "good" = nice to have. Undated requirements default to "must". */
  tier?: "must" | "good";
}

export interface AddonItem {
  id: string;
  category: string;
  image?: string;
  title: string;
  subCategory: string;
  qtyLabel: string;
  price: number;
  unitLabel: string;
  description?: string;
  warning?: string;
  /** Extra facts shown in the add-on details modal, e.g. Type of Setup, Dimensions. */
  details?: IncludedItemDetail[];
  /** Colour choices shown in the add-on details modal. */
  colourOptions?: ColourOption[];
}

/** An add-on the customer has picked, carrying how many they picked. */
export interface SelectedAddon extends AddonItem {
  quantity: number;
  /** The color label the customer picked in the details modal (colourOptions is the available choices; this is the one they actually chose) — undefined when this addon has no color options at all. */
  color?: string;
  /**
   * Unique per LINE, not per addon (`id` is the catalog addon id, which
   * several lines can share) — `${id}::${color ?? ""}`. The same addon
   * picked again in a different colour is a second, independent line with
   * its own quantity, not a collision with the first; picking it again in
   * the SAME colour increments that one line instead of creating a
   * duplicate. Added 2026-10-01 (real bug: re-adding a colour-variant addon
   * silently overwrote the first colour's selection entirely, and the "+"
   * to add another disappeared the moment any quantity existed).
   */
  lineKey: string;
}

export type PolicyIcon = "shield" | "clock";

export interface PolicyItem {
  id: string;
  icon: PolicyIcon;
  title: string;
  description: string;
  href: string;
  /** Small pill next to the title, e.g. "Reviewed by Eventory" or "PDF". */
  tag?: string;
}

export interface VendorInfo {
  id: string;
  initials: string;
  name: string;
  businessName?: string;
  rating: number;
  verified: boolean;
  eventsCount: number;
  yearsExperience: number;
  /** Bookings this vendor has actually completed on Eventory (counted from real Completed bookings). */
  eventsDone: number;
  /** The vendor's own experience bucket, shown as entered: "2–5 yrs". Undefined when not set. */
  experienceLabel?: string;
  /** Display-ready team size, e.g. "6–15" (from the vendor's "6 - 15 people" bucket). Undefined when the vendor didn't set one. */
  teamSize?: string;
  /** The vendor's own bookings-per-year bucket, compacted: "100-140", "15+". Undefined when not set. */
  bookingsPerYear?: string;
  href: string;
  /** e.g. "~2 hrs" */
  repliesIn?: string;
}

export interface RatingBreakdownEntry {
  stars: number;
  percent: number;
  count: number;
}

export interface RatingCategoryScore {
  label: string;
  score: number;
}

export interface ReviewFilter {
  id: string;
  label: string;
}

export interface Review {
  id: string;
  authorName: string;
  eventTag: string;
  rating: number;
  date: string;
  comment: string;
  photoNote?: string;
  /** Matches ReviewFilter ids this review should appear under (besides "all"). */
  filterIds: string[];
}

export interface ReviewsSummary {
  average: number;
  total: number;
  breakdown: RatingBreakdownEntry[];
  categories: RatingCategoryScore[];
  filters: ReviewFilter[];
  items: Review[];
}

export interface PackagePricing {
  gstPercent: number;
  /** Server-computed at page load — package price + team & equipment + GST only, before any add-ons are picked. StickyBookingCard recomputes the live figure itself (tokenType/tokenValue below) once add-ons are selected, since those change the base and this number can't retroactively account for them. */
  tokenAmount: number;
  /** Null when no token/advance payment is configured for this package (paymentType !== "Token") — same condition getPackageDetail.ts's tokenAmountFor already gates on. */
  tokenType: "Percentage" | "Fixed" | null;
  tokenValue: number | null;
  /** Flat charge for the vendor's team/crew + equipment — a real add-on to the base package price, included in the subtotal. */
  teamAndEquipmentCharge: number;
  teamAndEquipmentBillingUnit?: string;
  /** Rate disclosure only (e.g. "₹500/hr") — NOT included in the subtotal, since it only applies if the event actually runs over. */
  overtimeChargeRate: number;
  overtimeBillingUnit?: string;
}

export interface PaymentMilestone {
  title: string;
  percentage: number;
  /** Human timing, e.g. "2 days before the event", "on the event day". */
  dueLabel: string;
}

export interface PackageDetail {
  id: string;
  categoryLabel: string;
  /** Category id slug ("decorator", "makeup-artist", …) — the stable key behind categoryLabel. */
  categorySlug: string;
  categoryIcon?: string;
  /** Category badge background gradient start color — same per-category palette as the landing page's ProductCard. */
  categoryGradientFrom?: string;
  /** Second breadcrumb segment after the category, e.g. the vendor's storefront name. */
  vendorUnitName?: string;
  eventTags: string[];
  moreEventTagsCount: number;
  /** This package's full, uncapped event-category list (step1_eventAndCrew.eventCategories) — eventTags above is just the capped pill display near the title. Used to scope StickyBookingCard's Event Type dropdown to occasions this package is actually tagged for. */
  eventCategories: string[];
  title: string;
  instantBooking: boolean;
  /** False for Decorator / DJ / Photographer — a headcount isn't meaningful for those services, so the booking form hides (and doesn't require) the guest-count field. */
  requiresGuestCount: boolean;
  vendorName: string;
  idVerified?: boolean;
  gstinVerified?: boolean;
  rating: number;
  reviewCount: number;
  locationSummary: string;
  /** Same city + service-area composition as locationSummary, uncapped — what the header's "See the location" expands to. */
  fullLocationSummary: string;
  /** Same city + service-area composition as fullLocationSummary, but as an array — what the header renders as individual pill chips (Figma node 2404:22954), rather than the plain comma-joined text locationSummary/fullLocationSummary are for other spots (ShareModal, etc). */
  locationList: string[];
  /** The vendor's service areas grouped for the "Available in these areas" modal: each area (usually a city) with its sublocalities. */
  serviceAreaGroups: { city: string; areas: string[] }[];
  gallery: GalleryImage[];
  variants: PackageVariant[];
  defaultVariantId: string;
  summary: {
    setupsLabel: string;
    serviceArea: string;
    /** Raw list behind `serviceArea` (which is just its comma-joined display string) — kept for UIs that show/expand individual locations rather than one flat string. */
    serviceAreaList?: string[];
    setupTime: string;
    crewSize: string;
    setupCoverage?: string;
    indoorOutdoor?: string;
    sampleDecoration?: string;
  };
  /** Raw step2_productsAndPricing.included array — real bullet/paragraph structure is only decidable from the array shape + each entry's own \n, not a pre-joined string. See parseAboutText.ts. */
  aboutText: string[];
  includedItems: IncludedItemEntry[];
  /** Things the package explicitly does not cover — shown right after What's Included. */
  notIncluded?: string[];
  vendorRequirements: VendorRequirement[];
  instructionFacts: InstructionFacts;
  addons: AddonItem[];
  paymentProtection: { points: string[]; footnote: string };
  policies: PolicyItem[];
  /** Balance schedule after the token — empty when the vendor set none. */
  paymentMilestones: PaymentMilestone[];
  vendor: VendorInfo;
  reviews: ReviewsSummary;
  pricing: PackagePricing;
}
