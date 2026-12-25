"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { useCustomerSession } from "@/features/customer-auth/hooks/useCustomerSession";
import { updateCustomerProfile } from "@/features/customer-auth/services/authService";
import { updateCustomer, type CustomerAddress } from "@/lib/customerSession";
import { draftFromAddress } from "@/features/customer-account/components/AddressFormModal";
import VenueAddressModal from "./VenueAddressModal";
import VenueLocationModal from "./VenueLocationModal";
import { suggestServiceLocations } from "@/lib/customerDiscoveryApi";
import { getPackageServiceability } from "@/lib/customerPackageDetailApi";

/** Matches the validator's `.max(10)` on the addresses array. */
const MAX_ADDRESSES = 10;

/** "B-42, Greater Kailash II, New Delhi 110048" — street lines, city/state, then pincode. */
function venueLine(address: CustomerAddress): string {
  const cityLine = [address.city, address.state].filter(Boolean).join(", ");
  return [address.line1, address.line2, address.landmark, cityLine, address.pincode]
    .filter((part): part is string => Boolean(part && part.trim()))
    .join(", ");
}

function VenueInput({
  icon,
  placeholder,
  value,
  onChange,
}: {
  icon: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="flex items-center gap-4 rounded-xl border border-[#E4E4E7] bg-white px-3.5 py-3">
      {/* eslint-disable-next-line @next/next/no-img-element -- tiny static svg from Figma */}
      <img src={`/images/customer/contact/${icon}.svg`} alt="" width={20} height={20} className="h-5 w-5 shrink-0" />
      <input
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="min-w-0 flex-1 bg-transparent font-figtree text-[14px] leading-5 text-[#030303] outline-none placeholder:text-[#9F9FA9]"
      />
    </label>
  );
}

/**
 * "Where's the event?" — pick one of the customer's saved addresses as the
 * venue, or add a new one (saved to their profile the same way as
 * Account → Saved Address, so it's there next time too). The choice is held
 * in local state for now; nothing persists it against the booking yet.
 */
/**
 * Every 6-digit pincode an address mentions: the pincode field plus any typed
 * into the street/landmark/city text (saved addresses sometimes carry a
 * different pincode in the text than in the field — e.g. a Manipal address
 * saved under a Delhi pincode). All must be serviceable.
 */
function addressPincodes(address: CustomerAddress): string[] {
  const text = [address.line1, address.line2, address.landmark, address.city, address.pincode].join(" ");
  return Array.from(new Set(text.match(/(?<!\d)\d{6}(?!\d)/g) ?? []));
}

