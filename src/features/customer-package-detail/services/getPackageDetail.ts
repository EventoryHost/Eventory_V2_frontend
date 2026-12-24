import { formatRangeStat } from "@/features/customer-vendors/utils/vendorStats";
import type {
  PackageDetail,
  PackageVariant,
  GalleryImage,
  IncludedItemEntry,
  IncludedItemDetail,
  ColourOption,
  AddonItem,
  VendorRequirement,
  InstructionFacts,
  VendorRequirementIcon,
  PolicyItem,
  PaymentMilestone,
  VendorInfo,
  ReviewsSummary,
  RatingBreakdownEntry,
} from "../types";
import {
  getPackageDetail as fetchPackageDetail,
  getPackageReviews,
  getPackageGroupVariants,
  type RawFullPackage,
  type RawPolicySlot,
  type RawDjItem,
  type RawMakeupItem,
} from "@/lib/customerPackageDetailApi";
import { COLOUR_PALETTE, VOLUME_OPTIONS, getWorkshopCategoryForItemType } from "../data/workshopCategories";
import { EXTENDED_COLOUR_PALETTE } from "../data/extendedColorPalette";
import type { RawVendorPublic } from "@/lib/customerDiscoveryApi";
import { VENDOR_TYPE_TO_CATEGORY } from "@/lib/vendorType";
import { CATEGORY_META } from "@/lib/categoryMeta";
import { formatHoursLabel, packageDurationsInHours } from "@/lib/formatHours";
import { sanitizeCityName, getServiceAreaNames } from "@/lib/vendorLocation";
import { VENDOR_CATEGORIES } from "@/features/customer-vendors/data/filterConfig";
import { ApiError } from "@/lib/apiClient";
import { roundUpToken } from "@/lib/tokenAmount";
import { formatPrice } from "../utils/formatPrice";
import { vendorColourHex } from "@/lib/vendorColours";

export class PackageNotFoundError extends Error {}

// The backend flag is Indoor | Outdoor | Both — "Both" reads oddly on its
// own, so it's shown as "Indoor/Outdoor" everywhere setup type is displayed.
function setupTypeLabel(value: string): string {
  return value === "Both" ? "Indoor/Outdoor" : value;
}

function vendorOf(pkg: RawFullPackage): RawVendorPublic | null {
  return typeof pkg.vendorId === "object" ? pkg.vendorId : null;
}

function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return words.slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("") || "V";
}

