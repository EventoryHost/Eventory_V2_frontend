import { ALL_EXTENDED_COLOURS } from "../data/extendedColorPalette";
import type { IncludedItemLine } from "../types";

function resolveCustomColour(id: string) {
  return ALL_EXTENDED_COLOURS.find((c) => c.id === id);
}

// White (and near-white) swatches vanish against the white page, so they go
// last when picking which 3 dots to draw — shown only if nothing else fills the slots.
function isWhiteish(swatch: string) {
  const hex = swatch.trim().replace("#", "");
  const full = hex.length === 3 ? hex.replace(/./g, (c) => c + c) : hex;
  if (!/^[0-9a-f]{6}$/i.test(full)) return false;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16));
  return r >= 240 && g >= 240 && b >= 240;
}

/**
 * Figma nodes 3233:25979 (single colour — "Chosen" chip: swatch dot + the
 * colour's name) and 3233:26143 (2+ colours — overlapping swatches + "N
 * colours", no names). Shown next to an item's label in the What's
 * Included checklist (IncludedItems.tsx).
 *
 * `customColours` (picked via the Customize items modal, extended palette)
 * takes priority over `colours` (the vendor's own single-select palette,
 * freely changeable in the item-details view, SetupDetailPanel.tsx) — if
 * the customer has explicitly customized the colour, that's what's shown.
 */
export default function ItemColourBadge({ item }: { item: IncludedItemLine }) {
  const custom = item.customColours ?? [];

  if (custom.length >= 2) {
    const swatches = custom.map(resolveCustomColour).filter((c): c is NonNullable<typeof c> => Boolean(c));
    if (swatches.length === 0) return null;
    // Figma node 3233:26143 always draws 3 overlapping swatches regardless
    // of how many colours were actually picked — PM request 2026-11-02:
    // "always show 3 colors, if more than one present". With exactly 2
    // real swatches, the 3rd cycles back to the first rather than leaving
    // a visibly thinner stack.
    const display = Array.from({ length: 3 }, (_, i) => swatches[i % swatches.length]);
    return (
      <span className="flex shrink-0 items-center gap-1.5">
        <span className="flex items-center">
          {display.map((colour, i) => (
            <span
              key={`${colour.id}-${i}`}
              className="h-3 w-3 shrink-0 rounded-full border border-white"
              style={{ backgroundColor: colour.swatch, marginLeft: i === 0 ? 0 : -4 }}
            />
          ))}
        </span>
        <span className="font-figtree text-[12px] leading-4 whitespace-nowrap text-[#71717B]">
          {custom.length} colour{custom.length === 1 ? "" : "s"}
        </span>
      </span>
    );
  }

  // Nothing chosen yet: with 2+ vendor colours on offer, show their swatches
  // and the option count (Figma 3642:93559); a lone option falls through and
  // renders as the normal single-colour chip below.
  const options = item.colourOptions ?? [];
  if (custom.length === 0 && (item.colours?.length ?? 0) === 0 && options.length >= 2) {
    return (
      <span className="flex shrink-0 items-center gap-1.5">
        <span className="flex items-center">
          {[...options]
            .sort((a, b) => Number(isWhiteish(a.swatch)) - Number(isWhiteish(b.swatch)))
            .slice(0, 3)
            .map((colour, i) => (
            <span
              key={`${colour.id}-${i}`}
              className={`h-3 w-3 shrink-0 rounded-full border ${isWhiteish(colour.swatch) ? "border-black/20" : "border-white"}`}
              style={{ backgroundColor: colour.swatch, marginLeft: i === 0 ? 0 : -4 }}
            />
          ))}
        </span>
        <span className="font-figtree text-[12px] leading-4 whitespace-nowrap text-[#71717B]">
          {options.length} colours
        </span>
      </span>
    );
  }

  const singleId = custom[0] ?? (item.colours?.length === 1
    ? item.colours[0]
    : options.length === 1 && !item.colours?.length
      ? options[0].id
      : undefined);
  if (!singleId) return null;
  const colour = custom[0] ? resolveCustomColour(singleId) : item.colourOptions?.find((c) => c.id === singleId);
  if (!colour) return null;

  return (
    <span className="flex shrink-0 items-center gap-1.5 rounded-[6px] bg-[#F4F4F5] py-0.5 pr-2 pl-1.5">
      {/* Names that are not a real colour ("Theme Assorted", "Custom Theme") fall back to grey: show just the label. */}
      {colour.swatch.toUpperCase() !== "#D0D0D0" && (
        <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: colour.swatch }} />
      )}
      <span className="font-figtree text-[12px] leading-4 font-medium whitespace-nowrap text-[#030303]">
        {colour.label}
      </span>
    </span>
  );
}
