// The colours a vendor can offer on an item (name + hex). Single source of truth:
// the vendor's "Add Colors" picker AND the customer-side dots both read this, so
// the circle a customer sees is the circle the vendor picked. The backend stores
// only the NAME, so the customer side looks the hex up here by name.
export const VENDOR_COLOUR_OPTIONS = [
  { name: 'White', hex: '#FFFFFF' },
  { name: 'Red', hex: '#EF4444' },
  { name: 'Blue', hex: '#3B82F6' },
  { name: 'Green', hex: '#22C55E' },
  { name: 'Burgundy', hex: '#800020' },
  { name: 'Fuchsia', hex: '#D946EF' },
  { name: 'Champagne', hex: '#F7E7CE' },
  { name: 'Orange', hex: '#F97316' },
  { name: 'Brown', hex: '#A52A2A' },
  { name: 'Mango', hex: '#FF8243' },
  { name: 'Maroon', hex: '#800000' },
  { name: 'Gold', hex: '#EAB308' },
  { name: 'Teal', hex: '#14B8A6' },
  { name: 'Peach', hex: '#FFE5B4' },
  { name: 'Cream/Ivory', hex: '#FFFDD0' },
  { name: 'Rose Gold', hex: '#B76E79' },
  { name: 'Navy Blue', hex: '#000080' },
  { name: 'Copper', hex: '#B87333' },
  { name: 'Saffron', hex: '#F4C430' },
  { name: 'Purple', hex: '#A855F7' },
  { name: 'Emerald', hex: '#10B981' },
  { name: 'Royal Blue', hex: '#4169E1' },
  { name: 'Pastel Pink', hex: '#FBCFE8' },
  { name: 'Blush', hex: '#FCE7F3' },
  { name: 'Coral', hex: '#FB923C' },
  { name: 'Mustard', hex: '#FACC15' },
] as const;

const BY_NAME = new Map<string, string>(VENDOR_COLOUR_OPTIONS.map((c) => [c.name.trim().toLowerCase(), c.hex]));

/** Exact (case-insensitive) match on a vendor palette name, else undefined. */
export function vendorColourHex(name: string): string | undefined {
  return BY_NAME.get(name.trim().toLowerCase());
}
