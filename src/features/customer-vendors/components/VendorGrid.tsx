import type { Vendor } from "../types";
import VendorCard from "./VendorCard";

export default function VendorGrid({
  vendors,
  bookmarkedIds,
  onToggleBookmark,
}: {
  vendors: Vendor[];
  bookmarkedIds: ReadonlySet<string>;
  onToggleBookmark: (id: string) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {vendors.map((vendor, index) => (
        <VendorCard
          key={vendor.id}
          // First row's cover photos are the page's LCP: don't lazy-load them.
          eager={index < 3}
          eagerHigh={index === 0}
          vendor={vendor}
          isBookmarked={bookmarkedIds.has(vendor.id)}
          onToggleBookmark={onToggleBookmark}
        />
      ))}
    </div>
  );
}
