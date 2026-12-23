"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, Loader2, Plus, Trash2 } from "lucide-react";
import type { IncludedItemEntry, IncludedItemLine, WorkshopCategoryDef } from "../types";
import { WORKSHOP_CATEGORIES, WORKSHOP_CATEGORY_IMAGES } from "../data/workshopCategories";
import { EXTENDED_COLOUR_PALETTE } from "../data/extendedColorPalette";
import type { UseCustomizeWorkshopResult } from "../hooks/useCustomizeWorkshop";
import { useScrollingFlag } from "../hooks/useScrollingFlag";
import { useIsPhone } from "../hooks/useIsPhone";
import SetupDetailPanel from "./SetupDetailPanel";
import SetupDetailSheet from "./SetupDetailSheet";
import NewItemFlow, { type NewItemDraft } from "./NewItemFlow";
import QuantityInput from "./QuantityInput";
import { quantityStepFor, stepQuantity } from "../utils/quantityStep";
import TypeSelectDropdown from "./TypeSelectDropdown";
import ColourSelectDropdown from "./ColourSelectDropdown";

type FooterPhase = "idle" | "processing" | "committed";
type ModalView = "detail" | "customize";

const NEW_ITEM_SLOT = "__new__";

export default function CustomizeWorkshopModal({
  setup,
  items,
  workshop,
  initialItemId,
  onClose,
  onBack,
}: {
  setup: IncludedItemEntry;
  items: IncludedItemLine[];
  workshop: UseCustomizeWorkshopResult;
  initialItemId?: string;
  onClose: () => void;
  /**
   * Opens straight into "Customize items" and leaves through this instead of
   * the setup detail view — Review Proposal's "Which Setup is this about?"
   * picker is the step before, and edits stay live in its workshop.
   */
  onBack?: () => void;
}) {
  const scrollFlag = useScrollingFlag();
  const isPhone = useIsPhone();
  const [view, setView] = useState<ModalView>(initialItemId || onBack ? "customize" : "detail");
  const [selectedItemId, setSelectedItemId] = useState(initialItemId ?? items[0]?.id ?? NEW_ITEM_SLOT);
  // Phone only: "Customize items" is two full screens (Figma 3868:26986 list ->
  // 3868:27052 item editor). Opening straight onto an item skips the list.
  const [mobileStep, setMobileStep] = useState<"list" | "editor">(initialItemId ? "editor" : "list");
  const [phase, setPhase] = useState<FooterPhase>("idle");
  const [isAddingItem, setIsAddingItem] = useState(false);
  const [isLeaveGuardOpen, setIsLeaveGuardOpen] = useState(false);
  // "Other" is a real selection (item.type === "Other" literally) until the
  // customer types their own value into the text field it reveals — real
  // bug fixed 2026-10-04 (PM-reported: "user cannot just select other and
  // save"): nothing previously stopped leaving that field blank. Only
  // surfaced once they actually try to leave via "Save & back" rather than
  // on every keystroke, so picking "Other" doesn't show an error before
  // they've had a chance to type anything.
  const [showTypeError, setShowTypeError] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  // Captured once, on mount — this is already the committed/last-saved
  // state (hydrateFromRequests runs before this modal can ever open), so
  // "Don't save changes" has an exact baseline to restore instead of
  // reverting every pending request all the way back to the package's
  // pristine original (see restoreSetupItems's own comment for why that
  // was wrong).
  const openingSnapshot = useRef(items);

  const setupRequests = workshop.requests.filter((r) => r.setupId === setup.id);
  const requestCount = setupRequests.length;
  const selectedItem = items.find((item) => item.id === selectedItemId) ?? null;

  // Every edit here is already live-committed to the parent's workshop state
  // (see useCustomizeWorkshop's design-doc comment), so closing never loses
  // data on its own — this guard is a deliberate "are you sure" checkpoint,
  // and "Don't save changes" reverts every pending request on THIS setup
  // back to original before closing.
  function requestClose() {
    if (setupRequests.length > 0) {
      setIsLeaveGuardOpen(true);
    } else {
      onClose();
    }
  }

  function discardAndClose() {
    workshop.restoreSetupItems(setup.id, openingSnapshot.current);
    setIsLeaveGuardOpen(false);
    onClose();
  }

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  function flash() {
    timers.current.forEach(clearTimeout);
    setPhase("processing");
    timers.current = [
      setTimeout(() => setPhase("committed"), 280),
      setTimeout(() => setPhase("idle"), 1800),
    ];
  }

  function setType(type: string) {
    if (!selectedItem) return;
    workshop.setType(setup.id, selectedItem.id, type);
    if (type !== "Other") setShowTypeError(false);
    flash();
  }

  function setVolume(volume: string) {
    if (!selectedItem) return;
    workshop.setVolume(setup.id, selectedItem.id, volume);
    flash();
  }

  function toggleColour(colourId: string) {
    if (!selectedItem) return;
    workshop.toggleColour(setup.id, selectedItem.id, colourId);
    flash();
  }

  // Extended-palette colour pick (existing items only, multi-select) — the
  // only colour action here that counts as a real request.
  function toggleCustomColour(colourId: string) {
    if (!selectedItem) return;
    workshop.toggleCustomColour(setup.id, selectedItem.id, colourId);
    flash();
  }

  function clearCustomColours() {
    if (!selectedItem) return;
    workshop.clearCustomColours(setup.id, selectedItem.id);
  }

  // Vendor-palette pick from the item-details view (multi-select) — never a
  // request, so no flash() (that's reserved for actions that add/change a
  // pending request).
  function selectVendorColour(itemId: string, colourId: string) {
    workshop.toggleVendorColour(setup.id, itemId, colourId);
  }

  function setQuantity(qty: number) {
    if (!selectedItem) return;
    workshop.setQuantity(setup.id, selectedItem.id, qty);
    flash();
  }

  // A setup can't be emptied out entirely via requests — at least one of
  // its ORIGINAL (vendor-set, non-isNew) items must stay. Items added here
  // via "Add an item" don't count either way: cancelling one of those isn't
  // a removal request at all, it just undoes the add.
  const activeOriginalCount = items.filter((i) => !i.isNew && !i.removalRequested).length;
  const canRemoveSelected = Boolean(selectedItem) && (selectedItem!.isNew || activeOriginalCount > 1);

  function handleRemoveClick() {
    if (!selectedItem) return;
    if (selectedItem.isNew) {
      const fallback = items.find((i) => i.id !== selectedItem.id)?.id ?? NEW_ITEM_SLOT;
      workshop.cancelAdd(setup.id, selectedItem.id);
      setSelectedItemId(fallback);
    } else if (canRemoveSelected) {
      workshop.requestRemoval(setup.id, selectedItem.id);
      flash();
    }
  }

  function cancelRemoval() {
    if (!selectedItem) return;
    workshop.cancelRemoval(setup.id, selectedItem.id);
  }

  // Phone "Add an item" (NewItemFlow): the item is only created once the
  // customer presses "Add item", with everything they chose in the form.
  function addConfiguredItem(category: WorkshopCategoryDef, draft: NewItemDraft) {
    const id = workshop.addItem(setup.id, category);
    if (draft.type) workshop.setType(setup.id, id, draft.type);
    draft.colourIds.forEach((colourId) => workshop.toggleColour(setup.id, id, colourId));
    if (draft.volume) workshop.setVolume(setup.id, id, draft.volume);
    else workshop.setQuantity(setup.id, id, draft.qty);
    setSelectedItemId(id);
    setIsAddingItem(false);
    flash();
  }

  function pickCategory(category: WorkshopCategoryDef) {
    const id = workshop.addItem(setup.id, category);
    setSelectedItemId(id);
    flash();
  }

  const footerLabel =
    phase === "processing"
      ? "Adding request"
      : phase === "committed"
        ? "Request added"
        : requestCount > 0
          ? `${requestCount} request${requestCount === 1 ? "" : "s"}`
          : "No changes yet";

  // Phone + setup details = a bottom sheet (Figma 3868:26781); every other
  // combination keeps the centred modal exactly as before.
  const isDetailSheet = isPhone && view === "detail";
  // Phone + "Customize items" = a full screen (list, then item editor).
  const isFullScreen = isPhone && view === "customize";
  const DetailView = isDetailSheet ? SetupDetailSheet : SetupDetailPanel;

  return (
    <div
      className={`fixed inset-0 z-50 flex justify-center ${
        isDetailSheet ? "items-end bg-[#030303]/45" : isFullScreen ? "items-stretch bg-white" : "items-center bg-black/50 p-4"
      }`}
      role="dialog"
      aria-modal
    >
      <div
        className={`relative flex flex-col overflow-hidden bg-white ${
          isDetailSheet
            ? "h-[calc(100dvh-84px)] w-full rounded-t-3xl shadow-[0px_-8px_30px_0px_rgba(3,3,3,0.12)]"
            : isFullScreen
              ? "h-[100dvh] w-full pt-[env(safe-area-inset-top)]"
              : `rounded-2xl shadow-2xl ${
                view === "detail" ? "h-[min(720px,90vh)] w-full max-w-[640px]" : "h-[min(90vh,720px)] w-full max-w-[880px] sm:h-[min(640px,90vh)]"
              }`
        }`}
      >
        {view === "detail" ? (
          <DetailView
            setup={setup}
            items={items}
            requests={setupRequests}
            onDismissRequest={workshop.dismissRequest}
            onSelectVendorColour={selectVendorColour}
            onCustomize={() => {
              setMobileStep("list");
              setView("customize");
            }}
            onCloseAttempt={requestClose}
            onSave={onClose}
          />
        ) : isFullScreen ? (
          <>
            {/* Phone: Customize items — list (Figma 3868:26986, "Changed" badge 3868:27019) and item editor (3868:27052). */}
            <div className="flex shrink-0 items-center gap-3 border-b border-[#F4F4F5] py-3 pr-4 pl-2">
              <button
                type="button"
                aria-label={mobileStep === "editor" ? "Back to items" : "Back to setup"}
                onClick={() => {
                  if (mobileStep === "editor" && !initialItemId) setMobileStep("list");
                  else if (onBack) onBack();
                  else setView("detail");
                }}
                className="flex size-11 shrink-0 items-center justify-center"
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- static local icon */}
                <img src="/images/customer/package-detail/customize-m-back.svg" alt="" width={24} height={24} />
              </button>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <h2 className="font-figtree text-[20px] leading-7 font-semibold text-[#030303]">Customize items</h2>
                <p className="font-figtree text-[12px] leading-[18px] text-[#71717B]">Choose an item to customise</p>
              </div>
              {mobileStep === "editor" && selectedItem && !selectedItem.removalRequested && (
                <button
                  type="button"
                  aria-label="Remove item"
                  onClick={() => {
                    const wasNew = selectedItem.isNew;
                    handleRemoveClick();
                    if (wasNew) setMobileStep("list");
                  }}
                  disabled={!canRemoveSelected}
                  title={canRemoveSelected ? undefined : "At least one item must stay in this setup"}
                  className="shrink-0 disabled:opacity-40"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- static local icon */}
                  <img src="/images/customer/package-detail/customize-m-delete.svg" alt="" width={22} height={22} />
                </button>
              )}
            </div>

            {mobileStep === "list" ? (
              <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
                {items.map((item) => {
                  const request = setupRequests.find((r) => r.itemId === item.id);
                  const removed = request?.requestType === "remove";
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSelectedItemId(item.id);
                        setShowTypeError(false);
                        setMobileStep("editor");
                      }}
                      className="flex shrink-0 items-center gap-3 border-b border-[#F4F4F5] p-4 text-left"
                    >
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span
                          className={`font-figtree text-[16px] leading-6 font-semibold ${removed ? "text-[#9F9FA9] line-through" : "text-[#030303]"}`}
                        >
                          {item.label}
                        </span>
                        <span className="font-figtree text-[12px] leading-[18px] text-[#71717B]">{itemSubtitle(item)}</span>
                      </span>
                      {request && (
                        <span className="shrink-0 rounded-full bg-[#FFFBEB] px-2 py-0.5 font-figtree text-[11px] leading-4 font-semibold whitespace-nowrap text-[#BB4D00]">
                          {request.requestType === "remove" ? "Removed" : request.requestType === "add" ? "Added" : "Changed"}
                        </span>
                      )}
                      {/* eslint-disable-next-line @next/next/no-img-element -- static local icon */}
                      <img src="/images/customer/package-detail/customize-m-chevron.svg" alt="" width={18} height={18} className="shrink-0 -rotate-90" />
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setIsAddingItem(true)}
                  className="flex shrink-0 items-center justify-center py-5 font-figtree text-[16px] leading-6 font-semibold whitespace-pre text-[#D92640]"
                >
                  {"+  Add an item"}
                </button>
              </div>
            ) : (
              <div {...scrollFlag} className="thin-scroll min-h-0 flex-1 overflow-y-auto p-4">
                {selectedItem ? (
                  selectedItem.removalRequested ? (
                    <RemovalPanel item={selectedItem} onCancel={cancelRemoval} />
                  ) : (
                    <AttributeEditor
                      item={selectedItem}
                      onRemove={handleRemoveClick}
                      canRemove={canRemoveSelected}
                      onSetType={setType}
                      onToggleColour={toggleColour}
                      onToggleCustomColour={toggleCustomColour}
                      onClearCustomColours={clearCustomColours}
                      onSetVolume={setVolume}
                      onSetQuantity={setQuantity}
                      showTypeError={showTypeError}
                    />
                  )
                ) : (
                  <CategoryGrid onPick={pickCategory} />
                )}
              </div>
            )}

            <div className="flex shrink-0 items-center gap-3 border-t border-[#F4F4F5] bg-white px-4 pt-3 pb-[34px]">
              <div className="flex min-w-0 flex-1 items-center gap-1.5 font-figtree text-[14px] leading-5 font-medium">
                {phase === "processing" ? (
                  <Loader2 className="size-3.5 animate-spin text-[#BB4D00]" />
                ) : phase === "committed" ? (
                  <span className="flex size-3.5 shrink-0 items-center justify-center rounded-full bg-success-700">
                    <Check className="size-2.5 text-white" strokeWidth={3} />
                  </span>
                ) : (
                  <span className={`size-2 shrink-0 rounded-full ${requestCount > 0 ? "bg-[#BB4D00]" : "bg-[#9F9FA9]"}`} />
                )}
                <span
                  className={
                    phase === "processing" || requestCount > 0
                      ? "text-[#BB4D00]"
                      : phase === "committed"
                        ? "text-success-700"
                        : mobileStep === "list"
                          ? "text-[#9F9FA9]"
                          : "text-[#71717B]"
                  }
                >
                  {footerLabel}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (mobileStep === "editor") {
                    if (selectedItem?.type === "Other") {
                      setShowTypeError(true);
                      return;
                    }
                    if (!initialItemId) {
                      setMobileStep("list");
                      return;
                    }
                  }
                  if (onBack) onBack();
                  else setView("detail");
                }}
                className="shrink-0 rounded-full border border-[#030303] bg-transparent px-5 py-2 font-figtree text-[14px] leading-5 font-medium whitespace-nowrap text-[#030303]"
              >
                Save &amp; back
              </button>
            </div>
            {isAddingItem && <NewItemFlow onClose={() => setIsAddingItem(false)} onAdd={addConfiguredItem} />}
          </>
        ) : (
          <>
            <div className="flex items-center gap-3 border-b border-black/10 px-4 py-3 sm:px-6 sm:py-4">
              <button
                type="button"
                onClick={() => (onBack ? onBack() : setView("detail"))}
                aria-label="Back to setup"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-neutral-secondary transition hover:bg-black/5"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <div>
                <h2 className="font-figtree text-[16px] font-bold text-brand-950">Customize items</h2>
                <p className="font-figtree text-[12px] text-neutral-secondary">Customize your items and set preferences</p>
              </div>
            </div>

            {/* Mobile: the item picker collapses into a horizontal chip strip
                above the editor (own row, capped height) instead of a fixed
                260px vertical sidebar sharing the same row — that sidebar
                left almost no width for the colour/quantity controls next to
                it on a phone-sized screen (real bug fixed 2026-10-01). From
                sm up, it reverts to the original vertical sidebar layout. */}
            <div className="flex flex-1 flex-col overflow-hidden sm:flex-row">
              <div className="flex max-h-[104px] w-full shrink-0 flex-col border-b border-black/10 bg-[#F4F4F5] sm:h-auto sm:max-h-none sm:w-[260px] sm:border-r sm:border-b-0">
                <div className="hidden border-b border-black/10 px-4 py-3 font-figtree text-[12px] leading-[18px] font-medium tracking-[0.02em] text-[#3F3F47] uppercase sm:block">
                  Choose an item
                </div>

                <div className="flex gap-2 overflow-x-auto px-3 py-2.5 sm:flex-1 sm:flex-col sm:gap-0 sm:overflow-x-hidden sm:overflow-y-auto sm:px-0 sm:py-2">
                  {items.map((item) => {
                    const request = setupRequests.find((r) => r.itemId === item.id);
                    const subtitle = [item.category, item.type, item.volume].filter(Boolean).join(" · ");
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setSelectedItemId(item.id);
                          setShowTypeError(false);
                        }}
                        className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-left transition sm:w-full sm:shrink sm:justify-between sm:gap-2 sm:rounded-none sm:border-y-0 sm:border-r-0 sm:border-l-4 sm:px-4 sm:py-3 sm:pl-3.5 ${
                          item.id === selectedItemId
                            ? "border-brand-950 bg-white sm:bg-white"
                            : "border-black/15 bg-white/60 hover:border-black/30 sm:border-transparent sm:bg-transparent sm:hover:bg-white/60"
                        }`}
                      >
                        <span>
                          <span
                            className={`block font-figtree text-[13px] leading-[18px] font-semibold whitespace-nowrap sm:text-[16px] sm:leading-[24px] sm:whitespace-normal ${
                              request?.requestType === "remove" ? "text-neutral-tertiary line-through" : "text-[#030303]"
                            }`}
                          >
                            {item.label}
                          </span>
                          {subtitle && (
                            <span className="mt-0.5 hidden font-figtree text-[12px] leading-[18px] font-normal text-[#71717B] sm:block">
                              {subtitle}
                            </span>
                          )}
                        </span>
                        {request && <span className="h-2 w-2 shrink-0 rounded-full bg-amber-500" aria-hidden />}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedItemId(NEW_ITEM_SLOT);
                      setShowTypeError(false);
                    }}
                    className={`flex shrink-0 items-center justify-center gap-1.5 rounded-full border border-dashed border-[#EA1D3B]/40 px-3 py-1.5 text-center font-figtree text-[13px] leading-[18px] font-medium whitespace-nowrap text-[#EA1D3B] transition sm:w-full sm:rounded-none sm:border-none sm:px-4 sm:py-3 sm:text-[16px] sm:leading-[24px] sm:whitespace-normal ${
                      selectedItemId === NEW_ITEM_SLOT ? "bg-white" : "hover:bg-white/60"
                    }`}
                  >
                    <Plus className="h-4 w-4 shrink-0" /> Add an item
                  </button>
                </div>
              </div>

              <div className="flex flex-1 flex-col overflow-hidden">
                <div {...scrollFlag} className="thin-scroll flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-6">
                  {selectedItem ? (
                    selectedItem.removalRequested ? (
                      <RemovalPanel item={selectedItem} onCancel={cancelRemoval} />
                    ) : (
                      <AttributeEditor
                        item={selectedItem}
                        onRemove={handleRemoveClick}
                        canRemove={canRemoveSelected}
                        onSetType={setType}
                        onToggleColour={toggleColour}
                        onToggleCustomColour={toggleCustomColour}
                        onClearCustomColours={clearCustomColours}
                        onSetVolume={setVolume}
                        onSetQuantity={setQuantity}
                        showTypeError={showTypeError}
                      />
                    )
                  ) : (
                    <CategoryGrid onPick={pickCategory} />
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/10 px-4 py-3 sm:px-6 sm:py-4">
              <div className="flex items-center gap-2 font-figtree text-[12px] leading-[16px] font-semibold">
                {phase === "processing" ? (
                  <Loader2 className="h-4 w-4 animate-spin text-amber-600" />
                ) : phase === "committed" ? (
                  <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-success-700">
                    <Check className="h-2.5 w-2.5 text-white" strokeWidth={3} />
                  </span>
                ) : (
                  <span className={`h-2 w-2 rounded-full ${requestCount > 0 ? "bg-amber-500" : "bg-black/20"}`} />
                )}
                <span
                  className={
                    phase === "processing" || requestCount > 0
                      ? "text-amber-600"
                      : phase === "committed"
                        ? "text-success-700"
                        : "text-[#9F9FA9]"
                  }
                >
                  {footerLabel}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (selectedItem?.type === "Other") {
                    setShowTypeError(true);
                    return;
                  }
                  if (onBack) onBack();
                  else setView("detail");
                }}
                className="rounded-full border border-[#030303] bg-transparent px-5 py-2 font-figtree text-[14px] font-medium text-[#030303] transition hover:bg-black/5"
              >
                Save &amp; back
              </button>
            </div>
          </>
        )}

        {/* Guard popup (Figma node 3235:32101): sits above the setup modal when its X is pressed with unsaved requests. */}
        {isLeaveGuardOpen && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/50 p-4">
            <div
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="leave-guard-title"
              className="w-full max-w-[428px] rounded-xl bg-white px-6 py-8 shadow-xl"
            >
              <div className="flex flex-col gap-[35px]">
                <div className="flex flex-col gap-4">
                  <h3 id="leave-guard-title" className="font-figtree text-[24px] leading-[1.5] font-semibold tracking-[-0.48px] text-black">
                    Leave without saving?
                  </h3>
                  <p className="font-figtree text-[16px] leading-[1.5] text-[#71717B]">
                    You have{" "}
                    <span className="font-semibold text-[#030303]">
                      {setupRequests.length} request{setupRequests.length === 1 ? "" : "s"}
                    </span>{" "}
                    that haven&apos;t been saved to your setup. If you leave now, they won&apos;t be sent to the vendor
                    and will be lost.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-[18px] max-md:flex-col max-md:items-stretch max-md:gap-3">
                  <button
                    type="button"
                    onClick={() => setIsLeaveGuardOpen(false)}
                    className="rounded-full bg-[#09090B] px-7 max-md:w-full py-3 font-figtree text-[16px] leading-6 font-semibold whitespace-nowrap text-white transition hover:opacity-90"
                  >
                    Keep editing
                  </button>
                  <button
                    type="button"
                    onClick={discardAndClose}
                    className="rounded-full bg-[#FFF2F1] px-7 max-md:w-full py-3 font-figtree text-[16px] leading-6 font-semibold whitespace-nowrap text-[#C81E0D] transition hover:bg-[#FFE4E1]"
                  >
                    Leave without saving
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const PHONE_SECTION_ORDER: Record<string, string> = {
  type: "max-md:order-1",
  colour: "max-md:order-2",
  "custom-colour": "max-md:order-2",
  volume: "max-md:order-3",
  quantity: "max-md:order-3",
};

// The grey line under an item's name in the phone list: "Flower · Rose · Marigold · 10"
// (category, type, the colours currently picked, then volume or quantity).
function itemSubtitle(item: IncludedItemLine): string {
  const colours = (item.colours ?? [])
    .map((id) => item.colourOptions?.find((colour) => colour.id === id)?.label)
    .filter((label): label is string => Boolean(label))
    .join(", ");
  const showVolume = item.category === "Flowers" && Boolean(item.volume);
  return [item.category, item.type, colours, showVolume ? item.volume : String(item.qty)].filter(Boolean).join(" · ");
}

// footnote size/line-height per this codebase's own resolved fallback for
// that Figma token (see Step2SetupsAndPricing.tsx), 2% letter-spacing as
// specified, Medium weight, uppercase, #71717B.
const SECTION_HEADING =
  "font-figtree text-[12px] leading-[18px] font-medium tracking-[0.02em] uppercase text-[#71717B] max-md:text-[11px] max-md:leading-4 max-md:tracking-normal";

function AttributeEditor({
  item,
  onRemove,
  canRemove,
  onSetType,
  onToggleColour,
  onToggleCustomColour,
  onClearCustomColours,
  onSetVolume,
  onSetQuantity,
  showTypeError,
}: {
  item: IncludedItemLine;
  onRemove: () => void;
  /** False when this is the setup's last remaining (non-isNew) item — a setup can't be emptied out entirely via requests. */
  canRemove: boolean;
  onSetType: (type: string) => void;
  onToggleColour: (colourId: string) => void;
  onToggleCustomColour: (colourId: string) => void;
  onClearCustomColours: () => void;
  onSetVolume: (volume: string) => void;
  onSetQuantity: (qty: number) => void;
  showTypeError?: boolean;
}) {
  const sections: React.ReactNode[] = [];

  // Order: type, then volume, then quantity, then colour(s) last — colour
  // is the section most likely to need scrolling (up to 89 extended-palette
  // swatches), so it goes at the bottom rather than pushing the shorter,
  // quicker fields below the fold.
  if (item.typeOptions && item.typeOptions.length > 0) {
    // "Other" is a pill like any other, but its real purpose is "let the
    // customer type what they actually want" rather than a fixed option —
    // so once it (or any value typed into it) is the current selection, a
    // text input appears for entering the real value. A custom value no
    // longer literally equals the typeOptions string "Other" once typed, so
    // this also catches "already has a typed-in custom type" on top of
    // "Other" having just been clicked.
    const isOtherSelected = item.type === "Other" || (item.type !== undefined && !item.typeOptions.includes(item.type));
    sections.push(
      <div key="type">
        <TypeSelectDropdown
          label={item.typeLabel ?? "Type"}
          placeholder={`Select ${item.typeLabel ?? "type"}`}
          options={item.typeOptions}
          value={isOtherSelected ? "Other" : item.type}
          onChange={onSetType}
        />
        {isOtherSelected && (
          <>
            <input
              type="text"
              value={item.type === "Other" ? "" : (item.type ?? "")}
              onChange={(e) => onSetType(e.target.value === "" ? "Other" : e.target.value)}
              placeholder={`Enter ${item.typeLabel?.toLowerCase() ?? "type"}`}
              autoFocus
              aria-invalid={showTypeError && item.type === "Other"}
              className={`mt-2 w-full rounded-lg border px-3 py-2 font-figtree text-[13px] text-brand-950 placeholder:text-neutral-tertiary focus:outline-none ${
                showTypeError && item.type === "Other"
                  ? "border-red-400 focus:border-red-500"
                  : "border-black/15 focus:border-brand-primary"
              }`}
            />
            {showTypeError && item.type === "Other" && (
              <p className="mt-1 font-figtree text-[12px] text-red-600">
                Please enter the {item.typeLabel?.toLowerCase() ?? "type"} before saving.
              </p>
            )}
          </>
        )}
      </div>
    );
  }

  // Volume (Low/Medium/High density) only makes sense for Flowers — defended
  // here too (not just at the data sources in useCustomizeWorkshop.ts/
  // getPackageDetail.ts), so a non-Flowers item can never show it even if
  // some other path ever sets volumeOptions on one again.
  const showVolume = item.category === "Flowers" && Boolean(item.volumeOptions?.length);

  if (showVolume) {
    sections.push(
      <div key="volume">
        <div className={`mb-2 max-md:mb-0 max-md:pt-5 max-md:pb-2 ${SECTION_HEADING}`}>Volume</div>
        <div className="flex flex-wrap gap-2">
          {item.volumeOptions!.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => onSetVolume(option)}
              className={`rounded-full border px-3 py-1.5 font-figtree text-[13px] transition ${
                item.volume === option
                  ? "border-brand-primary bg-brand-primary/10 text-brand-primary"
                  : "border-black/15 text-brand-950 hover:border-black/30"
              }`}
            >
              {option}
              {option === item.originalVolume && <span className="ml-1 text-[10px] text-neutral-tertiary">(original)</span>}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // Volume (Low/Medium/High density — e.g. flowers) replaces the concept of
  // a countable quantity for that item, so no Quantity control is shown at
  // all when Volume applies (2026-10-01, product-confirmed) — same rule as
  // the read-only item-details view (SetupDetailPanel.tsx).
  if (!showVolume) {
    sections.push(
      <div key="quantity">
        <div className={`mb-2 max-md:mb-0 max-md:pt-5 max-md:pb-2 ${SECTION_HEADING}`}>Quantity</div>
        <div className="flex items-center gap-3 max-md:gap-4">
          <button
            type="button"
            onClick={() => onSetQuantity(stepQuantity(item.qty, -1, quantityStepFor(item.category, item.label), 1))}
            aria-label="Decrease quantity"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-black/15 font-figtree text-[16px] text-brand-950 hover:border-black/30 max-md:size-10 max-md:rounded-full max-md:border-[#E4E4E7]"
          >
            −
          </button>
          <QuantityInput
            value={item.qty}
            onChange={onSetQuantity}
            min={1}
            // Setup items are frequently measured in units like cm (e.g. a
            // real Chrome Balloons line at 300cm) rather than "how many of
            // this thing", so the add-ons' 99 cap silently clamped any real
            // entry above that back down — 9999 covers real data without
            // still being an effectively unbounded/unvalidated field.
            max={9999}
            aria-label={`Quantity for ${item.label}`}
            className="w-10 rounded-md border border-transparent text-center font-figtree text-[15px] font-semibold text-brand-950 hover:border-black/15 focus:border-black/20 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => onSetQuantity(stepQuantity(item.qty, 1, quantityStepFor(item.category, item.label), 1))}
            aria-label="Increase quantity"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-black/15 font-figtree text-[16px] text-brand-950 hover:border-black/30 max-md:size-10 max-md:rounded-full max-md:border-[#E4E4E7]"
          >
            +
          </button>
        </div>
      </div>
    );
  }

  // Colour, last. Brand-new item ("Add an item") — its own curated palette
  // (COLOUR_PALETTE), multi-select, unrelated to any vendor default (there
  // isn't one).
  if (item.isNew && item.colourOptions && item.colourOptions.length > 0) {
    const selectedColourIds = item.colours ?? [];
    sections.push(
      <div key="colour">
        <ColourSelectDropdown
          label="Colours"
          helperText="pick as many as you like"
          placeholder="Pick your Colors"
          options={item.colourOptions}
          selectedIds={selectedColourIds}
          onToggle={onToggleColour}
          onClear={() => selectedColourIds.forEach((id) => onToggleColour(id))}
        />
      </div>
    );
  }

  // Existing catalog item — the vendor's own colours are NOT shown here at
  // all (design change 2026-09-30: picking among them is free, done from
  // the item-details view instead, and never a request). This is the only
  // place a colour choice becomes a real request: picking one or more from
  // the full extended palette (data/extendedColorPalette.ts, sourced from
  // the SVG_Balloon_Color_Palette.xlsx reference sheet) that isn't what the
  // vendor already offers. Multi-select (2026-09-30) — a customer can
  // request several alternate colours for the same item, same as the
  // vendor's own multi-select above.
  if (!item.isNew) {
    const currentVendorColours = item.colours
      ?.map((id) => item.colourOptions?.find((c) => c.id === id)?.label)
      .filter((label): label is string => Boolean(label));
    sections.push(
      <div key="custom-colour">
        <div className="mb-1 flex flex-wrap items-center gap-1.5 max-md:mb-0 max-md:flex-nowrap max-md:pt-5 max-md:pb-2">
          <span className={`${SECTION_HEADING} max-md:hidden`}>Request different colour(s)</span>
          {/* Phone (Figma 3868:27052): "COLOURS · pick as many as you like". */}
          <span className={`${SECTION_HEADING} md:hidden`}>Colours</span>
          <span className="font-figtree text-[11px] leading-4 text-[#9F9FA9] md:hidden">· pick as many as you like</span>
        </div>
        <p className="mb-3 font-figtree text-[12px] leading-[18px] font-normal text-neutral-tertiary max-md:hidden">
          {currentVendorColours && currentVendorColours.length > 0
            ? `The vendor already offers ${currentVendorColours.join(", ")} for this item — pick from here only if you want something else. This counts as a request.`
            : "Pick colour(s) the vendor doesn't already offer for this item. This counts as a request."}
        </p>
        <ColourSelectDropdown
          placeholder="Pick your Colors"
          categories={EXTENDED_COLOUR_PALETTE}
          selectedIds={item.customColours ?? []}
          onToggle={onToggleCustomColour}
          onClear={onClearCustomColours}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-md:space-y-0">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="font-figtree text-[18px] font-bold text-brand-950 max-md:text-[20px] max-md:leading-7 max-md:font-semibold max-md:text-[#030303]">
            {item.label}
          </h3>
          <p className="mt-1 font-figtree text-[13px] text-neutral-secondary max-md:mt-0.5 max-md:text-[12px] max-md:leading-[18px] max-md:text-[#71717B]">
            Pick different options to request a change. Your setup stays as-is until the vendor confirms.
          </p>
        </div>
        {/* Phone: the delete icon in the screen header does this (Figma 3868:27060). */}
        <button
          type="button"
          onClick={onRemove}
          disabled={!canRemove}
          title={canRemove ? undefined : "At least one item must stay in this setup"}
          className="flex shrink-0 items-center gap-1 rounded-lg border max-md:hidden border-black/10 px-3 py-1.5 font-figtree text-[12px] font-medium text-neutral-secondary transition hover:border-red-200 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-black/10 disabled:hover:text-neutral-secondary"
        >
          <Trash2 className="h-3.5 w-3.5" /> Remove
        </button>
      </div>

      {!canRemove && (
        <p className="-mt-3 font-figtree text-[12px] text-neutral-tertiary">
          At least one item must stay in this setup — you can&apos;t remove the last one.
        </p>
      )}

      {/* Read-only facts the vendor set (item type/category, its sub-type —
          e.g. "Metallic Balloons" — and length). Mobile-only (PM-requested
          2026-10-05). Shows the Type/subtype row regardless of whether the
          interactive dropdown below also covers it (PM-confirmed
          2026-10-05: both should be visible on mobile, not just one) — the
          interactive section may be further down past a scroll, so this
          row stays as the always-visible quick summary. REAL GAP FIXED
          2026-10-02 (PM-reported: "balloon type and all not displayed in
          customization modal") — this is what first added it. */}
      {(item.category || item.type || item.length != null) && (
        <div className="hidden flex-wrap gap-x-6 gap-y-2 rounded-xl bg-black/[0.03] px-4 py-3">
          {item.category && (
            <div>
              <div className="font-figtree text-[11px] font-medium text-neutral-tertiary">Item Type</div>
              <div className="font-figtree text-[13px] font-semibold text-brand-950">{item.category}</div>
            </div>
          )}
          {item.type && (
            <div>
              <div className="font-figtree text-[11px] font-medium text-neutral-tertiary">{item.typeLabel ?? "Type"}</div>
              <div className="font-figtree text-[13px] font-semibold text-brand-950">{item.type}</div>
            </div>
          )}
          {item.length != null && (
            <div>
              <div className="font-figtree text-[11px] font-medium text-neutral-tertiary">Length</div>
              <div className="font-figtree text-[13px] font-semibold text-brand-950">
                {item.unit ? `${item.length} ${item.unit}` : item.length}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Phone order follows the design (Figma 3868:27052): type, colours, then
          volume / quantity. Laptop keeps the original order (colour last). */}
      <div className="max-md:flex max-md:flex-col">
        {sections.map((section, i) => (
          <div
            key={i}
            className={`${i > 0 ? "border-t border-black/10 pt-6 max-md:border-0 max-md:pt-0" : ""} ${
              PHONE_SECTION_ORDER[String((section as React.ReactElement).key)] ?? ""
            }`}
          >
            {section}
          </div>
        ))}
      </div>
    </div>
  );
}

function RemovalPanel({ item, onCancel }: { item: IncludedItemLine; onCancel: () => void }) {
  return (
    <div className="space-y-4">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-1 font-figtree text-[12px] font-semibold text-amber-700">
          Removal requested
        </span>
        <h3 className="mt-3 font-figtree text-[18px] font-bold text-brand-950 line-through decoration-2">{item.label}</h3>
        <button type="button" onClick={onCancel} className="mt-1 font-figtree text-[13px] font-semibold text-brand-primary hover:underline">
          Cancel request
        </button>
      </div>
      <div className="rounded-xl bg-amber-50 px-4 py-3 font-figtree text-[13px] text-amber-800">
        Editing is paused while this item is set to be removed. Cancel the request to edit again.
      </div>
      {item.typeOptions && item.typeOptions.length > 0 && (
        <div className="pointer-events-none opacity-40">
          <div className="mb-2 font-figtree text-[12px] font-semibold text-neutral-tertiary">{item.typeLabel}</div>
          <div className="flex flex-wrap gap-2">
            {item.typeOptions.map((option) => (
              <span key={option} className="rounded-full border border-black/15 px-3 py-1.5 font-figtree text-[13px] text-brand-950">
                {option}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function CategoryGrid({ onPick }: { onPick: (category: WorkshopCategoryDef) => void }) {
  return (
    <div>
      <div className="-mx-4 -mt-4 border-b border-[#E4E4E7] px-4 py-3 sm:-mx-6 sm:-mt-6 sm:px-6">
        <h3 className="font-figtree text-[20px] leading-7 font-semibold text-[#09090B]">New item</h3>
        <p className="mt-1 font-figtree text-[14px] leading-5 text-[#71717B]">
          Choose an item of your choice in the setup
        </p>
      </div>
      {/* Fixed-px column tracks (not 1fr/stretch) — a grid-cols-2 with auto
          columns stretches each card to fill half the panel's real width,
          which is wider than Figma's own fixed 206px cards and threw off
          the gap rhythm even though the gap VALUE was already correct
          (real bug fixed 2026-10-04). Matching the track width to the
          card's own fixed width keeps every card exactly 206×100 with the
          exact 18/20px gaps regardless of how wide this panel renders. */}
      <div className="mt-5 grid grid-cols-1 gap-x-[18px] gap-y-5 min-[460px]:grid-cols-[206px_206px]">
        {WORKSHOP_CATEGORIES.map((category) => (
          <button
            key={category.id}
            type="button"
            onClick={() => onPick(category)}
            className="relative flex h-[100px] w-full items-start overflow-hidden rounded-[11px] border-[0.92px] border-[#E4E4E7] bg-white px-[17px] py-[15px] text-left transition hover:border-brand-primary hover:bg-brand-primary/5 min-[460px]:w-[206px]"
          >
            <span className="relative z-[1] font-figtree text-[16px] leading-[26px] font-medium text-black">
              {category.label}
            </span>
            {WORKSHOP_CATEGORY_IMAGES[category.id] && (
              <img
                src={WORKSHOP_CATEGORY_IMAGES[category.id]}
                alt=""
                className="pointer-events-none absolute right-3 bottom-2 h-[80px] w-[80px] object-contain"
              />
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
