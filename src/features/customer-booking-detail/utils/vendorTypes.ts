// Backend vendorType → what the customer reads, and its category icon. Same
// values as customer-payment/services/getBookingSuccessData.ts; kept local,
// the pattern that file and customer-cart/utils/categoryMeta.ts already use.

const LABEL: Record<string, string> = {
  Decorator: "Decorator",
  Caterer: "Caterer",
  VenueProvider: "Venue Provider",
  DJArtist: "DJ Artist",
  MakeupArtist: "Makeup Artist",
  PAV: "Photographer",
};

const ICON: Record<string, string> = {
  Decorator: "/images/customer/decorator.png",
  Caterer: "/images/customer/caterers.png",
  VenueProvider: "/images/customer/venue.png",
  DJArtist: "/images/customer/dj.png",
  MakeupArtist: "/images/customer/makeup.png",
  PAV: "/images/customer/video.png",
};

export const vendorTypeLabel = (type?: string | null) => (type && LABEL[type]) || "Vendor";
export const vendorTypeIcon = (type?: string | null) => (type && ICON[type]) || null;
