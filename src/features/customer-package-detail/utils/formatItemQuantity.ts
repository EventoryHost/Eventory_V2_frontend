import type { IncludedItemLine } from "../types";

/**
 * Units that measure how big something is (cm, feet, meters…). A vendor picks
 * one `unit` per item, and for most items that is the size unit that goes with
 * the item's `length` — "Feet" next to a 3 ft neon sign, "CM" next to a 16 cm
 * balloon — not a unit for how many there are.
 */
const SIZE_UNIT = /^(?:mm|cm|m|mtr|mtrs|ft|in|centimet(?:er|re)s?|met(?:er|re)s?|feet|foot|inch(?:es)?)$/i;

/**
 * How an item's quantity reads in the detail views. A size unit is never
 * printed next to the count ("1 Feet", "50 CM"); a unit that does describe the
 * count or amount — Pcs, Bunches, Kg — is kept ("50 Pcs"). The size unit still
 * shows on the Length line.
 */
export function formatItemQuantity(item: Pick<IncludedItemLine, "originalQty" | "unit">): string {
  const unit = item.unit?.trim();
  return unit && !SIZE_UNIT.test(unit) ? `${item.originalQty} ${unit}` : String(item.originalQty);
}