function monthYear(iso: string): string {
  const date = new Date(iso);
  if (isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

// VenueProvider packages price via overallPriceOfPackage instead of
// packagePricing (see step3_policiesAndCharges discriminator override).
//
// Mirrors the backend's own getEffectivePackagePrice fallback chain — this
// was previously just packagePricing.price, which is genuinely empty/0 on
// some real Decorator packages (the vendor form lets pricing live on the
// setups instead), silently producing a ₹0-based price here while cart/
// checkout (which already uses the backend's fallback) priced it correctly.
// That's what caused the PDP "Book & pay" token amount to disagree with
// the cart's "Pay now to confirm" figure for the same package.
function priceOf(pkg: RawFullPackage): number {
  if (pkg.vendorType === "VenueProvider") {
    return pkg.step3_policiesAndCharges?.overallPriceOfPackage?.price ?? 0;
  }
  const packagePrice = pkg.step3_policiesAndCharges?.packagePricing?.price;
  if (packagePrice) return packagePrice;
  if (pkg.vendorType === "Decorator") {
    const setups = pkg.step2_productsAndPricing?.setups ?? [];
    return setups.reduce((sum, setup) => sum + (setup.price ?? 0), 0);
  }
  return 0;
}

// VenueProvider prices via overallPriceOfPackage, not packagePricing (see
// priceOf() above) — a discount for that vendor type could land under
// either field depending on which one the vendor-side pricing form actually
// writes to, so check both rather than assuming.
function originalPriceOf(pkg: RawFullPackage): number | undefined {
  const charges = pkg.step3_policiesAndCharges;
  return charges?.packagePricing?.originalPrice ?? charges?.overallPriceOfPackage?.originalPrice ?? undefined;
}

// durationOfSetup in hours (decimals allowed, e.g. 1.5) — callers normalise
// legacy minute values first via packageDurationsInHours.
function formatSetupTime(durationOfSetupHours: number): string {
  return `${formatHoursLabel(durationOfSetupHours)} before start`;
}

// setups only exist on Decorator packages — every other vendorType stores
// its variant content under a different step2 field (menus/spaces/
// packageItems/equipments+items), each with its own shape for "what's a
// one-line description of the first entry" and "how many top-level things
// are in this variant". Card counts/description used to only ever
// populate for Decorator; every other category silently showed blank.
function variantCardContentOf(pkg: RawFullPackage): { setupsCount: number; itemsCount: number; description: string } {
  const step2 = pkg.step2_productsAndPricing;
  switch (pkg.vendorType) {
    case "Decorator": {
      const setups = step2?.setups ?? [];
      const setup = setups[0];
      return {
        setupsCount: setups.length,
        itemsCount: setups.reduce((sum, s) => sum + (s.items?.length ?? 0), 0),
        // description is a free-text field the vendor can leave blank
        // entirely (as this one did) — decoratingWhat (what's being
        // decorated) and themes are real, filled-in fields that describe
        // the setup just as well when description itself is empty.
        description: setup?.description || setup?.decoratingWhat || setup?.themes?.join(", ") || "",
      };
    }
    case "Caterer": {
      const menus = step2?.menus ?? [];
      const menu = menus[0];
      return {
        setupsCount: 0,
        itemsCount: menus.length,
        description: menu ? [menu.type, menu.serviceStyle?.join(", ")].filter(Boolean).join(" · ") : "",
      };
    }
    case "VenueProvider": {
      const spaces = step2?.spaces ?? [];
      const space = spaces[0];
      return {
        setupsCount: 0,
        itemsCount: spaces.length,
        description: space ? [space.spaceType, space.environment].filter(Boolean).join(" · ") : "",
      };
    }
    case "PAV": {
      const items = step2?.packageItems ?? [];
      const item = items[0];
      const details = item?.contentDetails;
      return {
        setupsCount: 0,
        itemsCount: items.length,
        description: details?.description || [details?.style, details?.categories?.join(", ")].filter(Boolean).join(" · "),
      };
    }
    case "DJArtist": {
      const items = (step2?.items as RawDjItem[] | undefined) ?? [];
      const item = items[0];
      return {
        setupsCount: 0,
        itemsCount: items.length + (step2?.equipments?.length ?? 0),
        description: item?.contentDetails?.description || item?.performanceType || "",
      };
    }
    case "MakeupArtist": {
      const items = (step2?.items as RawMakeupItem[] | undefined) ?? [];
      const item = items[0];
      return {
        setupsCount: 0,
        itemsCount: items.length,
        description: [item?.itemType, item?.styles?.join(", ") || item?.makeupType || item?.hairServiceType]
          .filter(Boolean)
          .join(" · "),
      };
    }
    default:
      return { setupsCount: 0, itemsCount: 0, description: "" };
  }
}

// Vendors saved before the area/sublocality split store each locality as its own entry
// (a plain string, or { area: "Indirapuram", sublocalities: [] }). The backend groups
// those under their city on write (utils/serviceAreas.js LEGACY_LOCALITY_AREA); this does
// the same on read so the modal is grouped by city for those vendors too.
const LEGACY_LOCALITY_CITY: Record<string, string> = {
  indirapuram: "Ghaziabad", vasundhara: "Ghaziabad", vaishali: "Ghaziabad", "raj nagar": "Ghaziabad",
  kaushambi: "Ghaziabad", "crossings republik": "Ghaziabad",
  "connaught place": "New Delhi", "lajpat nagar": "South Delhi", "hauz khas": "South Delhi", saket: "South Delhi",
  "sector 18": "Noida", "sector 62": "Noida", "sector 63": "Noida", "sector 137": "Noida", "sector 15": "Noida",
  "noida extension": "Greater Noida",
  "dlf phase 1": "Gurgaon", "sushant lok": "Gurgaon", "golf course road": "Gurgaon", "sohna road": "Gurgaon",
  "mg road": "Gurgaon", "sector 56": "Gurgaon", "sector 14": "Gurgaon",
};

// Some stored names are UTF-8 text that was read as Windows-1252 ("1â€“3" for "1–3").
// Turn each character back into its byte and decode the bytes as UTF-8; text that is
// not valid UTF-8 that way (i.e. already fine) is returned unchanged.
const CP1252_HIGH: Record<string, number> = {
  "€": 0x80, "‚": 0x82, "ƒ": 0x83, "„": 0x84, "…": 0x85, "†": 0x86, "‡": 0x87, "ˆ": 0x88, "‰": 0x89, "Š": 0x8a,
  "‹": 0x8b, "Œ": 0x8c, "Ž": 0x8e, "‘": 0x91, "’": 0x92, "“": 0x93, "”": 0x94, "•": 0x95, "–": 0x96, "—": 0x97,
  "˜": 0x98, "™": 0x99, "š": 0x9a, "›": 0x9b, "œ": 0x9c, "ž": 0x9e, "Ÿ": 0x9f,
};
function fixEncoding(text: string): string {
  if (!/[\u00c2-\u00f4]/.test(text)) return text;
  const bytes: number[] = [];
  for (const char of text) {
    const code = CP1252_HIGH[char] ?? char.charCodeAt(0);
    if (code > 0xff) return text;
    bytes.push(code);
  }
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(new Uint8Array(bytes));
  } catch {
    return text;
  }
}

function serviceAreaGroupsOf(
  serviceAreas: Array<string | { area?: string; sublocalities?: string[] }> | null | undefined
): { city: string; areas: string[] }[] {
  if (!Array.isArray(serviceAreas)) return [];
  const groups = new Map<string, { city: string; areas: string[] }>();
  const add = (city: string, areas: string[]) => {
    const key = city.toLowerCase();
    const group = groups.get(key) ?? { city, areas: [] };
    for (const area of areas) if (!group.areas.includes(area)) group.areas.push(area);
    groups.set(key, group);
  };
  for (const item of serviceAreas) {
    const name = fixEncoding((typeof item === "string" ? item : item?.area) ?? "").trim();
    if (!name) continue;
    const subs = typeof item === "string" ? [] : (item.sublocalities ?? []).map((s) => fixEncoding(s).trim()).filter(Boolean);
    if (subs.length > 0) {
      add(name, subs);
      continue;
    }
    const parent = LEGACY_LOCALITY_CITY[name.toLowerCase()];
    if (parent) add(parent, [name]);
    else add(name, [name]);
  }
  return [...groups.values()];
}

function teamAndEquipmentOf(pkg: RawFullPackage): number {
  return pkg.step3_policiesAndCharges?.teamAndEquipment?.price ?? 0;
}

function withTeamAndEquipment(price: number | undefined, pkg: RawFullPackage): number | undefined {
  return price == null ? undefined : price + teamAndEquipmentOf(pkg);
}

function mapVariant(pkg: RawFullPackage, mostBookedVariantId?: string | null): PackageVariant {
  return {
    id: pkg._id,
    label: pkg.variantType || "Standard",
    image: pkg.step4_sampleMedia?.media?.[0]?.url,
    ...variantCardContentOf(pkg),
    // Includes the team & equipment charge — the same figure listing cards and
    // the cart show for this variant.
    price: priceOf(pkg) + teamAndEquipmentOf(pkg),
    originalPrice: withTeamAndEquipment(originalPriceOf(pkg), pkg),
    badge: mostBookedVariantId && pkg._id === mostBookedVariantId ? "Most booked" : undefined,
  };
}

// VenueProvider packages replace the top-level media[] gallery with a
// per-space spaceMedia[] gallery (see step4_sampleMedia discriminator override).
function mapGallery(pkg: RawFullPackage): GalleryImage[] {
  const packageName = pkg.step1_eventAndCrew?.packageName ?? "Package photo";
  const media =
    pkg.vendorType === "VenueProvider"
      ? (pkg.step4_sampleMedia?.spaceMedia ?? []).flatMap((space) => space.media ?? [])
      : (pkg.step4_sampleMedia?.media ?? []);
  if (media.length > 0) {
    return media.map((item, i) => ({
      id: `gallery-${i}`,
      image: item.url,
      alt: packageName,
      type: item.type === "video" || /\.(mp4|mov|webm|m4v)(\?|$)/i.test(item.url) ? ("video" as const) : ("image" as const),
      source: "vendor" as const,
    }));
  }
  // No sample media uploaded: show the setup photos instead of empty placeholders.
  const setups = pkg.step2_productsAndPricing?.setups ?? [];
  return setups
    .filter((setup) => Boolean(setup.setupPhoto))
    .map((setup, i) => ({
      id: `gallery-setup-${i}`,
      image: setup.setupPhoto as string,
      alt: setup.name || packageName,
      type: "image" as const,
      source: "vendor" as const,
    }));
}

// Picks the closest icon for a vendor-typed requirement ("Power", "Setup area",
// "Backdrop fixing permission"...); anything unrecognised gets the generic room icon.
function requirementIcon(label: string): VendorRequirementIcon {
  const text = label.toLowerCase();
  if (/power|electric|socket|plug/.test(text)) return "electricity";
  if (/stage|platform/.test(text)) return "stage";
  if (/ac|air.?cond/.test(text)) return "ac";
  if (/light/.test(text)) return "lighting";
  if (/secur/.test(text)) return "security";
  if (/permission|approval|fixing|drill|rigging|hanging|ceiling/.test(text)) return "permission";
  if (/park/.test(text)) return "parking";
  if (/water/.test(text)) return "water";
  if (/storage|store/.test(text)) return "storage";
  if (/vehicle|truck|lift|loading/.test(text)) return "vehicle";
  return "room";
}

function mapVendorRequirements(pkg: RawFullPackage): VendorRequirement[] {
  const needs = pkg.step1_eventAndCrew?.venueNeeds;
  if (!needs) return [];
  const entries: { flag?: boolean; id: string; label: string; icon: VendorRequirementIcon }[] = [
    { flag: needs.power, id: "req-electricity", label: "Electricity", icon: "electricity" },
    { flag: needs.stage, id: "req-stage", label: "Stage", icon: "stage" },
    { flag: needs.ac, id: "req-ac", label: "Air Conditioner", icon: "ac" },
    { flag: needs.lighting, id: "req-lighting", label: "Lighting", icon: "lighting" },
    { flag: needs.security, id: "req-security", label: "Security", icon: "security" },
  ];
  const requirements = entries.filter((e) => e.flag).map(({ id, label, icon }) => ({ id, label, icon }));
  // The vendor's own checklist. Many packages carry only this list and none of
  // the yes/no flags above, so ignoring it hid real requirements entirely.
  (needs.requirements ?? []).forEach((raw, index) => {
    const label = raw.trim();
    if (!label) return;
    const icon = requirementIcon(label);
    // "Power" in the list and the Electricity flag are the same need.
    if (icon !== "room" && requirements.some((existing) => existing.icon === icon)) return;
    requirements.push({ id: `req-list-${index}`, label, icon });
  });
  if (needs.customText?.trim()) {
    requirements.push({ id: "req-custom", label: needs.customText.trim(), icon: "room" });
  }
  return requirements;
}

function mapInstructionFacts(pkg: RawFullPackage): InstructionFacts {
  const step1 = pkg.step1_eventAndCrew;
  const setups = pkg.step2_productsAndPricing?.setups ?? [];
  const items = setups.flatMap((setup) => setup.items ?? []);
  const { durationOfSetup } = packageDurationsInHours(step1);
  return {
    vendorType: pkg.vendorType,
    setupHours: durationOfSetup && durationOfSetup > 0 ? durationOfSetup : undefined,
    crewMin: step1?.crewSize?.minPeople,
    crewMax: step1?.crewSize?.maxPeople,
    crewRoles: (step1?.crewSize?.roles ?? []).filter(Boolean),
    placements: [...new Set(setups.map((setup) => setup.referenceStyle).filter((style): style is NonNullable<typeof style> => Boolean(style)))],
    itemTypes: [...new Set(items.map((item) => item.itemType?.trim()).filter((type): type is string => Boolean(type)))],
    hasColourOptions: items.some((item) => (item.colors?.length ?? 0) > 0),
  };
}

// Splits a free-text value on commas for display as "first part, +N more" —
// used both for genuinely single-string fields (Decorating) and as a
// fallback when a real array field (Structures Included/Theme) only has one
// entry because the vendor wrote one run-on comma-separated sentence instead
// of separate array items. This doesn't fabricate extra items — it's just
// revealing the same text the vendor entered, click-to-expand instead of an
// always-visible wall of text.
function splitDisplayDetail(label: string, raw: string): IncludedItemDetail {
  const parts = raw
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length <= 1) return { label, value: raw };
  return { label, value: parts[0], moreCount: parts.length - 1, allValues: parts };
}

