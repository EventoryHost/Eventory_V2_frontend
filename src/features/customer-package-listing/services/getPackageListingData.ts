import { browsePackages, getPackagesFilters } from "@/lib/customerDiscoveryApi";
import { groupEventCategories } from "@/lib/eventCategoryGroups";
import { VENDOR_CATEGORIES } from "@/features/customer-vendors/data/filterConfig";
import { mapPackageToListItem } from "../mappers";
import { PACKAGES_PAGE_SIZE, RECOMMENDED_LIMIT } from "../data/filterConfig";
import type { PackageListingData } from "../types";

/**
 * Initial data for the package listing (/packages/browse), server-fetched
 * once for the "all categories" tab. Category/sort/search/paging after that
 * go straight back to browsePackages client-side — see
 * PackageListingContent.tsx.
 *
 * The "Recommendation" strip below the results is a second, rating-sorted
 * read so it isn't just the first page repeated.
 */
export async function getPackageListingData(): Promise<PackageListingData> {
  const [packagesResponse, filtersResponse, recommendedResponse] = await Promise.all([
    browsePackages({ sort: "newest", page: 1, limit: PACKAGES_PAGE_SIZE }),
    getPackagesFilters(),
    browsePackages({ sort: "rating", page: 1, limit: RECOMMENDED_LIMIT }).catch(() => null),
  ]);

  return {
    // Decorator leads the tabs (after "All"); the shared list keeps its own order for other pages.
    categories: [
      ...VENDOR_CATEGORIES.filter((c) => c.id === "all"),
      ...VENDOR_CATEGORIES.filter((c) => c.id === "decorator"),
      ...VENDOR_CATEGORIES.filter((c) => c.id !== "all" && c.id !== "decorator"),
    ],
    packages: packagesResponse.packages.map(mapPackageToListItem),
    total: packagesResponse.total,
    totalPages: packagesResponse.totalPages,
    // PM reversal (2026-10-14): show every real, unique event category the
    // backend's facet aggregation returns (GET /customer/packages/filters),
    // including ones previously merged/hidden as duplicates — THEN merge
    // near-duplicate variants ("Birthday"/"Birthday Party"/"Birthday Party
    // Decoration") into one option by keyword family (lib/eventCategoryGroups.ts).
    // Selecting the merged option matches every real variant server-side.
    eventCategoryOptions: groupEventCategories(filtersResponse.filters.eventCategories),
    recommended: (recommendedResponse?.packages ?? []).map(mapPackageToListItem),
  };
}
