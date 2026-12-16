"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { getPackagesFilters } from "@/lib/customerDiscoveryApi";
import { groupEventCategories } from "@/lib/eventCategoryGroups";
import { toEventTypeDisplay, allowedServicesFor, ALL_SERVICE_OPTIONS } from "../data/eventSearchTaxonomy";
import SearchFieldTrigger from "./SearchFieldTrigger";
import SearchDropdownPanel from "./SearchDropdownPanel";
import VendorServiceDropdownPanel from "./VendorServiceDropdownPanel";
import { clearBookingPref, getBookingPrefs, getLandingSearch, saveBookingPrefs, saveLandingSearch } from "@/lib/bookingPrefs";
import SearchDatePicker from "./SearchDatePicker";

type OpenField = "eventType" | "vendorService" | "date" | null;

export default function EventSearchCard() {
  const router = useRouter();
  // Real, live backend categories (same source the pre-redesign dropdown
  // used) — NOT a small curated list. A first pass at this component
  // wrongly hardcoded 4 entries, hiding ~18 other real live categories;
  // see eventSearchTaxonomy.ts's own comment for the fix.
  const [rawEventCategories, setRawEventCategories] = useState<string[]>([]);
  // eventType = comma-joined raw values (what's actually sent as the
  // backend's eventCategory param / the URL's ?eventType=); eventTypeLabel =
  // the canonical display text ("Birthday") shown in the field and used for
  // the keyword-family service lookup below. Merged options (see
  // lib/eventCategoryGroups.ts) can disagree between these two — a
  // standalone, unmerged category still has id === label as before.
  const [eventType, setEventType] = useState("");
  const [eventTypeLabel, setEventTypeLabel] = useState("");
  const [vendorService, setVendorService] = useState("");
  const [date, setDate] = useState("");
  // Separate from the committed eventType/vendorService above — real bug
  // fixed 2026-10-03 (PM-reported: "make them textfields, filter dropdown
  // as you type"). Each field is now a real text input; `query` is what's
  // currently typed (used to filter the dropdown rows), while
  // eventType/vendorService only changes once a row is actually picked.
  const [eventTypeQuery, setEventTypeQuery] = useState("");
  const [vendorServiceQuery, setVendorServiceQuery] = useState("");
  const [openField, setOpenField] = useState<OpenField>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let cancelled = false;
    getPackagesFilters()
      .then((response) => {
        if (!cancelled) setRawEventCategories(response.filters.eventCategories);
      })
      .catch(() => {
        // Best-effort — the Event Type dropdown just stays empty on failure.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // PM reversal (2026-10-14): show every real event category the backend
  // returns, including ones previously merged/hidden as duplicates — no
  // longer filtered. Near-duplicate variants ("Birthday", "Birthday Party",
  // "Birthday Party Decoration") are THEN merged into one option by keyword
  // family (2026-10-14) — picking it matches every real variant server-side.
  const eventTypes = useMemo(
    () => toEventTypeDisplay(groupEventCategories(rawEventCategories)),
    [rawEventCategories]
  );

  const filteredEventTypes = useMemo(() => {
    const q = eventTypeQuery.trim().toLowerCase();
    if (!q) return eventTypes;
    return eventTypes.filter((type) => type.label.toLowerCase().includes(q));
  }, [eventTypes, eventTypeQuery]);

  // Values this event type doesn't actually offer, by keyword family (see
  // eventSearchTaxonomy.ts) — looked up off the canonical LABEL, not the
  // (possibly comma-joined, multi-raw-value) id. No event type picked yet =
  // every service shown, unfiltered (fields can be filled in any order).
  const allowedServiceIds = eventTypeLabel ? allowedServicesFor(eventTypeLabel) : null;
  const serviceOptionsForEventType = allowedServiceIds
    ? ALL_SERVICE_OPTIONS.filter((option) => allowedServiceIds.includes(option.id))
    : ALL_SERVICE_OPTIONS;
  const filteredServiceOptions = useMemo(() => {
    const q = vendorServiceQuery.trim().toLowerCase();
    if (!q) return serviceOptionsForEventType;
    return serviceOptionsForEventType.filter((option) => option.label.toLowerCase().includes(q));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serviceOptionsForEventType, vendorServiceQuery]);

  useEffect(() => {
    if (!openField) return;
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpenField(null);
        // Nothing matching was picked while a field was open — revert the
        // typed text back to whatever's actually selected, same as the old
        // SearchAutocomplete's own click-outside behaviour.
        setEventTypeQuery(eventTypeLabel);
        setVendorServiceQuery(vendorServiceLabel());
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openField]);

  // Restore what the customer entered last time (after mount, so the server
  // and first client render still match). Runs once.
  const [restored, setRestored] = useState(false);
  useEffect(() => {
    const saved = getLandingSearch();
    const savedDate = getBookingPrefs().date;
    if (saved.eventType) {
      setEventType(saved.eventType);
      setEventTypeLabel(saved.eventTypeLabel ?? saved.eventType);
      setEventTypeQuery(saved.eventTypeLabel ?? saved.eventType);
    }
    if (saved.vendorService) {
      setVendorService(saved.vendorService);
      setVendorServiceQuery(ALL_SERVICE_OPTIONS.find((o) => o.id === saved.vendorService)?.label ?? "");
    }
    if (savedDate) setDate(savedDate);
    setRestored(true);
  }, []);

  // Keep the saved copy in step with every change, so leaving the page without
  // pressing Search still remembers it.
  useEffect(() => {
    if (!restored) return;
    saveLandingSearch({ eventType, eventTypeLabel, vendorService });
    if (date) saveBookingPrefs({ date });
    else clearBookingPref("date");
    if (eventType) saveBookingPrefs({ eventType });
  }, [restored, eventType, eventTypeLabel, vendorService, date]);

  useEffect(() => () => {
    if (advanceTimer.current) clearTimeout(advanceTimer.current);
  }, []);

  function vendorServiceLabel() {
    return ALL_SERVICE_OPTIONS.find((option) => option.id === vendorService)?.label ?? "";
  }

  function selectEventType(id: string) {
    // `id` is what SearchDropdownPanel's row.id gives us — the comma-joined
    // raw values for a merged option (see lib/eventCategoryGroups.ts), or
    // the raw value itself for an unmerged one. The row's own canonical
    // label is what the field displays and what the family lookup below
    // needs, so it's looked up here rather than re-derived from `id`.
    const label = eventTypes.find((t) => t.id === id)?.label ?? id;
    setEventType(id);
    setEventTypeLabel(label);
    setEventTypeQuery(label);
    // Switching event type can make the currently-picked service
    // incompatible with the new one — clear it rather than silently
    // leaving an invalid combination selected.
    const allowed = allowedServicesFor(label);
    if (vendorService && allowed && !allowed.includes(vendorService)) {
      setVendorService("");
      setVendorServiceQuery("");
    }
    // Hand-off: focus moves to the next empty field 120ms later — vendor
    // service if it's still empty, else straight to the date calendar.
    if (advanceTimer.current) clearTimeout(advanceTimer.current);
    const next: OpenField = vendorService ? (date ? null : "date") : "vendorService";
    if (next) advanceTimer.current = setTimeout(() => setOpenField(next), 120);
    else setOpenField(null);
  }

  function selectVendorService(id: string) {
    setVendorService(id);
    setVendorServiceQuery(ALL_SERVICE_OPTIONS.find((option) => option.id === id)?.label ?? "");
    // Hand-off: picking a vendor service immediately opens the date
    // calendar for the customer to pick a date next — real bug fixed
    // 2026-10-03 (PM-reported: "as soon as i select the vendor service,
    // the date must be focused").
    if (advanceTimer.current) clearTimeout(advanceTimer.current);
    if (!date) advanceTimer.current = setTimeout(() => setOpenField("date"), 120);
    else setOpenField(null);
  }

  function handleSearch() {
    const params = new URLSearchParams();
    if (eventType) params.set("eventType", eventType);
    // Remembered so package pages open with this event type too (it replaces an older one).
    saveBookingPrefs({ eventType });
    if (vendorService) params.set("category", vendorService);
    if (date) {
      params.set("date", date);
      // Remembered so every package page opens with this date filled in.
      saveBookingPrefs({ date });
    }
    const query = params.toString();
    router.push(query ? `/packages/browse?${query}` : "/packages/browse");
  }

  const isReady = Boolean(eventType || vendorService || date);

  return (
    <div
      ref={containerRef}
      className="flex w-full flex-col items-stretch gap-4 rounded-[20px] bg-white p-4 shadow-[0px_8px_40px_0px_rgba(0,0,0,0.06)] sm:w-[954px] sm:flex-row sm:items-end"
    >
      <div className="relative flex min-w-0 flex-col gap-2.5 sm:w-[314px] sm:shrink-0">
        <span className="font-figtree text-[14px] font-semibold text-[#030303]">Event Type</span>
        <SearchFieldTrigger
          query={eventTypeQuery}
          onQueryChange={(text) => {
            setEventTypeQuery(text);
            if (eventTypeLabel && text !== eventTypeLabel) {
              setEventType("");
              setEventTypeLabel("");
            }
            setOpenField("eventType");
          }}
          placeholder="Search your Event type"
          isOpen={openField === "eventType"}
          onFocus={() => setOpenField("eventType")}
        />
        {openField === "eventType" && (
          <SearchDropdownPanel
            header="Popular events"
            rows={filteredEventTypes}
            selectedId={eventType}
            onSelect={selectEventType}
            className="w-[330px]"
          />
        )}
      </div>

      <div className="relative flex min-w-0 flex-col gap-2.5 sm:w-[220px] sm:shrink-0">
        <span className="font-figtree text-[14px] font-semibold text-[#030303]">Choose vendor service</span>
        <SearchFieldTrigger
          query={vendorServiceQuery}
          onQueryChange={(text) => {
            setVendorServiceQuery(text);
            if (vendorService && text !== vendorServiceLabel()) setVendorService("");
            setOpenField("vendorService");
          }}
          placeholder="Type to search service"
          isOpen={openField === "vendorService"}
          onFocus={() => setOpenField("vendorService")}
        />
        {openField === "vendorService" && (
          <VendorServiceDropdownPanel
            rows={filteredServiceOptions}
            selectedId={vendorService}
            onSelect={selectVendorService}
            className="w-[330px]"
          />
        )}
      </div>

      <div className="min-w-0 sm:w-[220px] sm:shrink-0">
        <SearchDatePicker
          label="Event Date"
          value={date}
          onChange={setDate}
          placeholder="Dates"
          isOpen={openField === "date"}
          onOpenChange={(open) => setOpenField(open ? "date" : null)}
        />
      </div>

      {/* Figma node 2240:10115's button is text-only at a fixed 120px — the
          icon this used to grow in for the "ready" state doesn't fit that
          width alongside "Search", so it's dropped in favor of just the
          color change (still the one real signal: pink -> brand-pink). */}
      <button
        type="button"
        onClick={handleSearch}
        className={`flex h-12 w-full shrink-0 items-center justify-center rounded-full px-8 font-figtree text-[16px] font-semibold text-white transition-colors duration-300 sm:w-[120px] ${
          isReady ? "bg-[#F0596F]" : "bg-[#F6A9B6]"
        }`}
      >
        Search
      </button>
    </div>
  );
}