// For a real array field: multiple entries are shown as-is (first + "+N
// more" over the real items). A single entry falls back to comma-splitting
// that one string, since vendors often write it as one sentence.
function buildListDetail(label: string, values: string[]): IncludedItemDetail | null {
  if (values.length === 0) return null;
  if (values.length > 1) {
    return { label, value: values[0], moreCount: values.length - 1, allValues: values };
  }
  return splitDisplayDetail(label, values[0]);
}

function slugifyColourName(name: string): string {
  return name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

// The vendor's real, chosen color NAMES ("Navy Blue", "Champagne", ...) — the
// backend has no hex/swatch field for these. This is a best-effort visual dot
// for a real name the vendor picked, not a fabricated color: unrecognised
// names still show their real label text, just with a neutral placeholder dot.
const COLOUR_SWATCH_MAP: Record<string, string> = {
  white: "#FFFFFF",
  red: "#D92D20",
  green: "#12B76A",
  orange: "#FF8A00",
  brown: "#7A4A2B",
  gold: "#D4AF37",
  navy: "#1B2A4A",
  "navy-blue": "#1B2A4A",
  champagne: "#E8D9B5",
  cream: "#F5EEDC",
  ivory: "#FFFFF0",
  maroon: "#5C0A24",
  black: "#111111",
  silver: "#C0C0C0",
  blue: "#155EEF",
  "sky-blue": "#7CC7FF",
  "royal-blue": "#1B3FBF",
  pink: "#F4C2C2",
  purple: "#6941C6",
  lavender: "#B497D6",
  yellow: "#F5D90A",
  peach: "#FFCBA4",
  beige: "#E8DCC8",
  grey: "#9AA0A6",
  gray: "#9AA0A6",
  "rose-gold": "#DB9A93",
  teal: "#0E7C86",
  turquoise: "#30D5C8",
  magenta: "#D6249F",
  marigold: "#F0A500",
  saffron: "#FF9933",
  multicolour: "#9AA0A6",
  multicolor: "#9AA0A6",
};

// The big reference palette (Pastel Blue, Baby Blue, Saffron...) by name slug, so a
// vendor colour that isn't in the short map above still gets its real hex instead
// of the neutral grey. Built once.
// Also covers the "Add an item" palette, which has names the reference sheet lacks
// (Emerald, ...). Keyed by label because its ids are not always the name ("red-1").
// The reference palette is spread last, so it wins where both have a name.
const EXTENDED_SWATCH_BY_SLUG: Record<string, string> = Object.fromEntries([
  ...COLOUR_PALETTE.filter((colour) => colour.swatch.startsWith("#")).map(
    (colour) => [slugifyColourName(colour.label), colour.swatch] as const,
  ),
  ...EXTENDED_COLOUR_PALETTE.flatMap((category) => category.colours.map((colour) => [colour.id, colour.swatch] as const)),
]);

// Best-effort dot for a vendor-chosen colour NAME: the short map, then the full
// palette, then the colour word inside the name ("Dark Teal" -> teal, "Saffron
// (Diwali)" -> saffron). Anything still unknown keeps the neutral grey.
function swatchForColourName(name: string): string {
  // The vendor's own palette wins: it's the exact hex they picked from.
  const vendorHex = vendorColourHex(name);
  if (vendorHex) return vendorHex;
  const slug = slugifyColourName(name);
  const direct = COLOUR_SWATCH_MAP[slug] ?? EXTENDED_SWATCH_BY_SLUG[slug];
  if (direct) return direct;
  const words = slug.split("-").filter(Boolean).reverse();
  for (const word of words) {
    const hit = COLOUR_SWATCH_MAP[word] ?? EXTENDED_SWATCH_BY_SLUG[word];
    if (hit) return hit;
  }
  return "#D0D0D0";
}

function mapColourOptions(names: string[]): ColourOption[] {
  return names.filter((name) => !!name && name.trim().length > 0).map((name) => ({
    id: slugifyColourName(name),
    label: name,
    swatch: swatchForColourName(name),
  }));
}

function mapIncludedItemsDecorator(pkg: RawFullPackage): IncludedItemEntry[] {
  const setups = pkg.step2_productsAndPricing?.setups ?? [];
  return setups.map((setup, i) => {
    // Real bug, not a data gap: structuresIncluded is empty [] on every Live
    // setup — vendors' rich, real structures text lands on the sibling
    // `structures` field instead (near-identical name, confirmed via direct
    // schema check). Reading the wrong-but-similarly-named field was why
    // this row silently never showed anything.
    const structures = setup.structures ?? [];
    const themes = setup.themes ?? [];
    const items = setup.items ?? [];

    const details: IncludedItemDetail[] = [
      splitDisplayDetail("Decorating", setup.decoratingWhat || "—"),
    ];
    // Also a real-field-with-a-confusing-name bug: referenceStyle IS the
    // Indoor/Outdoor/Both flag (confirmed against the vendor-side form's own
    // field comment) — a previous pass here assumed no such field existed
    // at all and dropped this row entirely.
    if (setup.referenceStyle) {
      details.push({ label: "Setup type", value: setupTypeLabel(setup.referenceStyle) });
    }
    const structuresDetail = buildListDetail("Structures Included", structures);
    if (structuresDetail) details.push(structuresDetail);
    const themeDetail = buildListDetail("Theme", themes);
    if (themeDetail) details.push(themeDetail);

    return {
      id: setup._id ?? `setup-${i}`,
      image: setup.setupPhoto,
      title: setup.name ?? "Setup",
      description: setup.description || undefined,
      details,
      themeOptions: themes.length > 0 ? themes : undefined,
      price: setup.price ?? 0,
      items: items.map((line, idx) => {
        // colors is the vendor's real list of color options offered for this
        // item — not a single "chosen" color, so there's no backend default
        // to read. Same convention as Setup Theme above: the first real
        // option is shown as the current pick until the customer changes it
        // in the customize workshop (toggleColour), not a fabricated value.
        // 2026-12: no pre-selected pick any more — until the customer chooses,
        // the What's Included row shows the available swatches + "N colours"
        // (a lone option still shows its label).
        const colourOptions = line.colors?.length ? mapColourOptions(line.colors) : undefined;
        const colours = colourOptions ? [] : undefined;
        // REAL GAP FOUND 2026-10-01 (PM-reported: "some items have a type
        // field too, not shown"): itemType-specific fields (flowerType for
        // a Flowers item, lightingType for a Lighting item — confirmed
        // against the vendor form's own item shape, Step2SetupsAndPricing.tsx)
        // are each item's REAL "Type" value when set, distinct from and
        // taking priority over subCategory below. Previously only
        // subCategory was ever read, so any item whose type lived in one of
        // these two fields instead showed no Type at all.
        const specificType = line.flowerType || line.lightingType;
        // Existing items now get the SAME curated subtype dropdown as
        // "Add an item" when their itemType maps to one (PM-requested
        // 2026-10-05) — prefilled with the vendor's real, UNFILTERED value,
        // distinct from the passive-display `type` below. Showing the real
        // value as genuinely selected (even a literal "Other", even one
        // that happens to match the item's own name) is correct for an
        // interactive picker in a way it wasn't for read-only text — "Other"
        // selected here reveals the free-text field, which is itself the
        // fix for the 2026-10-05 "Other displayed with no way to specify
        // it" gap.
        const workshopCategory = getWorkshopCategoryForItemType(line.itemType);
        let type: string | undefined;
        let typeLabel: string | undefined;
        let typeOptions: string[] | undefined;
        if (workshopCategory) {
          typeOptions = workshopCategory.typeOptions;
          typeLabel = line.flowerType ? "Flower type" : line.lightingType ? "Fixture type" : workshopCategory.typeLabel;
          const rawType = specificType || line.subCategory || undefined;
          // A literal "Other" still correctly selects the "Other" pill
          // (isOtherSelected in CustomizeWorkshopModal.tsx checks for this
          // exact string) and reveals its free-text field — but prefills
          // that field with the item's own name rather than leaving it
          // blank (PM-requested 2026-10-05), since the name is usually
          // already a reasonable answer to "what kind of X is this"
          // (e.g. name="Foil Balloon" for a Balloons item marked "Other").
          type = rawType && rawType.trim().toLowerCase() === "other" ? line.name || "Other" : rawType;
        } else {
          // Passive display only (no curated list for this itemType) —
          // subCategory is only a meaningful extra fact when it says
          // something beyond the item's own name (e.g. name="Chrome
          // Balloons", subCategory="Chrome Balloons" — redundant, dropped;
          // name="Rose Bouquet", subCategory="Rose" — real extra detail,
          // kept), and a literal "Other" is excluded the same way (real bug
          // fixed 2026-10-05 — showing the bare word "Other" with no
          // elaboration and no way to fix it was meaningless).
          const subCategoryType =
            line.subCategory && line.subCategory !== line.name && line.subCategory.trim().toLowerCase() !== "other"
              ? line.subCategory
              : undefined;
          type = specificType || subCategoryType;
          typeLabel = line.flowerType
            ? "Flower type"
            : line.lightingType
              ? "Fixture type"
              : type
                ? `${line.itemType ?? "Sub"} Type`
                : undefined;
        }
        return {
          id: `${setup._id ?? `setup-${i}`}-item-${idx}`,
          label: line.name ?? "Item",
          qty: line.qty ?? 1,
          originalQty: line.qty ?? 1,
          price: line.price,
          // itemType is the item's broad category (e.g. "Balloons", "Flower")
          // — real, already in the API response, previously dropped entirely.
          category: line.itemType || undefined,
          typeLabel,
          typeOptions,
          type,
          originalType: type,
          // Volume (Low/Medium/High density) only makes sense for Flowers —
          // real bug fixed 2026-10-04 (PM-reported: "volume field only for
          // flowers"): previously shown for ANY item the vendor happened to
          // set a volume value on, regardless of itemType.
          volumeOptions: line.volume && line.itemType === "Flowers" ? VOLUME_OPTIONS : undefined,
          volume: line.itemType === "Flowers" ? line.volume || undefined : undefined,
          originalVolume: line.itemType === "Flowers" ? line.volume || undefined : undefined,
          colourOptions,
          colours,
          originalColours: colours,
          // Also real, already in the API response, previously dropped
          // entirely — see IncludedItemLine's own comment on each.
          unit: line.unit || undefined,
          dimensions: line.dimensions || undefined,
          itemDescription: line.description || undefined,
          // Real schema field (e.g. balloon garland/string length), never
          // read at all until now — same PM report as the type-field gap
          // above.
          length: line.length ?? undefined,
        };
      }),
    };
  });
}

// PAV packages have no per-item price or sub-item list (pricing/checklist is
// package-level) — IncludedItemCard skips those rows when price is 0 / items
// is empty rather than showing fake ₹0 / an empty checklist.
function mapIncludedItemsPav(pkg: RawFullPackage): IncludedItemEntry[] {
  const items = pkg.step2_productsAndPricing?.packageItems ?? [];
  return items.map((item, i) => ({
    id: item._id ?? `item-${i}`,
    title: item.itemType || "Item",
    description: item.contentDetails?.description || undefined,
    details: [
      { label: "Style", value: item.contentDetails?.style || item.contentDetails?.categories?.join(", ") || "—" },
      { label: "Quantity", value: item.contentDetails?.quantity != null ? String(item.contentDetails.quantity) : "—" },
      { label: "Delivery", value: item.logisticsAndHandover?.deliveryTimeline || "—" },
    ],
    price: 0,
    items: [],
  }));
}

function mapIncludedItemsCaterer(pkg: RawFullPackage): IncludedItemEntry[] {
  const menus = pkg.step2_productsAndPricing?.menus ?? [];
  return menus.map((menu, i) => {
    const id = menu._id ?? `menu-${i}`;
    const foodItems = Object.values(menu.items ?? {})
      .flat()
      .filter((item): item is NonNullable<typeof item> => Boolean(item));
    return {
      id,
      title: menu.name || menu.type || "Menu",
      details: [
        { label: "Meal", value: menu.type || "—" },
        { label: "Service style", value: menu.serviceStyle?.join(", ") || "—" },
        { label: "Per plate", value: menu.perPlatePrice ? formatPrice(menu.perPlatePrice) : "—" },
      ],
      price: menu.perPlatePrice ?? 0,
      items: foodItems.map((food, idx) => ({
        id: `${id}-item-${idx}`,
        label: food.name ?? "Item",
        qty: 1,
        originalQty: 1,
      })),
    };
  });
}

// DJ performance items carry no per-item price or checklist of their own —
// the vendor's equipment list is the closest thing to a checklist, so it's
// attached to the first performance card (or its own card if there are no
// performance items to attach it to).
function mapIncludedItemsDj(pkg: RawFullPackage): IncludedItemEntry[] {
  const items = (pkg.step2_productsAndPricing?.items as RawDjItem[] | undefined) ?? [];
  const equipment = pkg.step2_productsAndPricing?.equipments ?? [];
  const equipmentLines = equipment.map((eq, idx) => ({
    id: eq._id ?? `equipment-${idx}`,
    label: eq.name ?? "Equipment",
    qty: eq.quantity ?? 1,
    originalQty: eq.quantity ?? 1,
  }));

  if (items.length === 0) {
    return equipmentLines.length
      ? [{ id: "dj-equipment", title: "Equipment", details: [], price: 0, items: equipmentLines }]
      : [];
  }

  return items.map((item, i) => ({
    id: item._id ?? `dj-item-${i}`,
    title: item.name || item.performanceType || "Performance",
    description: item.contentDetails?.description || undefined,
    details: [
      { label: "Type", value: item.performanceType || "—" },
      { label: "Genre", value: item.contentDetails?.genreOfMusic?.join(", ") || "—" },
      { label: "Language", value: item.contentDetails?.language?.join(", ") || "—" },
    ],
    price: 0,
    items: i === 0 ? equipmentLines : [],
  }));
}

function mapIncludedItemsMakeup(pkg: RawFullPackage): IncludedItemEntry[] {
  const items = (pkg.step2_productsAndPricing?.items as RawMakeupItem[] | undefined) ?? [];
  return items.map((item, i) => {
    const id = item._id ?? `makeup-item-${i}`;
    const options = item.options ?? [];
    return {
      id,
      title: item.name || item.itemType || "Service",
      details: [
        { label: "Type", value: item.itemType || "—" },
        { label: "Style", value: item.styles?.join(", ") || item.makeupType || item.hairServiceType || "—" },
        { label: "Longevity", value: item.longevity || "—" },
      ],
      price: options.reduce((sum, opt) => sum + (opt.price ?? 0), 0),
      items: options.map((opt, idx) => ({
        id: `${id}-opt-${idx}`,
        label: opt.name ?? "Option",
        qty: 1,
        originalQty: 1,
      })),
    };
  });
}

function mapIncludedItemsVenue(pkg: RawFullPackage): IncludedItemEntry[] {
  const spaces = pkg.step2_productsAndPricing?.spaces ?? [];
  return spaces.map((space, i) => {
    const capacity = space.capacity;
    const capacityLabel = capacity
      ? [
          capacity.standing ? `${capacity.standing} standing` : null,
          capacity.sitting ? `${capacity.sitting} sitting` : null,
          capacity.dining ? `${capacity.dining} dining` : null,
        ]
          .filter(Boolean)
          .join(" · ")
      : "";
    return {
      id: space._id ?? `space-${i}`,
      title: space.name || space.spaceType || "Space",
      details: [
        { label: "Type", value: space.spaceType || "—" },
        { label: "Environment", value: space.environment || "—" },
        { label: "Capacity", value: capacityLabel || "—" },
      ],
      price: space.price ?? 0,
      items: [],
    };
  });
}

function mapIncludedItems(pkg: RawFullPackage): IncludedItemEntry[] {
  switch (pkg.vendorType) {
    case "PAV":
      return mapIncludedItemsPav(pkg);
    case "Caterer":
      return mapIncludedItemsCaterer(pkg);
    case "DJArtist":
      return mapIncludedItemsDj(pkg);
    case "MakeupArtist":
      return mapIncludedItemsMakeup(pkg);
    case "VenueProvider":
      return mapIncludedItemsVenue(pkg);
    default:
      return mapIncludedItemsDecorator(pkg);
  }
}

// Spreads the package's flat team & equipment charge evenly across its
// included items/setups rather than showing it as its own line anywhere
// on the customer side (PM instruction), while keeping every item's own
// displayed price summing to the real subtotal the customer is actually
// charged — so adding up the individual setup prices shown in "What's
// Included" / the price breakdown never looks short against the grand
// total. Whole-rupee shares; the remainder from an uneven split goes to
// the LAST item — same "last slot absorbs the drift" pattern the
// backend's cartPricingService.js already uses for its own rounding gaps.
function distributeTeamAndEquipmentCharge(
  items: IncludedItemEntry[],
  teamAndEquipmentCharge: number
): IncludedItemEntry[] {
  if (teamAndEquipmentCharge <= 0 || items.length === 0) return items;
  const share = Math.floor(teamAndEquipmentCharge / items.length);
  const remainder = teamAndEquipmentCharge - share * items.length;
  return items.map((item, i) => ({
    ...item,
    basePrice: item.price,
    price: item.price + share + (i === items.length - 1 ? remainder : 0),
  }));
}

function mapNotIncluded(pkg: RawFullPackage): string[] {
  return pkg.step2_productsAndPricing?.notIncluded ?? [];
}

function formatDimensions(dimensions?: { length?: number; breadth?: number; height?: number; unit?: string }): string | undefined {
  const { length, breadth, height, unit } = dimensions ?? {};
  const parts = [length, breadth, height].filter((v): v is number => v != null);
  if (parts.length === 0) return undefined;
  return `${parts.join("×")}${unit ? ` ${unit}` : ""}`;
}

// Confirmed live on a real add-on's policy.writtenText — a generic,
// package-wide delivery/payment boilerplate paragraph, not a real per-addon
// caution (unlike genuine short notes like "Do not Damage", which stay).
// Filtered out by exact match rather than dropping every policy.writtenText.
const GENERIC_ADDON_POLICY_TEXT =
  "We are committed to delivering the decoration setup and services as mentioned in the package, within the agreed timeline. Our team will ensure timely arrival and professional execution at the event venue. We request customers to provide timely access to the venue and complete payments as per the agreed payment schedule to ensure smooth and timely service execution.";

function mapAddons(pkg: RawFullPackage): AddonItem[] {
  const addOns = pkg.step2_productsAndPricing?.addOns ?? [];
  return addOns.map((addon, i) => {
    // Every row here is only added when the vendor actually set that field —
    // no "—" placeholders standing in for missing data.
    const details: IncludedItemDetail[] = [];
    // REAL GAP FOUND 2026-10-01 (PM-reported: "type field is not being
    // shown" in the add-on modal): addOnType (Service/Product) is set on
    // EVERY live add-on (59/59, confirmed against the real DB) but was
    // only ever read as a fallback for `category` above — never shown as
    // its own fact, so it was invisible whenever category was already set
    // (the common case).
    if (addon.addOnType) details.push({ label: "Type", value: addon.addOnType });
    if (addon.productUsage) details.push({ label: "Setup type", value: setupTypeLabel(addon.productUsage) });
    if (addon.quantity != null) details.push({ label: "Quantity", value: String(addon.quantity) });
    const dimensions = formatDimensions(addon.physicalSpec?.dimensions);
    if (dimensions) details.push({ label: "Dimensions", value: dimensions });
    // colourOptions built from materialOptions — the real structured field
    // (parallel to Decorator setup items' `colors`) — never from
    // physicalSpec.color, which is free text and, per a live check across
    // every package, identical ("White, Red, Green") on every populated
    // add-on: an unedited form default, not real per-addon data. Shown as a
    // plain "Color" detail row instead until backend confirms it's real.
    // materialOptions is `{material, price}[]`, not plain strings — pull out
    // the material names before reusing the same name->swatch mapper as
    // setup items' plain `colors: string[]`.
    const materialNames = (addon.materialOptions ?? [])
      .map((option) => option.material)
      .filter((material): material is string => !!material && material.trim().length > 0);
    const colourOptions = materialNames.length ? mapColourOptions(materialNames) : undefined;
    if (!colourOptions && addon.physicalSpec?.color) {
      details.push({ label: "Color", value: addon.physicalSpec.color });
    }

    return {
      id: addon._id ?? `addon-${i}`,
      category: addon.category || addon.addOnType || "Add-on",
      image: addon.mediaUrls?.[0],
      title: addon.name ?? "Add-on",
      subCategory: addon.subCategory ?? "",
      qtyLabel: addon.quantity ? `${addon.quantity} unit${addon.quantity > 1 ? "s" : ""}` : "1 unit",
      price: addon.price ?? 0,
      unitLabel: addon.billingUnit ? `/${addon.billingUnit}` : "",
      description: addon.description,
      warning:
        addon.policy?.writtenText?.trim() === GENERIC_ADDON_POLICY_TEXT ? undefined : addon.policy?.writtenText,
      details,
      colourOptions,
    };
  });
}

function mapPolicySlot(
  slot: RawPolicySlot | undefined,
  id: string,
  title: string,
  icon: "shield" | "clock"
): PolicyItem | null {
  if (!slot) return null;
  const description = slot.writtenText || slot.templateTitle;
  if (!description && !slot.files?.length) return null;
  return { id, icon, title, description: description || "See document", href: slot.files?.[0] ?? "#" };
}

function mapPaymentMilestones(pkg: RawFullPackage): PaymentMilestone[] {
  return (pkg.paymentMilestones?.milestones ?? []).map((m) => {
    const days = m.dueOffsetDays ?? 0;
    const plural = `${days} day${days === 1 ? "" : "s"}`;
    const dueLabel =
      m.dueOffsetFrom === "BeforeEvent"
        ? `${plural} before the event`
        : m.dueOffsetFrom === "AfterEvent"
          ? `${plural} after the event`
          : m.dueOffsetFrom === "OnEvent"
            ? "on the event day"
            : m.dueOffsetFrom === "OnBooking"
              ? "at booking"
              : (m.dueDays?.trim() ?? "").replace(/^On /, "on ");
    return { title: m.title, percentage: m.percentage, dueLabel };
  });
}

function mapPolicies(pkg: RawFullPackage): PolicyItem[] {
  const charges = pkg.step3_policiesAndCharges;
  const policies: (PolicyItem | null)[] = [
    mapPolicySlot(charges?.cancellationPolicy, "policy-cancellation", "Cancellation Policy", "shield"),
    mapPolicySlot(charges?.lastMinutePolicy, "policy-last-minute", "Last-minute Changes", "clock"),
    ...(charges?.generalPolicies ?? []).map((slot, i) =>
      mapPolicySlot(slot, `policy-general-${i}`, slot.templateTitle || "General Policy", "shield")
    ),
  ];
  return policies.filter((p): p is PolicyItem => p !== null);
}

// "2 - 5 years" -> "2–5 yrs", "10+ years" -> "10+ yrs": the vendor's own range, not just its lower bound.
function formatExperience(raw?: string): string | undefined {
  const text = (raw ?? "").trim();
  if (!text) return undefined;
  return text
    .replace(/\s*-\s*/g, "–")
    .replace(/years/i, "yrs")
    .replace(/year/i, "yr");
}

function mapVendor(pkg: RawFullPackage, eventsDone: number): VendorInfo {
  const vendor = vendorOf(pkg);
  const name = vendor?.pocName ?? "Vendor";
  return {
    id: vendor?.id ?? "",
    initials: initialsOf(name),
    name,
    businessName: name,
    rating: vendor?.rating ?? 0,
    verified: vendor?.isVerified ?? false,
    // parseInt, not Number: these are bucketed RANGE strings ("100 - 140",
    // "8 - 12 years"), so Number() returned NaN and both values silently
    // collapsed — "Years of Experience" never rendered at all. parseInt
    // takes the lower bound, which is what "N+ Years" means.
    eventsCount: parseInt(vendor?.bookingsPerYear ?? "", 10) || vendor?.reviewsCount || 0,
    yearsExperience: parseInt(vendor?.experience ?? "", 10) || 0,
    eventsDone,
    bookingsPerYear: formatRangeStat(vendor?.bookingsPerYear) ?? undefined,
    experienceLabel: formatExperience(vendor?.experience),
    // "6 - 15 people" -> "6–15"
    teamSize: vendor?.teamSize ? vendor.teamSize.replace(/\s*people\s*$/i, "").replace(/\s*-\s*/g, "–").trim() || undefined : undefined,
    // The vendor's own profile. This used to point at the vendor LISTING
    // filtered by category, because no per-vendor page existed when it was
    // written — "Vendor info" dropped you on a grid of every vendor in that
    // category instead of this one.
    href: vendor?.id ? `/vendors/${vendor.id}` : "/vendors",
  };
}

function tokenAmountFor(pkg: RawFullPackage, price: number): number {
  const settings = pkg.bookingSettings;
  if (settings?.paymentType !== "Token" || !settings.token?.tokenType || settings.token.value == null) return 0;
  const { tokenType, value } = settings.token;
  return roundUpToken(tokenType === "Percentage" ? (price * value) / 100 : value, price);
}

async function buildReviews(packageId: string): Promise<ReviewsSummary> {
  const data = await getPackageReviews(packageId, { limit: 20 });
  const total = data.aggregate.count ?? data.total ?? 0;

  const breakdown: RatingBreakdownEntry[] = [5, 4, 3, 2, 1].map((stars) => {
    const count = data.aggregate.distribution?.[String(stars)] ?? 0;
    return { stars, count, percent: total > 0 ? Math.round((count / total) * 100) : 0 };
  });

  const filters = [
    { id: "all", label: "All" },
    ...breakdown.filter((row) => row.count > 0).map((row) => ({ id: `${row.stars}-star`, label: `${row.stars}★` })),
  ];

  return {
    average: data.aggregate.averageRating ?? 0,
    total,
    breakdown,
    categories: data.aggregate.categoryBreakdown.map((c) => ({ label: c.category, score: c.averageRating })),
    filters,
    items: data.items.map((review) => ({
      id: review._id,
      authorName: review.customerId?.name ?? "Eventory customer",
      eventTag: "",
      rating: review.rating,
      date: monthYear(review.createdAt),
      comment: review.comment ?? "",
      filterIds: [`${review.rating}-star`],
    })),
  };
}

/**
 * Data source for the Package Detail (product description) page — calls the
 * real GET /api/customer/packages/:packageId (Eventory_V2_backend). Every
 * component below PackageDetailPage only consumes the PackageDetail shape,
 * so this mapping is the sole place backend fields get translated into it.
 */
export async function getPackageDetail(packageId: string): Promise<PackageDetail> {
  let response;
  try {
    response = await fetchPackageDetail(packageId);
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) {
      throw new PackageNotFoundError(packageId);
    }
    // A transient backend/network failure used to fall back to the demo
    // "Marigold" package, which showed a fake package under a real URL.
    // Surface the error instead so the route's error boundary handles it.
    throw error;
  }

  const { package: pkg } = response;
  const vendor = vendorOf(pkg);

  let variants: PackageVariant[] = [mapVariant(pkg)];
  try {
    const group = await getPackageGroupVariants(pkg.packageGroupId);
    if (group.packages.length) {
      variants = group.packages.map((groupPkg) => mapVariant(groupPkg, group.mostBookedVariantId));
    }
  } catch {
    // Sibling variants are a nice-to-have — fall back to just this one package.
  }

  // total: 0 here (not vendor?.reviewsCount) — that field is the vendor's
  // review count across ALL their packages, not this one, and items is
  // empty either way. Reporting a nonzero total with no items would make
  // PackageDetailPage's `reviews.total > 0` gate show an empty Reviews
  // section instead of hiding it.
  const reviews = await buildReviews(packageId).catch(
    (): ReviewsSummary => ({
      average: 0,
      total: 0,
      breakdown: [],
      categories: [],
      filters: [{ id: "all", label: "All" }],
      items: [],
    })
  );

  // PM reversal (2026-10-14): show every category the vendor actually set,
  // including ones lib/eventCategories.ts's hidden-set used to merge/hide
  // (e.g. "Birthday" alongside "Birthday Party") — no longer filtered here.
  // filterHiddenEventCategories itself is left in place for other surfaces
  // that still want it; this package detail mapping just stops calling it.
  const eventCategories = pkg.step1_eventAndCrew?.eventCategories ?? [];
  const crew = pkg.step1_eventAndCrew?.crewSize;
  // Unit decided on all of the package's duration fields together, the same
  // rule the card and the backend migration use.
  const { durationOfSetup } = packageDurationsInHours(pkg.step1_eventAndCrew);
  // pricingPreview.subtotal is the backend's own authoritative price for
  // THIS package (same fallback chain cart/checkout use server-side) —
  // preferred over re-deriving it client-side via priceOf(), which can only
  // ever approximate that logic and has drifted from it before (see
  // priceOf's comment). Falls back to priceOf(pkg) only if the preview is
  // ever missing (e.g. mock data path never populates it).
  const price = response.pricingPreview?.subtotal ?? priceOf(pkg);
  // The sibling-variant fetch above re-derives every card's price via
  // priceOf(groupPkg) (that lighter endpoint carries no pricingPreview) —
  // patch just the current package's own card back to the authoritative
  // number so "Book & pay" and the variant card agree with each other too.
  variants = variants.map((variant) => (variant.id === pkg._id ? { ...variant, price: price + teamAndEquipmentOf(pkg) } : variant));
  const slug = VENDOR_TYPE_TO_CATEGORY[pkg.vendorType] ?? "";
  const categoryMeta = CATEGORY_META[slug];
  const setups = pkg.step2_productsAndPricing?.setups ?? [];
  // Decorator / DJ / Photographer bookings aren't priced or scoped by
  // headcount, so the PDP booking form drops the guest-count field for them.
  const requiresGuestCount = !["Decorator", "DJArtist", "PAV"].includes(pkg.vendorType);
  const teamAndEquipmentCharge = pkg.step3_policiesAndCharges?.teamAndEquipment?.price ?? 0;
  const includedItems = distributeTeamAndEquipmentCharge(mapIncludedItems(pkg), teamAndEquipmentCharge);

  const detail: PackageDetail = {
    id: pkg._id,
    categoryLabel: VENDOR_CATEGORIES.find((c) => c.id === slug)?.label ?? pkg.vendorType,
    categorySlug: slug,
    categoryIcon: categoryMeta?.icon,
    categoryGradientFrom: categoryMeta?.gradientFrom,
    eventTags: eventCategories.slice(0, 3),
    moreEventTagsCount: Math.max(0, eventCategories.length - 3),
    // Full, uncapped list — eventTags above is just the pill display near
    // the title (capped to 3 + a counter); StickyBookingCard's Event Type
    // dropdown needs every category this package is actually tagged for.
    eventCategories,
    title: pkg.step1_eventAndCrew?.packageName ?? "Package",
    instantBooking: pkg.bookingSettings?.bookingType === "Ready-to-Book",
    requiresGuestCount,
    vendorName: vendor?.pocName ?? "Vendor",
    rating: vendor?.rating ?? reviews.average,
    reviewCount: reviews.total,
    locationSummary:
      [sanitizeCityName(vendor?.city), ...getServiceAreaNames(vendor?.serviceAreas).slice(0, 2)].filter(Boolean).join(", ") || "—",
    // Same composition as locationSummary, just uncapped — what "See the
    // location" expands to (city + every service area, not just the first 2).
    fullLocationSummary:
      [sanitizeCityName(vendor?.city), ...getServiceAreaNames(vendor?.serviceAreas)].filter(Boolean).join(", ") || "—",
    // What the header's pill-chip row (Figma node 2404:22954) maps over —
    // deliberately ONLY the vendor's own serviceAreas field, no city mixed
    // in (PM's explicit instruction, 2026-10-12). Not the same composition
    // as locationSummary/fullLocationSummary above. getServiceAreaNames
    // also handles serviceAreas' real `[{ area, sublocalities }]` shape
    // (declared as string[] in the raw API type, but not actually that at
    // runtime for any vendor who's re-saved since 2026-10-07) — a plain
    // spread here would render "[object Object]" chips for those vendors.
    locationList: getServiceAreaNames(vendor?.serviceAreas),
    serviceAreaGroups: serviceAreaGroupsOf(vendor?.serviceAreas),
    gallery: mapGallery(pkg),
    variants,
    defaultVariantId: pkg._id,
    summary: {
      setupsLabel: setups.length
        ? `${setups.length} — ${setups.map((s) => s.name).filter(Boolean).slice(0, 3).join(", ")}`
        : "—",
      serviceArea: getServiceAreaNames(vendor?.serviceAreas).join(", ") || sanitizeCityName(vendor?.city) || "—",
      serviceAreaList: getServiceAreaNames(vendor?.serviceAreas).length
        ? getServiceAreaNames(vendor?.serviceAreas)
        : sanitizeCityName(vendor?.city)
          ? [sanitizeCityName(vendor?.city)!]
          : undefined,
      // durationOfSetup is lead time needed before the event starts — a
      // single number, not a range (step1_eventAndCrew.duration is a
      // different field entirely: how long the EVENT itself runs). Hours,
      // after packageDurationsInHours above.
      setupTime: durationOfSetup ? formatSetupTime(durationOfSetup) : "—",
      crewSize:
        crew?.minPeople || crew?.maxPeople
          ? `${crew.minPeople && crew.maxPeople && crew.minPeople !== crew.maxPeople ? `${crew.minPeople}-${crew.maxPeople}` : (crew.minPeople ?? crew.maxPeople)} crew`
          : "—",
    },
    // This is the vendor's package-level write-up (step2_productsAndPricing.included),
    // not a vendor bio — hence "About this package" rather than "About Us" as the
    // section heading (see AboutPackage.tsx). Passed through as the raw array —
    // AboutPackage/parseAboutText.ts decides bullets vs. plain text from its shape,
    // which a pre-joined string would have already destroyed.
    aboutText: pkg.step2_productsAndPricing?.included?.length ? pkg.step2_productsAndPricing.included : ["No description provided yet."],
    includedItems,
    notIncluded: mapNotIncluded(pkg),
    vendorRequirements: mapVendorRequirements(pkg),
    instructionFacts: mapInstructionFacts(pkg),
    addons: mapAddons(pkg),
    // Placeholder — replaced below once the token amount and vendor are known.
    paymentProtection: { points: [], footnote: "" },
    policies: mapPolicies(pkg),
    paymentMilestones: mapPaymentMilestones(pkg),
    vendor: mapVendor(pkg, response.vendorStats?.eventsCompleted ?? 0),
    reviews,
    pricing: (() => {
      // Same teamAndEquipmentCharge already distributed into includedItems
      // above — this `pricing` object still carries the flat figure for
      // whatever reads it directly (e.g. token-amount math below, which
      // needs the real total regardless of how it's itemized on screen),
      // just no longer shown as a line of its own anywhere customer-facing.
      // REAL BUG FOUND 2026-09-26 (product-manager-reported: an
      // inclusive-GST package still showed and added GST on the PDP,
      // inflating the estimated total): this read gstRatePercent
      // unconditionally, never checking gstInclusive at all. The backend's
      // own pricing engine (cartPricingService.js's computeGst) already
      // has the correct rule — GST is only ever a separate, added charge
      // when the vendor marked the price NOT inclusive of GST; when
      // gstInclusive is true, the rate is already baked into `price` and
      // must never be shown or added again. This PDP-only mapper had
      // silently drifted from that rule since it computes its own
      // estimate independently rather than calling the shared quote
      // engine (StickyBookingCard/Cart/Checkout all agree via that
      // engine; only this initial page-load estimate didn't).
      const gstInclusive = !!pkg.step3_policiesAndCharges?.gstInclusive;
      const gstPercent = gstInclusive ? 0 : (pkg.step3_policiesAndCharges?.gstRatePercent ?? 0);
      const preGstTotal = price + teamAndEquipmentCharge;
      // The token/advance amount ("Book & pay X") is a percentage of the
      // full upfront cost the customer actually owes — package price + team
      // & equipment + GST — same base cart/checkout use. Feeding it the
      // pre-GST subtotal alone under-quoted the advance due (₹520 vs cart's
      // ₹614 on an 18%-GST, 20%-token package: 2600 → 3068 with GST → 613.6
      // rounds to 614), disagreeing with what cart later asked for on the
      // exact same package.
      const gstAmount = Math.round((preGstTotal * gstPercent) / 100);
      const tokenSettings =
        pkg.bookingSettings?.paymentType === "Token" ? pkg.bookingSettings.token : undefined;
      return {
        gstPercent,
        tokenAmount: tokenAmountFor(pkg, preGstTotal + gstAmount),
        tokenType: tokenSettings?.tokenType ?? null,
        tokenValue: tokenSettings?.value ?? null,
        teamAndEquipmentCharge,
        teamAndEquipmentBillingUnit: pkg.step3_policiesAndCharges?.teamAndEquipment?.billingUnit,
        overtimeChargeRate: pkg.step3_policiesAndCharges?.overtimeCharges?.price ?? 0,
        overtimeBillingUnit: pkg.step3_policiesAndCharges?.overtimeCharges?.billingUnit,
      };
    })(),
  };
  detail.paymentProtection = buildPaymentProtection(pkg, detail);
  return detail;
}

