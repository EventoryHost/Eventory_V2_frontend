"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2 } from "lucide-react";
import { getServiceableCities, suggestServiceLocations, type LocationSuggestion } from "@/lib/customerDiscoveryApi";
import { detectCurrentLocation } from "@/lib/geocoding";

const DETECT_ERRORS: Record<string, string> = {
  imprecise: "Couldn't get a precise enough fix — try searching instead.",
  denied: "Location access was denied — allow it in your browser, or search instead.",
  unsupported: "Your browser doesn't support location detection — search instead.",
  error: "Couldn't detect your location — try searching instead.",
};

export interface VenueLocation {
  city: string;
  pincode: string;
}

const FIELD =
  "flex w-full items-center gap-4 rounded-xl border border-[#E4E4E7] bg-white px-3.5 py-3 text-left";

function suggestionLine(item: LocationSuggestion) {
  return [item.pincode, item.area, item.district].filter(Boolean).join(", ");
}

function Radio() {
  return <span aria-hidden className="size-4 shrink-0 rounded-full border-[1.5px] border-[#71717B]" />;
}

/**
 * "Where are you located" — opened by Edit on a saved venue (Figma 3642:128457
 * city list, 3642:128393 locality search, 3642:128329 locality chosen). Picks a
 * city, then a serviceable locality (or pincode) in it; Confirm hands back the
 * new city + pincode for the venue.
 */
