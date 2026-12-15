import { Check } from "lucide-react";
import type { RawPackageServiceability } from "@/lib/customerPackageDetailApi";

export type ServiceabilityState =
  | { status: "idle" }
  | { status: "no-pincode" }
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; data: RawPackageServiceability };

/**
 * Placeholder UI (design hasn't handed over the real one yet) for whether
 * this vendor serves the customer's event location. Only a confirmed
 * SERVICE_AREA_MATCH is shown as good news — CITY_LEVEL_FALLBACK and
 * NO_AREAS_DECLARED are serviceable but not confirmed local matches, so
 * they show nothing rather than overclaiming.
 */
export default function LocationServiceability({
  state,
  onCheckLocations,
  unconfirmed = false,
  verified = false,
}: {
  state: ServiceabilityState;
  /** Typed text that couldn't be confirmed (no pincode, not picked from suggestions): shows the same "not available" notice. */
  unconfirmed?: boolean;
  /** Picked from the "Available in these areas" modal: already known to be served, so no check runs and the tick shows directly. */
  verified?: boolean;
  /** When given, an unavailable location shows the short red notice (Figma 4236:43435) with a "Check locations" link that calls this. */
  onCheckLocations?: () => void;
}) {
  if (verified) {
    return (
      <p className="mt-1 hidden items-center gap-1 font-figtree text-[11px] leading-4 text-[#15803D] lg:flex">
        <Check aria-hidden className="size-3 shrink-0" strokeWidth={2.5} />
        Available at this location
      </p>
    );
  }
  if (unconfirmed && onCheckLocations) {
    return (
      <p className="mt-1 font-figtree text-[11px] leading-4 text-[#C81E0D]">
        This Package isn&rsquo;t available at your location.{" "}
        <button type="button" onClick={onCheckLocations} className="cursor-pointer underline">
          Check locations
        </button>
      </p>
    );
  }
  if (state.status === "idle") return null;
  // The check itself failed. Saying nothing left the customer blocked with no explanation.
  if (state.status === "error") {
    return (
      <p className="mt-1.5 font-figtree text-[12px] font-medium text-error-700">
        Couldn&apos;t check availability for this location. Please check it and try again.
      </p>
    );
  }
  if (state.status === "loading") {
    return <p className="mt-1.5 font-figtree text-[11px] font-medium text-[#71717B]">Checking availability for your location…</p>;
  }
  if (state.status === "no-pincode") {
    return null;
  }

  const { data } = state;
  if (data.serviceable) {
    // Laptop view only, same 11px size as the "not available" notice.
    return (
      <p className="mt-1 hidden items-center gap-1 font-figtree text-[11px] leading-4 text-[#15803D] lg:flex">
        <Check aria-hidden className="size-3 shrink-0" strokeWidth={2.5} />
        Available at this location
      </p>
    );
  }

  if (onCheckLocations) {
    return (
      <p className="mt-1 font-figtree text-[11px] leading-4 text-[#C81E0D]">
        This Package isn&rsquo;t available at your location.{" "}
        <button type="button" onClick={onCheckLocations} className="cursor-pointer underline">
          Check locations
        </button>
      </p>
    );
  }

  const cities = data.vendorServiceAreas?.cities ?? [];
  const localities = data.vendorServiceAreas?.localities ?? [];
  const isOutsideRegion = data.reason === "OUTSIDE_SERVICE_REGION";

  return (
    <div className="mt-2 rounded-xl border border-[#FCA5A5]/60 bg-[#FEF2F2] p-3">
      <p className="font-figtree text-[13px] leading-[18px] font-semibold text-[#B91C1C]">
        Not available for your location
      </p>
      {isOutsideRegion ? (
        <p className="mt-1 font-figtree text-[12px] leading-[16.5px] text-[#3F3F47]">
          We don&apos;t serve this area yet. Eventory currently covers Delhi NCR — Delhi, Gurugram, Faridabad, Noida,
          Greater Noida and Ghaziabad.
        </p>
      ) : (
        <>
          <p className="mt-1 font-figtree text-[12px] leading-[16.5px] text-[#3F3F47]">
            This vendor serves the following areas:
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {[...cities, ...localities].map((area) => (
              <span
                key={area}
                className="rounded-full border border-black/10 bg-white px-2.5 py-1 font-figtree text-[11px] font-medium text-[#3F3F47]"
              >
                {area}
              </span>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
