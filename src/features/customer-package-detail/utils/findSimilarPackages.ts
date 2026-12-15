import { browsePackages, getPackageStartingPrice, type RawPackage } from "@/lib/customerDiscoveryApi";
import { CATEGORY_TO_VENDOR_TYPE } from "@/lib/vendorType";
import { sanitizeCityName } from "@/lib/vendorLocation";
import type { PackageDetail } from "../types";

const CANDIDATE_LIMIT = 48;
// "Similar budget": from half to 1.6x of this package's starting price.
const BUDGET_MIN_FACTOR = 0.5;
const BUDGET_MAX_FACTOR = 1.6;

// Words that say nothing about WHAT a package is: every decorator package says
// "decoration", tiers are called Basic/Premium, and so on.
const NON_TOPIC_WORDS = new Set([
  "a", "an", "and", "at", "for", "in", "of", "on", "the", "to", "with", "by", "our", "your",
  "decoration", "decorations", "decor", "decorating", "setup", "setups", "package", "packages",
  "service", "services", "theme", "themed", "combo", "plan", "special", "best", "new", "complete",
  "basic", "standard", "premium", "deluxe", "luxury", "classic", "essential", "royal", "gold",
  "silver", "platinum", "starter", "ultimate", "grand", "pro", "plus", "lite",
]);

/** Meaningful lowercase words (plurals folded) from a few labels — what the package is actually about. */
function topicWords(labels: (string | undefined)[]): Set<string> {
  const words = new Set<string>();
  for (const label of labels) {
    for (const raw of (label ?? "").toLowerCase().split(/[^\p{L}\p{N}]+/u)) {
      if (raw.length < 3 || NON_TOPIC_WORDS.has(raw)) continue;
      words.add(raw.length > 3 && raw.endsWith("s") && !raw.endsWith("ss") ? raw.slice(0, -1) : raw);
    }
  }
  return words;
}

function currentTopicWords(current: PackageDetail): Set<string> {
  return topicWords([
    current.title,
    ...current.includedItems.map((item) => item.title),
    ...current.includedItems.flatMap((item) => item.themeOptions ?? []),
  ]);
}

function candidateTopicWords(pkg: RawPackage): Set<string> {
  // Setup names exist at runtime on Decorator packages even though RawPackage's type only lists themes/items.
  const setups = (pkg.step2_productsAndPricing?.setups ?? []) as { name?: string; themes?: string[] }[];
  return topicWords([pkg.step1_eventAndCrew?.packageName, ...setups.map((setup) => setup.name), ...setups.flatMap((setup) => setup.themes ?? [])]);
}

function startingPrice(detail: PackageDetail): number {
  return detail.variants.find((variant) => variant.id === detail.defaultVariantId)?.price ?? detail.variants[0]?.price ?? 0;
}

/**
 * Picks the packages most like the one being viewed: same category, ranked by
 * how many of its event types they share, how close the price is, and whether
 * the vendor serves the same city. Variants of this same package are skipped
 * (the same product at another tier). Budget filtering is relaxed if too few
 * candidates fall inside it. With `otherVendorsOnly`, the viewed package's own
 * vendor is skipped as well.
 */
export async function findSimilarPackages(
  current: PackageDetail,
  options: { count: number; otherVendorsOnly?: boolean }
): Promise<RawPackage[]> {
  const vendorType = CATEGORY_TO_VENDOR_TYPE[current.categorySlug];
  if (!vendorType) return [];
  const currentPrice = startingPrice(current);

  const inBudget =
    currentPrice > 0
      ? await browsePackages({
          vendorType,
          minPrice: Math.floor(currentPrice * BUDGET_MIN_FACTOR),
          maxPrice: Math.ceil(currentPrice * BUDGET_MAX_FACTOR),
          limit: CANDIDATE_LIMIT,
        }).catch(() => null)
      : null;
  const topic = currentTopicWords(current);
  // The title's own topic words, searched together, pull in the genuinely related
  // packages even when they sit outside the price band or the newest 48.
  const titleTopic = [...topicWords([current.title])].slice(0, 3).join(" ");
  const related = titleTopic ? await browsePackages({ vendorType, q: titleTopic, limit: CANDIDATE_LIMIT }).catch(() => null) : null;
  let candidates = [...(related?.packages ?? []), ...(inBudget?.packages ?? [])];
  if (candidates.length < options.count + 1) {
    const any = await browsePackages({ vendorType, limit: CANDIDATE_LIMIT }).catch(() => null);
    candidates = [...candidates, ...(any?.packages ?? [])];
  }

  const currentEvents = new Set(current.eventCategories.map((event) => event.trim().toLowerCase()));
  const currentCities = new Set(current.locationList.map((place) => place.trim().toLowerCase()));
  const currentVariantIds = new Set(current.variants.map((variant) => variant.id));
  const seen = new Set<string>();

  return candidates
    .filter((pkg) => {
      if (pkg._id === current.id || currentVariantIds.has(pkg._id) || seen.has(pkg._id)) return false;
      if (options.otherVendorsOnly && pkg.vendorId?.id && pkg.vendorId.id === current.vendor.id) return false;
      seen.add(pkg._id);
      return true;
    })
    .map((pkg) => {
      const sharedEvents = (pkg.step1_eventAndCrew?.eventCategories ?? []).filter((event) =>
        currentEvents.has(event.trim().toLowerCase())
      ).length;
      const city = sanitizeCityName(pkg.vendorId?.city)?.toLowerCase();
      const price = getPackageStartingPrice(pkg);
      const priceGap = currentPrice > 0 && price > 0 ? Math.abs(Math.log(price / currentPrice)) : 1;
      const sharedTopic = [...candidateTopicWords(pkg)].filter((word) => topic.has(word)).length;
      return { pkg, sharedTopic, score: sharedTopic * 4 + sharedEvents * 2 + (city && currentCities.has(city) ? 1 : 0) - priceGap };
    })
    // Same vendor type is not enough ("Car Entry" vs "Baby Shower" are both
    // decorators): a package must share what it is about, or it is not shown.
    // If this package has no usable topic words at all, fall back to a shared event type.
    .filter((entry) => (topic.size > 0 ? entry.sharedTopic > 0 : entry.score >= 2))
    .sort((a, b) => b.score - a.score)
    .slice(0, options.count)
    .map((entry) => entry.pkg);
}
