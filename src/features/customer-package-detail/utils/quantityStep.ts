/**
 * Balloons are bought in bulk, so their quantity moves in steps of 50 instead
 * of 1 wherever a +/- control adjusts it (customization modal, new-item flow,
 * add-ons on the package page and in the cart). Typing a number directly
 * still accepts any value.
 */
export const BALLOON_QUANTITY_STEP = 50;

/** Pass every label that could name the item (category, sub-category, title…). */
export function quantityStepFor(...labels: Array<string | null | undefined>): number {
  return labels.some((label) => label && /balloon/i.test(label)) ? BALLOON_QUANTITY_STEP : 1;
}

/**
 * The next quantity when the customer presses + (direction 1) or − (-1).
 * Snaps to a multiple of `step`, so 1 -> 50 -> 100 and 75 -> 100 going up,
 * 100 -> 50 and 75 -> 50 going down. `min` is the floor (0 lets an add-on line
 * be removed by stepping down).
 */
export function stepQuantity(current: number, direction: 1 | -1, step: number, min: number, max = 9999): number {
  const next =
    step <= 1
      ? current + direction
      : direction > 0
        ? Math.floor(current / step) * step + step
        : Math.ceil(current / step) * step - step;
  return Math.min(max, Math.max(min, next));
}
