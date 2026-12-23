"use client";

import { useMemo, useState } from "react";
import { Trash2 } from "lucide-react";
import type { CustomizeRequest, IncludedItemEntry, IncludedItemLine } from "../types";
import { formatPrice } from "../utils/formatPrice";
import { useScrollingFlag } from "../hooks/useScrollingFlag";
import { formatItemQuantity } from "../utils/formatItemQuantity";
import { changedFields, newItemFields } from "./YourRequestsPanel";

/**
 * Phone version of the setup details view (Figma 3868:26781 — details, and
 * 3868:26915 — with requests). It is the content of a bottom sheet, chosen by
 * CustomizeWorkshopModal below the md breakpoint; the laptop layout stays in
 * SetupDetailPanel.tsx and is not touched by this file.
 */

const REQUEST_TAG: Record<CustomizeRequest["requestType"], string> = {
  change: "Change",
  add: "Adding",
  remove: "Removing",
};

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-col">
      <p className="font-figtree text-[12px] leading-[18px] text-[#71717B]">{label}</p>
      <p className="font-figtree text-[14px] leading-5 font-medium break-words text-[#030303]">{value}</p>
    </div>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col">
      <p className="font-figtree text-[11px] leading-4 text-[#71717B]">{label}</p>
      <p className="font-figtree text-[14px] leading-5 font-medium whitespace-nowrap text-[#030303]">{value}</p>
    </div>
  );
}

