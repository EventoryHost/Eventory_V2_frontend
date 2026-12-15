import type { PackageSelectedFilters } from "../types";

const KEY = "eventory:packageListingFilters";

/** Filters the customer last chose on the package listing, or null if none were saved. */
export function loadSavedFilters(): PackageSelectedFilters | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    const out: PackageSelectedFilters = {};
    for (const [section, ids] of Object.entries(parsed as Record<string, unknown>)) {
      if (Array.isArray(ids)) out[section] = ids.filter((id): id is string => typeof id === "string");
    }
    return out;
  } catch {
    return null;
  }
}

export function saveFilters(filters: PackageSelectedFilters) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(filters));
  } catch {
    // Storage full or blocked — the filters just won't carry over.
  }
}
