/**
 * The advance due at booking is rounded up to the next ₹100, never above the
 * total. Same rule as the backend quote (cartPricingService.js), which is what
 * actually gets charged.
 */
export function roundUpToken(rawToken: number, total: number): number {
  if (rawToken <= 0) return 0;
  return Math.min(Math.ceil(Math.round(rawToken * 100) / 10000) * 100, total);
}