// Same facts as the laptop card (original type/volume, never the customer's pending edits).
function ItemCard({ item, onSelectColour }: { item: IncludedItemLine; onSelectColour: (colourId: string) => void }) {
  const displayType = item.originalType ?? item.type;
  const displayVolume = item.category === "Flowers" ? (item.originalVolume ?? item.volume) : undefined;
  const colours = item.colourOptions ?? [];

  return (
    <div
      className={`flex flex-col gap-3 rounded-2xl border border-[#E4E4E7] p-4 ${item.removalRequested ? "opacity-50" : ""}`}
    >
      <div className="flex items-start justify-between gap-3 font-figtree text-[14px] leading-5 font-semibold text-[#030303]">
        <p className={item.removalRequested ? "line-through" : ""}>{item.label}</p>
        {item.price != null && <p className="shrink-0 whitespace-nowrap">{formatPrice(item.price)}</p>}
      </div>

      <div className="flex flex-wrap gap-x-6 gap-y-2">
        {item.category && <Meta label="Item Type" value={item.category} />}
        {item.typeLabel && displayType && <Meta label={item.typeLabel} value={displayType} />}
        {displayVolume ? (
          <Meta label="Volume" value={displayVolume} />
        ) : (
          <Meta label="Quantity" value={formatItemQuantity(item)} />
        )}
        {item.dimensions && <Meta label="Dimensions" value={item.dimensions} />}
        {item.length != null && <Meta label="Length" value={item.unit ? `${item.length} ${item.unit}` : String(item.length)} />}
      </div>

      {item.itemDescription && (
        <p className="font-figtree text-[12px] leading-[18px] text-[#3F3F47]">{item.itemDescription}</p>
      )}

      {colours.length > 0 && (
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Color">
          {colours.map((colour) => {
            const single = colours.length === 1;
            const selected = single || item.colours?.includes(colour.id);
            return (
              <button
                key={colour.id}
                type="button"
                role="radio"
                aria-checked={selected}
                disabled={item.removalRequested || single}
                onClick={() => onSelectColour(colour.id)}
                className={`flex items-center gap-2 rounded-full border py-1.5 pr-3 pl-1.5 font-figtree text-[14px] leading-5 text-[#030303] transition disabled:cursor-default ${
                  selected ? "border-[#F0596F]" : "border-[#E4E4E7] disabled:opacity-50"
                }`}
              >
                <span
                  className="size-[22px] shrink-0 rounded-full border border-[#E4E4E7]"
                  style={{ backgroundColor: colour.swatch }}
                />
                {colour.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function RequestsCard({
  requests,
  onDismiss,
}: {
  requests: CustomizeRequest[];
  onDismiss: (request: CustomizeRequest) => void;
}) {
  if (requests.length === 0) return null;

  return (
    <div className="mt-3 flex flex-col gap-3 rounded-2xl bg-[#FFFBEB] p-4">
      <div className="flex items-center gap-2">
        <p className="font-figtree text-[16px] leading-6 font-semibold whitespace-nowrap text-[#030303]">Your requests</p>
        <span className="rounded-full bg-[#BB4D00] px-1.5 font-figtree text-[11px] leading-4 font-semibold text-white">
          {requests.length}
        </span>
      </div>
      <p className="font-figtree text-[12px] leading-[18px] text-[#71717B]">
        The vendor will see these requests and get back to you after booking.
      </p>

      {requests.map((request) => {
        const removing = request.requestType === "remove";
        const fields = request.requestType === "change" ? changedFields(request.item) : newItemFields(request.item);
        return (
          <div key={request.key} className="flex flex-col gap-1 rounded-xl border border-[#F4F4F5] bg-white p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="font-figtree text-[14px] leading-5 font-semibold text-[#030303]">
                {removing ? request.setupTitle : request.item.label}
              </p>
              <div className="flex shrink-0 items-center gap-1.5">
                <span className="rounded-full bg-[#F4F4F5] px-2 py-0.5 font-figtree text-[11px] leading-4 font-semibold tracking-[0.02em] text-[#3F3F47] uppercase">
                  {REQUEST_TAG[request.requestType]}
                </span>
                <button
                  type="button"
                  onClick={() => onDismiss(request)}
                  aria-label="Dismiss request"
                  className="flex size-6 items-center justify-center rounded-full text-[#71717B] transition-colors hover:bg-black/5"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            </div>
            {removing ? (
              <p className="font-figtree text-[12px] leading-[18px] text-[#3F3F47]">{request.item.label}</p>
            ) : (
              fields.map((field) => (
                <p key={field.label} className="font-figtree text-[12px] leading-[18px] text-[#3F3F47]">
                  {field.label}: {field.from ? `${field.from} → ${field.to}` : field.to}
                </p>
              ))
            )}
          </div>
        );
      })}
    </div>
  );
}

export default function SetupDetailSheet({
  setup,
  items,
  requests,
  onDismissRequest,
  onSelectVendorColour,
  onCustomize,
  onCloseAttempt,
  onSave,
}: {
  setup: IncludedItemEntry;
  items: IncludedItemLine[];
  requests: CustomizeRequest[];
  onDismissRequest: (request: CustomizeRequest) => void;
  onSelectVendorColour: (itemId: string, colourId: string) => void;
  onCustomize: () => void;
  onCloseAttempt: () => void;
  onSave: () => void;
}) {
  const scrollFlag = useScrollingFlag();
  const [selectedTheme, setSelectedTheme] = useState(setup.themeOptions?.[0]);

  // Theme has its own chip row below, so it is left out of the facts grid.
  const stats = useMemo(
    () => [...setup.details.filter((detail) => !/^themes?$/i.test(detail.label)), { label: "Items", value: String(items.length) }],
    [setup.details, items.length],
  );

  return (
    <div className="flex h-full flex-col bg-white">
      {/* Grab handle + header (Figma 3868:26784 / 3868:26786) */}
      <div className="flex shrink-0 justify-center pt-2">
        <div className="h-1 w-10 rounded-sm bg-[#E4E4E7]" />
      </div>
      <div className="flex shrink-0 items-center gap-3 border-b border-[#F4F4F5] px-4 py-3">
        <div className="flex min-w-0 flex-1 flex-col">
          <p className="font-figtree text-[12px] leading-[18px] text-[#71717B]">Setup Name</p>
          <h2 className="font-figtree text-[20px] leading-7 font-semibold text-[#030303]">{setup.title}</h2>
        </div>
        <button type="button" onClick={onCloseAttempt} aria-label="Close" className="shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element -- static local icon */}
          <img src="/images/customer/package-detail/sheet-close.svg" alt="" width={28} height={28} />
        </button>
      </div>

      <div {...scrollFlag} className="thin-scroll min-h-0 flex-1 overflow-y-auto p-4">
        <div className="grid grid-cols-2 gap-x-4 gap-y-3">
          {stats.map((stat) => (
            <Detail key={stat.label} label={stat.label} value={stat.value} />
          ))}
        </div>

        {setup.themeOptions && setup.themeOptions.length > 0 && (
          <>
            <div className="flex items-center gap-1.5 pt-5 pb-2 font-figtree text-[11px] leading-4 whitespace-nowrap">
              <p className="font-medium text-[#71717B] uppercase">Setup theme</p>
              <p className="text-[#9F9FA9]">· locks in instantly</p>
            </div>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Setup theme">
              {setup.themeOptions.map((theme) => {
                const selected = selectedTheme === theme;
                return (
                  <button
                    key={theme}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setSelectedTheme(theme)}
                    className={`rounded-full border px-4 py-2 font-figtree text-[14px] leading-5 whitespace-nowrap transition-colors ${
                      selected
                        ? "border-[#F0596F] bg-[#FEF5F7] font-medium text-[#B91D34]"
                        : "border-[#E4E4E7] bg-white text-[#030303]"
                    }`}
                  >
                    {theme}
                  </button>
                );
              })}
            </div>
          </>
        )}

        <div className="flex items-center justify-between pt-5 pb-3">
          <p className="font-figtree text-[16px] leading-6 font-semibold text-[#030303]">Items Details</p>
          <button
            type="button"
            onClick={onCustomize}
            className="flex shrink-0 items-center gap-1.5 rounded-full border border-[#E4E4E7] bg-white py-2 pr-3.5 pl-3 font-figtree text-[14px] leading-5 font-medium text-[#030303]"
          >
            <span>+</span>
            <span>Customize items</span>
          </button>
        </div>

        <div className="flex flex-col gap-3">
          {items
            .filter((item) => !item.isNew)
            .map((item) => (
              <ItemCard key={item.id} item={item} onSelectColour={(colourId) => onSelectVendorColour(item.id, colourId)} />
            ))}
        </div>

        <RequestsCard requests={requests} onDismiss={onDismissRequest} />
      </div>

      <div className="shrink-0 border-t border-[#F4F4F5] bg-white px-4 pt-3 pb-[34px]">
        <button
          type="button"
          onClick={onSave}
          className="w-full rounded-xl bg-[#F0596F] px-7 py-3 font-figtree text-[16px] leading-6 text-white transition hover:bg-[#E64A62]"
        >
          Save setup
        </button>
      </div>
    </div>
  );
}