export default function VenueLocationModal({
  initialCity,
  isBusy,
  onConfirm,
  onClose,
}: {
  initialCity: string;
  isBusy: boolean;
  onConfirm: (location: VenueLocation) => void;
  onClose: () => void;
}) {
  const [cities, setCities] = useState<string[]>([]);
  const [city, setCity] = useState(initialCity);
  const [isCityOpen, setIsCityOpen] = useState(!initialCity);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<LocationSuggestion[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [picked, setPicked] = useState<LocationSuggestion | null>(null);
  const [isDetecting, setIsDetecting] = useState(false);
  const [detectError, setDetectError] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    getServiceableCities()
      .then(setCities)
      .catch(() => {
        // An empty list is honest; a hardcoded one would drift from the real region.
      });
  }, []);

  // Localities for the chosen city. With nothing typed, search by the city
  // itself so the list isn't empty; typed text narrows it. Results are kept to
  // the chosen city when the dataset says which city/district they belong to.
  useEffect(() => {
    if (picked || isCityOpen) return;
    const term = query.trim() || city.trim();
    if (term.length < 2) return;
    const controller = new AbortController();
    const debounce = setTimeout(() => {
      setIsSearching(true);
      suggestServiceLocations(term, controller.signal)
        .then((list) => {
          const wanted = city.trim().toLowerCase();
          const inCity = list.filter(
            (item) => item.city?.toLowerCase() === wanted || item.district?.toLowerCase() === wanted
          );
          setResults(query.trim() && inCity.length === 0 ? list : inCity.length > 0 ? inCity : list);
        })
        .catch(() => {})
        .finally(() => setIsSearching(false));
    }, 150);
    return () => {
      clearTimeout(debounce);
      controller.abort();
    };
  }, [query, city, picked, isCityOpen]);

  function chooseCity(next: string) {
    setCity(next);
    setIsCityOpen(false);
    setQuery("");
    setPicked(null);
    setResults([]);
    setTimeout(() => searchRef.current?.focus(), 0);
  }

  async function detect() {
    setIsDetecting(true);
    setDetectError(null);
    const outcome = await detectCurrentLocation();
    setIsDetecting(false);
    if (outcome.status === "success") {
      // Detection is district-precision (a label, no pincode) — use it to seed the search.
      setPicked(null);
      setIsCityOpen(false);
      setQuery(outcome.label.split(",")[0]?.trim() ?? "");
      return;
    }
    setDetectError(DETECT_ERRORS[outcome.status]);
  }

  if (typeof document === "undefined") return null;

  const canConfirm = !!picked && !isBusy;

  return createPortal(
    <AnimatePresence>
      <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 max-md:items-end max-md:p-0">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/50"
        />
        <motion.div
          role="dialog"
          aria-modal
          aria-label="Where are you located"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          className="relative hairline-scroll flex max-h-[92dvh] w-full max-w-[460px] flex-col gap-5 overflow-y-auto rounded-2xl bg-white p-5 font-figtree max-md:max-w-none max-md:gap-0 max-md:rounded-b-none max-md:rounded-t-3xl max-md:p-0 max-md:shadow-[0_-8px_30px_#0303031f]"
        >
          {/* Phone: bottom sheet with a grab handle (Figma 3647:130902). */}
          <div className="flex justify-center pt-2 md:hidden">
            <span className="h-1 w-10 rounded-sm bg-[#E4E4E7]" />
          </div>

          <div className="flex items-start justify-between max-md:items-center max-md:gap-3 max-md:px-4 max-md:py-3">
            <div className="flex w-[224px] flex-col gap-1 max-md:w-auto max-md:min-w-0 max-md:flex-1 max-md:gap-0.5">
              <p className="text-[16px] leading-[normal] font-semibold text-[#030303] max-md:text-[20px] max-md:leading-7">Where are you located</p>
              <p className="text-[12px] leading-[normal] text-[#71717B]">Helps us to find packages in your location</p>
            </div>
            <button type="button" onClick={onClose} aria-label="Close" className="shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element -- static svg from Figma */}
              <img src="/images/customer/contact/location/close.svg" alt="" width={24} height={24} className="size-6 md:block max-md:hidden" />
              {/* eslint-disable-next-line @next/next/no-img-element -- static svg from Figma */}
              <img src="/images/customer/contact/close-circle.svg" alt="" width={28} height={28} className="size-7 md:hidden" />
            </button>
          </div>

          <div className="flex flex-col gap-6 max-md:gap-0">
            <div className="flex flex-col items-center gap-3 max-md:border-t max-md:border-[#F4F4F5] max-md:px-4 max-md:pt-3 max-md:pb-4">
              <div className="flex w-full flex-col gap-3">
                <button type="button" onClick={() => setIsCityOpen((open) => !open)} aria-expanded={isCityOpen} className={FIELD}>
                  <span
                    className={`min-w-0 flex-1 truncate text-[14px] leading-5 ${
                      city ? "font-medium text-[#3F3F47]" : "text-[#9F9FA9]"
                    }`}
                  >
                    {city || "Select city"}
                  </span>
                  {/* eslint-disable-next-line @next/next/no-img-element -- static svg from Figma */}
                  <img
                    src="/images/customer/contact/location/arrow-down.svg"
                    alt=""
                    width={20}
                    height={20}
                    className={`size-5 shrink-0 transition-transform ${isCityOpen ? "rotate-180" : ""}`}
                  />
                </button>

                {isCityOpen ? (
                  <div className="hairline-scroll h-[337px] overflow-y-auto rounded-xl bg-white shadow-[0_0_2.5px_#0000001f]">
                    {cities.length === 0 ? (
                      <p className="px-3 py-4 text-[14px] text-[#9F9FA9]">Loading…</p>
                    ) : (
                      cities.map((option) => (
                        <button
                          key={option}
                          type="button"
                          onClick={() => chooseCity(option)}
                          className="flex w-full items-center justify-between px-3 py-4 text-left hover:bg-[#F4F4F5]"
                        >
                          <span className="text-[14px] leading-5 font-medium text-[#030303]">{option}</span>
                          <Radio />
                        </button>
                      ))
                    )}
                  </div>
                ) : (
                  <>
                    {picked ? (
                      <button
                        type="button"
                        onClick={() => {
                          setPicked(null);
                          setQuery("");
                        }}
                        className={FIELD}
                      >
                        <span className="min-w-0 flex-1 truncate text-[14px] leading-5 font-medium text-[#030303]">
                          {suggestionLine(picked)}
                        </span>
                      </button>
                    ) : (
                      <>
                        <input
                          ref={searchRef}
                          value={query}
                          onChange={(event) => setQuery(event.target.value)}
                          placeholder="Search pincode. area, locality, or colony.."
                          className={`${FIELD} text-[14px] leading-5 font-medium text-[#030303] outline-none placeholder:text-[#9F9FA9] focus:border-brand-primary`}
                        />
                        {city && (
                          <div className="hairline-scroll h-[337px] overflow-y-auto rounded-xl bg-white shadow-[0_0_2.5px_#0000001f]">
                            {isSearching && results.length === 0 ? (
                              <p className="px-3 py-4 text-[14px] text-[#9F9FA9]">Searching…</p>
                            ) : results.length === 0 ? (
                              <p className="px-3 py-4 text-[14px] text-[#9F9FA9]">No matches found</p>
                            ) : (
                              results.map((item) => (
                                <button
                                  key={`${item.pincode}-${item.area}`}
                                  type="button"
                                  onClick={() => setPicked(item)}
                                  className="flex w-full items-center gap-3 py-4 pl-3 text-left hover:bg-[#F4F4F5]"
                                >
                                  {/* eslint-disable-next-line @next/next/no-img-element -- static svg from Figma */}
                                  <img src="/images/customer/contact/location/pin.svg" alt="" width={20} height={20} className="size-5 shrink-0" />
                                  <span className="text-[14px] leading-5 font-medium text-[#030303]">{suggestionLine(item)}</span>
                                </button>
                              ))
                            )}
                          </div>
                        )}
                      </>
                    )}
                  </>
                )}
              </div>

              <div className="flex w-full items-center gap-[7px] max-md:hidden">
                <span className="h-px flex-1 bg-[#E4E4E7]" />
                <span className="pb-[3px] text-[11px] leading-4 text-[#9F9FA9]">or</span>
                <span className="h-px flex-1 bg-[#E4E4E7]" />
              </div>

              <button
                type="button"
                onClick={detect}
                disabled={isDetecting}
                className="flex items-center gap-1 text-[12px] leading-[18px] font-medium text-brand-primary disabled:opacity-60 max-md:hidden"
              >
                {isDetecting ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element -- static svg from Figma
                  <img src="/images/customer/contact/location/gps.svg" alt="" width={16} height={16} className="size-4" />
                )}
                {isDetecting ? "Detecting your location…" : "Detect my location"}
              </button>
              {detectError && <p className="text-center text-[12px] text-[#C81E0D]">{detectError}</p>}
            </div>

            <div className="flex flex-col max-md:border-t max-md:border-[#F4F4F5] max-md:px-4 max-md:pt-4 max-md:pb-3">
              <button
                type="button"
                disabled={!canConfirm}
                onClick={() => picked && onConfirm({ city: picked.city || city, pincode: picked.pincode })}
                className="w-full rounded-full border border-transparent bg-brand-primary px-5 py-2 text-[14px] leading-5 font-medium text-white disabled:opacity-50 max-md:px-6 max-md:py-2.5 max-md:text-[16px] max-md:leading-6 max-md:font-semibold"
              >
                {isBusy ? "Saving…" : "Confirm"}
              </button>
              {/* Phone: "Detect my location" sits under Confirm, no "or" divider. */}
              <button
                type="button"
                onClick={detect}
                disabled={isDetecting}
                className="flex min-h-11 items-center justify-center gap-1 py-3 text-[12px] leading-[18px] font-medium text-brand-primary disabled:opacity-60 md:hidden"
              >
                {isDetecting ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element -- static svg from Figma
                  <img src="/images/customer/contact/location/gps.svg" alt="" width={16} height={16} className="size-4" />
                )}
                {isDetecting ? "Detecting your location…" : "Detect my location"}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>,
    document.body
  );
}
