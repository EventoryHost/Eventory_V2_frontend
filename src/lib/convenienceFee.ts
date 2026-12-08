import type { RawCartQuote, RawCartQuoteLine } from "./customerCartApi";

const HINT =
  "A platform service & security fee. It varies by the vendor's size and track record, the package price, and how close to the event you book.";

const PENDING_VALUE = "Set your event date";

/**
 * The "Service & security fee" line for a cart / checkout Payment Summary,
 * from a live quote (GET /customer/cart/quote or a checkout session's
 * lockedQuote — identical shape). Returns null when the fee doesn't apply
 * to this order at all (kill-switch off, or no eligible line).
 *
 * When `convenienceFeeComplete` is false, at least one line couldn't
 * compute its fee yet (missing event date), so we show a "set your event
 * date" prompt rather than a misleading ₹0 — the backend's own guidance.
 */
export function buildConvenienceFeeRow(
  quote: Pick<RawCartQuote, "convenienceFee" | "convenienceFeeConfigured" | "convenienceFeeComplete">,
  formatPrice: (n: number) => string
): { label: string; value: string; hint: string } | null {
  if (!quote.convenienceFeeConfigured) return null;
  return {
    label: "Service & security fee",
    value: quote.convenienceFeeComplete ? formatPrice(quote.convenienceFee) : PENDING_VALUE,
    hint: HINT,
  };
}

/**
 * One package's price as the cart and review pages show it: package + GST +
 * service fee (add-ons and chargeable items are listed separately). Null until
 * the line has a fee, i.e. before it has an event date.
 */
export function packagePriceWithFee(line: RawCartQuoteLine | undefined): number | null {
  if (!line?.convenienceFeeConfigured || line.lineTotalInclGst == null) return null;
  return line.lineTotalInclGst + (line.convenienceFee ?? 0) - (line.addonsTotal ?? 0) - (line.chargeableItemsTotal ?? 0);
}

/**
 * One cart line's full total: package + add-ons + GST + service fee. This is
 * what the cart card shows, so a single-item cart's card matches the Grand
 * total. (packagePriceWithFee subtracts the pre-GST add-on amount from a
 * GST-inclusive total, so it leaves the add-ons' GST and fee inside the
 * package price and never lines up with the Grand total once add-ons exist.)
 */
export function lineTotalWithFee(line: RawCartQuoteLine | undefined): number | null {
  if (!line?.convenienceFeeConfigured || line.lineTotalInclGst == null) return null;
  return line.lineTotalInclGst + (line.convenienceFee ?? 0);
}