export default function EventVenueSection({ packageIds = [] }: { packageIds?: string[] }) {
  const { session } = useCustomerSession();
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Extra venue detail from the design. Held locally, like the selection itself — not persisted yet.
  const [houseNo, setHouseNo] = useState("");
  const [building, setBuilding] = useState("");
  // pincode → whether Eventory serves it. Pincodes not checked yet (or whose
  // check failed) are treated as available, so a network blip never locks a venue out.
  const [unavailablePincodes, setUnavailablePincodes] = useState<Set<string>>(new Set());

  const pincodeKey = Array.from(new Set((session?.addresses ?? []).flatMap(addressPincodes)))
    .sort()
    .join(",");
  const packageKey = packageIds.join(",");
  useEffect(() => {
    const pincodes = Array.from(new Set(pincodeKey ? pincodeKey.split(",") : []));
    let cancelled = false;
    const markUnavailable = (pincode: string) => {
      if (!cancelled) setUnavailablePincodes((prev) => new Set(prev).add(pincode));
    };
    pincodes.forEach((pincode) => {
      // Not somewhere Eventory serves at all…
      suggestServiceLocations(pincode)
        .then((list) => {
          if (!list.some((item) => item.pincode === pincode)) markUnavailable(pincode);
        })
        .catch(() => {});
      // …or a vendor in this booking doesn't serve it (the PDP's own check).
      packageIds.forEach((packageId) => {
        getPackageServiceability(packageId, pincode)
          .then((result) => {
            if (!result.serviceable) markUnavailable(pincode);
          })
          .catch(() => {});
      });
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- packageIds is a fresh array each render; its content key is below
  }, [pincodeKey, packageKey]);

  if (!session) return null;

  const addresses = session.addresses ?? [];
  const defaultIndex = addresses.findIndex((address) => address.isDefault);
  const isUnavailable = (address: CustomerAddress) =>
    addressPincodes(address).some((pincode) => unavailablePincodes.has(pincode));
  // The picked (or default) venue, unless it's somewhere we don't serve — then the first one we do.
  const preferredIndex = selectedIndex ?? (defaultIndex >= 0 ? defaultIndex : addresses.length > 0 ? 0 : null);
  const activeIndex =
    preferredIndex !== null && addresses[preferredIndex] && !isUnavailable(addresses[preferredIndex])
      ? preferredIndex
      : addresses.findIndex((address) => !isUnavailable(address)) >= 0
        ? addresses.findIndex((address) => !isUnavailable(address))
        : null;
  const isFull = addresses.length >= MAX_ADDRESSES;

  // No per-address endpoint — every change PATCHes the whole array.
  async function save(nextAddresses: CustomerAddress[], preferDefaultIndex?: number, selectIndex?: number) {
    if (!session) return;
    setIsBusy(true);
    setError(null);
    try {
      const defaultIdx = preferDefaultIndex ?? nextAddresses.map((a) => a.isDefault).lastIndexOf(true);
      const normalised = nextAddresses.map((address, index) => ({ ...address, isDefault: index === defaultIdx }));
      const updated = await updateCustomerProfile(session.id, { addresses: normalised });
      updateCustomer(updated);
      if (selectIndex !== undefined) setSelectedIndex(selectIndex);
      setEditingIndex(null);
      setIsAdding(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save that venue. Try again.");
    } finally {
      setIsBusy(false);
    }
  }

  const isFormOpen = isAdding;

  return (
    <section className="flex w-full max-w-[868px] flex-col gap-[31px]">
      <div className="flex flex-col gap-1.5">
        <h2 className="font-figtree text-[24px] leading-8 font-semibold sm:text-[28px] sm:leading-[36px] tracking-[-0.42px] text-[#030303]">
          Where&apos;s the event?
        </h2>
        <p className="font-figtree text-[14px] font-normal text-[#3F3F47]">
          Pick the venue your vendors should arrive at. We&apos;ll share this with your booked vendors.
        </p>
      </div>

      <div className="flex flex-col gap-4">
        {addresses.map((address, index) => {
          const isActive = index === activeIndex;
          const unavailable = isUnavailable(address);
          const title = address.label?.trim() || address.fullName?.trim() || "Venue";
          const place = [address.city, address.state].filter(Boolean).join(" , ");
          return (
            <div
              key={`${address.label ?? ""}-${address.line1 ?? ""}-${index}`}
              role="radio"
              aria-checked={isActive}
              aria-disabled={unavailable}
              tabIndex={unavailable ? -1 : 0}
              onClick={() => {
                if (!unavailable) setSelectedIndex(index);
              }}
              onKeyDown={(event) => {
                if (!unavailable && event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) {
                  event.preventDefault();
                  setSelectedIndex(index);
                }
              }}
              className={`flex w-full ${unavailable ? "cursor-not-allowed" : "cursor-pointer"} flex-col rounded-2xl border border-[#E4E4E7] bg-white ${
                isActive ? "gap-5 px-4 py-5" : "p-4"
              }`}
            >
              <div className="flex items-center gap-3">
                <span
                  aria-hidden
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-[1.5px] p-1 ${
                    isActive ? "border-[#F0596F]" : "border-[#9F9FA9]"
                  }`}
                >
                  {isActive && <span className="h-full w-full rounded-full bg-[#F0596F]" />}
                </span>
                {isActive ? (
                  <span className="truncate font-figtree text-[16px] leading-6 font-semibold text-[#030303]">{title}</span>
                ) : (
                  <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-4 gap-y-1">
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <span className="truncate font-figtree text-[16px] font-semibold text-[#030303]">{title}</span>
                      <span className="font-figtree text-[13px] font-normal text-[#3F3F47]">{venueLine(address)}</span>
                    </div>
                    {unavailable && (
                      <span className="shrink-0 font-figtree text-[11px] leading-4 text-[#C81E0D]">
                        Currently not available at this location.
                      </span>
                    )}
                  </div>
                )}
              </div>

              {isActive && (
                <div className="flex flex-col gap-5" onClick={(event) => event.stopPropagation()}>
                  <div className="flex items-center gap-4 rounded-xl bg-[#F4F4F5] p-4">
                    {/* eslint-disable-next-line @next/next/no-img-element -- tiny static svg from Figma */}
                    <img src="/images/customer/contact/map-point.svg" alt="" width={24} height={24} className="h-6 w-6 shrink-0" />
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5 text-[#3F3F47]">
                      {place && <p className="truncate font-figtree text-[16px] font-semibold">{place}</p>}
                      <p className="font-figtree text-[13px] font-normal">{venueLine(address)}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditingIndex(index)}
                      className="shrink-0 font-figtree text-[14px] font-semibold text-[#030303] hover:underline"
                    >
                      Edit
                    </button>
                  </div>

                  <div className="flex flex-col gap-4">
                    <VenueInput icon="home-smile" placeholder="House No/Flat no. / Room no." value={houseNo} onChange={setHouseNo} />
                    <VenueInput
                      icon="buildings"
                      placeholder="Building/Apartment/Venue Name/Landmark"
                      value={building}
                      onChange={setBuilding}
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}

        <button
          type="button"
          onClick={() => setIsAdding(true)}
          disabled={isFull || isBusy}
          title={isFull ? `You can save up to ${MAX_ADDRESSES} venues` : undefined}
          className="flex w-full items-center gap-2 rounded-2xl border border-dashed border-[#9F9FA9] px-4 py-3.5 font-figtree text-[14px] leading-none font-semibold text-[#F0596F] disabled:opacity-50"
        >
          <Plus size={16} />
          Add a new venue
        </button>

        {error && <p className="font-figtree text-[12px] text-[#E7000B]">{error}</p>}
      </div>

      {editingIndex !== null && addresses[editingIndex] && (
        <VenueLocationModal
          initialCity={addresses[editingIndex].city ?? ""}
          isBusy={isBusy}
          onClose={() => {
            setEditingIndex(null);
            setError(null);
          }}
          onConfirm={({ city, pincode }) => {
            const next = [...addresses];
            next[editingIndex] = { ...addresses[editingIndex], city, pincode };
            void save(next, undefined, editingIndex);
          }}
        />
      )}

      {isFormOpen && (
        <VenueAddressModal
          isEditing={false}
          isBusy={isBusy}
          initial={draftFromAddress({ country: "India" })}
          onClose={() => {
            setIsAdding(false);
            setEditingIndex(null);
            setError(null);
          }}
          onSave={(draft) => {
            const targetIndex = addresses.length;
            const existing = { country: "India" };
            // Spread the existing address first so fields the form doesn't
            // expose (mapLink, country) survive — saving replaces the whole array.
            const address: CustomerAddress = {
              ...existing,
              label: draft.label,
              fullName: draft.fullName,
              phone: draft.phone,
              line1: draft.line1,
              line2: draft.line2,
              landmark: draft.landmark,
              city: draft.city,
              state: draft.state,
              pincode: draft.pincode,
              isDefault: draft.isDefault,
            };
            const next = [...addresses];
            next.push(address);
            void save(next, draft.isDefault ? targetIndex : undefined, targetIndex);
          }}
        />
      )}
    </section>
  );
}
