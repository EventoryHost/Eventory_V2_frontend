"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { suggestServiceLocations } from "@/lib/customerDiscoveryApi";
import { suggestionText } from "../hooks/useLocationSuggestions";

// Figma 4236:46362 - "Available in these areas": the areas the vendor serves,
// grouped by city. Picking one and confirming sets the event location.
export default function ServiceableLocationsModal({
  isOpen,
  onClose,
  vendorName,
  groups,
  currentLocation,
  onConfirm,
}: {
  isOpen: boolean;
  onClose: () => void;
  vendorName: string;
  groups: { city: string; areas: string[] }[];
  /** The location the customer entered, which is outside the service area. */
  currentLocation: string;
  /** Receives the location text to use; it carries a pincode when one could be found. */
  onConfirm: (location: string) => void;
}) {
  const [selected, setSelected] = useState<{ city: string; area: string } | null>(null);
  const [isResolving, setIsResolving] = useState(false);
  const [isScrolling, setIsScrolling] = useState(false);
  const scrollTimer = useRef<number | undefined>(undefined);

  function handleScroll() {
    setIsScrolling(true);
    window.clearTimeout(scrollTimer.current);
    scrollTimer.current = window.setTimeout(() => setIsScrolling(false), 700);
  }
  useEffect(() => () => window.clearTimeout(scrollTimer.current), []);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === "undefined") return null;

  // Names the place the customer typed, without the pincode / district tail.
  const shownLocation = currentLocation.split(",")[0]?.trim() || currentLocation;
  const vendor = vendorName || "This vendor";

  async function choose(city: string, area: string) {
    if (isResolving) return;
    setSelected({ city, area });
    setIsResolving(true);
    // The availability check needs a pincode, so look one up for the chosen area.
    // If none is found, the plain "Area, City" text is used.
    const fallback = area === city ? city : `${area}, ${city}`;
    let text = fallback;
    try {
      const matches = await suggestServiceLocations(fallback);
      if (matches[0]) text = suggestionText(matches[0]);
    } catch {
      // keep the fallback text
    }
    setIsResolving(false);
    setSelected(null);
    onConfirm(text);
    onClose();
  }

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Available in these areas"
        className="relative flex max-h-[calc(100vh-32px)] w-full max-w-[690px] flex-col overflow-hidden rounded-[20px] bg-white shadow-[0px_24px_48px_0px_rgba(0,0,0,0.18)]"
      >
        <div className="flex items-start justify-between gap-4 px-6 pt-6">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <p className="font-figtree text-[20px] leading-7 font-semibold text-[#030303]">Available in these areas</p>
            <p className="font-figtree text-[14px] leading-5 text-[#71717B]">
              {vendor} sets up at events in the areas below. Tap one to update your event location.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#E4E4E7] bg-white"
          >
            <img src="/images/customer/package-detail/modal-close.svg" alt="" width={16} height={16} />
          </button>
        </div>

        {currentLocation.trim() && (
          <div className="px-6 pt-4">
            <div className="flex items-center gap-2.5 rounded-xl border border-[#FFCAC5] bg-[#FFF2F1] px-3.5 py-2.5">
              <img src="/images/customer/package-detail/modal-pin.svg" alt="" width={18} height={18} className="shrink-0" />
              <p className="min-w-0 flex-1 font-figtree text-[14px] leading-5 text-[#C81E0D]">
                <span className="font-semibold">{shownLocation}</span>{" "}
                is outside this vendor&rsquo;s service area
              </p>
            </div>
          </div>
        )}

        <div
          onScroll={handleScroll}
          className={`fade-scrollbar flex flex-col gap-5 overflow-y-auto px-6 py-5 ${isScrolling ? "is-scrolling" : ""}`}
        >
          {groups.length === 0 ? (
            <p className="font-figtree text-[14px] leading-5 text-[#71717B]">
              This vendor hasn&rsquo;t listed specific areas yet.
            </p>
          ) : (
            groups.map((group) => (
              <div key={group.city} className="flex flex-col gap-2.5">
                <div className="flex items-center gap-2 whitespace-nowrap">
                  <p className="font-figtree text-[14px] leading-5 font-semibold text-[#030303]">{group.city}</p>
                  <p className="font-figtree text-[12px] leading-[18px] text-[#71717B]">
                    {group.areas.length} {group.areas.length === 1 ? "area" : "areas"}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {group.areas.map((area) => {
                    const isSelected = selected?.city === group.city && selected.area === area;
                    return (
                      <button
                        key={area}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => void choose(group.city, area)}
                        className={`cursor-pointer rounded-full border px-3.5 py-2 font-figtree text-[14px] leading-5 font-medium whitespace-nowrap ${
                          isSelected
                            ? "border-[#EA1D3B] bg-[#FDEEF0] text-[#B4112A]"
                            : "border-[#E4E4E7] bg-white text-[#3F3F47]"
                        }`}
                      >
                        {area}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

      </div>
    </div>,
    document.body
  );
}