const VENDOR_NOUN: Record<string, string> = {
  Decorator: "decorator",
  VenueProvider: "venue",
  DJArtist: "DJ",
  PAV: "photographer",
};

// "Payment protection" bullets (Figma node 3642:93999). The token amount, the
// vendor's name, the balance due date and the vendor type come from the
// package; the faulty-items and vendor-cancellation promises are
// platform-wide.
function buildPaymentProtection(pkg: RawFullPackage, detail: PackageDetail): PackageDetail["paymentProtection"] {
  const vendorName = detail.vendor.name;
  const noun = VENDOR_NOUN[pkg.vendorType] ?? "vendor";
  const points: string[] = [];

  const tokenAmount = detail.pricing.tokenAmount;
  const planning = pkg.vendorType === "Decorator" ? "the mood-board process" : "planning with your vendor";
  if (tokenAmount > 0) {
    points.push(`The ${formatPrice(tokenAmount)} token holds your date on ${vendorName}'s calendar and starts ${planning}.`);
  } else {
    points.push(`Your booking holds your date on ${vendorName}'s calendar and starts ${planning}.`);
  }

  // Balance due: the last milestone that is due before / on the event, else the generic line.
  const balance = [...detail.paymentMilestones]
    .reverse()
    .find((m) => m.dueLabel && !/at booking/i.test(m.dueLabel));
  points.push(
    balance
      ? `The balance covers materials, crew, transport and teardown, and is due ${balance.dueLabel}.`
      : "The balance covers materials, crew, transport and teardown, and is due as per the payment timeline shown at checkout."
  );

  points.push(
    "Faulty items policy: any item damaged, wilted or missing at handover is replaced within 2 hrs or refunded at the item price shown in What's included."
  );
  points.push(
    `If the vendor cancels for any reason, you get 100% back within 5 working days, plus help re-booking a comparable ${noun}.`
  );

  return { points, footnote: "Held safely by Eventory until setup is complete." };
}
