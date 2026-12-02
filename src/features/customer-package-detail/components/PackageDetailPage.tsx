"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { getCart, type RawCartItem } from "@/lib/customerCartApi";
import { recordView } from "@/lib/recentlyViewed";
import { trackViewItem } from "@/lib/analytics";
import { recordViewedPackage } from "@/lib/customerViewedApi";
import { setHelpPageContext } from "@/features/customer-help/helpContext";
import type { PackageDetail, SelectedAddon } from "../types";
import { useCustomizeWorkshop } from "../hooks/useCustomizeWorkshop";
import { useBookingForm } from "../hooks/useBookingForm";
import { formatPrice } from "../utils/formatPrice";
import HeroGallery from "./HeroGallery";
import PackageHeaderInfo from "./PackageHeaderInfo";
import VariantSelector from "./VariantSelector";
import AboutPackage from "./AboutPackage";
import IncludedItems from "./IncludedItems";
import VendorRequirements from "./VendorRequirements";
import BookingJourney from "./BookingJourney";
import AddonsCarousel from "./AddonsCarousel";
import PaymentProtection from "./PaymentProtection";
import PoliciesSection from "./PoliciesSection";
import VendorSection from "./VendorSection";
import ReviewsSection from "./ReviewsSection";
import StickyBookingCard from "./StickyBookingCard";
import MobileBookingBar from "./MobileBookingBar";
import SimilarFromOthersSection from "./SimilarFromOthersSection";
import SimilarPackagesComparison from "./SimilarPackagesComparison";
import MoreFromVendorSection from "./MoreFromVendorSection";
import SectionNavBar from "./SectionNavBar";

function scrollToBookingCard() {
  document.getElementById("booking-card")?.scrollIntoView({ behavior: "smooth", block: "center" });
  window.setTimeout(() => document.getElementById("event-type-select")?.focus(), 300);
}

export default function PackageDetailPage({
  data,
  editItemId,
  returnTo,
}: {
  data: PackageDetail;
  /** Set when arriving via Cart's "Edit Package Details" — see CartItemRow/VendorActions/PackageInfo's editHref. Fetches that exact cart item so every field (event type, date, time, location, add-ons, vendor note) prefills with what was already selected instead of starting blank, and routes saves back to updateCartItem instead of creating a duplicate line. */
  editItemId?: string;
  /** Where "Save changes" sends the customer back to once editItemId is set — "/cart" from Cart's edit link, "/booking-summary" from the Booking Summary modal's. Defaults to "/cart" in StickyBookingCard if absent (e.g. an old bookmarked edit link from before this existed). */
  returnTo?: string;
}) {
  const router = useRouter();
  // The variant everything on this page describes — price, inclusions,
  // add-ons, policies, gallery AND the packageId the booking form submits —
  // is always the one the server rendered (data.id). There is deliberately no
  // separate optimistic "selected" state: that used to flip the selector,
  // price and booking total to the new variant immediately while every other
  // section (and add-to-cart's packageId) still belonged to the previous one
  // until navigation finished — the "Premium details persist after choosing
  // another variant" report.
  const selectedVariantId = data.defaultVariantId;
  // The variant being navigated to, while the switch is in flight.
  const [pendingVariantId, setPendingVariantId] = useState<string | null>(null);
  const [isSwitchingVariant, startVariantSwitch] = useTransition();
  const switchingTo = isSwitchingVariant ? pendingVariantId : null;

  /**
   * Real bug fixed (PM reported 2026-11-02): "ensure that content in the PDP
   * page changes for a package based on variant type chosen". Each variant
   * is actually its OWN Package document (same packageGroupId, see
   * getPackageDetail.ts) — picking one here used to only swap the lightweight
   * price/label/setupsCount/itemsCount pulled from GET
   * /packages/group/:groupId's variant list, while everything else on the
   * page (gallery, About, What's Included, add-ons, policies — all of
   * `data`) stayed frozen to whichever package id the URL originally loaded,
   * since nothing ever re-fetched for the newly selected variant.
   *
   * Navigating to the variant's own /packages/:id re-runs the server page's
   * getPackageDetail(packageId) for THAT package and remounts this component
   * (see src/app/(customer)/packages/[packageId]/page.tsx's `key={packageId}`),
   * so the whole page's content now actually reflects the chosen variant,
   * not just its price. Nothing switches early: the price and booking card
   * change together with the rest of the page (see selectedVariantId above).
   */
  //
  // While the switch is in flight (useTransition keeps isPending true until
  // the new variant's page has rendered) the content is dimmed and the
  // booking card is inert, so nothing can be added to cart against the
  // variant being navigated away from. replace (not push) so switching tiers
  // doesn't stack history entries between the customer and the listing.
  function selectVariant(variantId: string) {
    if (variantId === data.id || isSwitchingVariant) return;
    const params = new URLSearchParams();
    if (editItemId) params.set("editItemId", editItemId);
    if (returnTo) params.set("returnTo", returnTo);
    const qs = params.toString();
    setPendingVariantId(variantId);
    startVariantSwitch(() => {
      router.replace(`/packages/${variantId}${qs ? `?${qs}` : ""}`, { scroll: false });
    });
  }
  // One entry per LINE (addonId + colour combination), not one per addon —
  // real bug fixed 2026-10-01: the old Record<addonId, qty>/Record<addonId,
  // colour> shape could only ever hold ONE colour per addon at a time, so
  // picking the same add-on again in a different colour silently overwrote
  // the first colour's selection instead of adding a second line, and the
  // card's own "+" (AddonCard.tsx) hid itself entirely once any quantity
  // existed, making a second colour unreachable in the first place.
  const [addonLines, setAddonLines] = useState<{ addonId: string; colourLabel?: string; quantity: number }[]>([]);
  const [vendorNote, setVendorNote] = useState("");
  const [vendorNoteAttachments, setVendorNoteAttachments] = useState<string[]>([]);
  const [editCartItem, setEditCartItem] = useState<RawCartItem | null>(null);
  // Lifted up from IncludedItems so buildCartPayload (StickyBookingCard) can
  // also read workshop.requests — this used to live entirely inside
  // IncludedItems, which meant the customize-items requests never reached
  // the add-to-cart call at all.
  const workshop = useCustomizeWorkshop(data.includedItems);

  // view_item: once per package id per mount (the page remounts on a package
  // change via key={packageId}). Skipped for cart edits — not a fresh view.
  useEffect(() => {
    if (editItemId) return;
    const variant = data.variants.find((v) => v.id === data.defaultVariantId);
    const price = variant?.price ?? 0;
    trackViewItem({ value: price, item: { id: data.id, name: data.title, category: data.categoryLabel, price } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.id]);

  // Tells the Help panel which package the customer is looking at (context
  // chip + "How does the ₹X token work?" suggestion).
  useEffect(() => {
    const variant = data.variants.find((v) => v.id === selectedVariantId);
    setHelpPageContext({
      kind: "package",
      packageId: data.id,
      packageName: data.title,
      vendorName: data.vendor.name,
      tokenAmount: data.pricing.tokenType ? data.pricing.tokenAmount : 0,
      cancellationPolicy: data.policies.find((p) => p.id === "policy-cancellation")?.description,
      included: data.includedItems.map((item) => item.title),
      variant: variant && { label: variant.label, setupsCount: variant.setupsCount, itemsCount: variant.itemsCount },
      milestones: data.paymentMilestones.filter((m) => m.dueLabel),
      vendorType: data.categoryLabel,
      eventCategories: data.eventCategories,
      serviceAreas: data.locationList,
    });
    return () => setHelpPageContext(null);
  }, [data, selectedVariantId]);

  // One-time prefill fetch — the variant itself doesn't need this (defaultVariantId
  // above already matches the exact package/variant this URL points to, which is
  // the same one that was added to cart), but everything else the user filled in
  // (add-ons, vendor note, and StickyBookingCard's own event type/date/time/location
  // fields) would otherwise reset to blank on every visit, edit or not.
  useEffect(() => {
    if (!editItemId) return;
    let cancelled = false;
    getCart()
      .then((cart) => {
        if (cancelled) return;
        const match = cart.vendors.flatMap((group) => group.items).find((item) => item._id === editItemId);
        if (!match) return;
        setEditCartItem(match);
        setVendorNote(match.specialRequest || "");
        setVendorNoteAttachments(match.noteAttachments || []);
        // One line per real selectedAddOns entry — the backend array already
        // supports several lines sharing the same addOnId in different
        // colours (SelectedAddOnSchema has no uniqueness constraint); the
        // old Record<addonId,...> collapse here silently discarded all but
        // the last colour for a repeated addon on every edit reload.
        setAddonLines(
          match.selectedAddOns
            .filter((addon) => addon.addOnId)
            .map((addon) => ({ addonId: addon.addOnId!, colourLabel: addon.color || undefined, quantity: addon.quantity }))
        );
        workshop.hydrateFromRequests(match.customizeRequests ?? [], match.colourPreferences ?? []);
      })
      .catch(() => {
        // Best-effort — worst case the page just behaves like a fresh (non-edit) visit.
      });
    return () => {
      cancelled = true;
    };
  }, [editItemId]);

  // getPackageDetail guarantees the opened package is in data.variants.
  const selectedVariant = data.variants.find((variant) => variant.id === selectedVariantId);

  // Account-level view for logged-in customers (server-side ViewedItem),
  // which personalized suggestions are built from. Once per package page —
  // not per variant switch; the backend groups variants anyway and counts
  // repeat opens within 30 minutes as one visit.
  useEffect(() => {
    recordViewedPackage(data.id);
  }, [data.id]);

  // Feeds the account dashboard's "Recently Viewed" list and "Viewed Items"
  // count. There's no backend endpoint for this, so it's stored per-browser
  // (src/lib/recentlyViewed.ts). Re-runs on variant change so the saved card
  // shows the tier the customer actually landed on.
  useEffect(() => {
    recordView({
      packageId: data.id,
      title: data.title,
      variantLabel: selectedVariant?.label,
      image: data.gallery.find((image) => image.image)?.image,
      categoryLabel: data.categoryLabel,
      categorySlug: data.categorySlug,
      categoryIcon: data.categoryIcon,
      categoryGradientFrom: data.categoryGradientFrom,
      eventTags: data.eventTags,
      moreEventTagsCount: data.moreEventTagsCount,
      rating: data.rating,
      reviewCount: data.reviewCount,
      price: formatPrice(selectedVariant?.price ?? 0),
      locationSummary: data.locationSummary,
    });
  }, [data, selectedVariant]);

  const selectedAddons: SelectedAddon[] = useMemo(() => {
    const result: SelectedAddon[] = [];
    for (const line of addonLines) {
      if (line.quantity <= 0) continue;
      const addon = data.addons.find((a) => a.id === line.addonId);
      if (!addon) continue;
      result.push({
        ...addon,
        quantity: line.quantity,
        color: line.colourLabel,
        lineKey: `${line.addonId}::${line.colourLabel ?? ""}`,
      });
    }
    return result;
  }, [data.addons, addonLines]);

  const addonsTotal = useMemo(
    () => selectedAddons.reduce((sum, addon) => sum + addon.price * addon.quantity, 0),
    [selectedAddons]
  );

  // Team & equipment is a real, separate flat charge on top of the package's
  // base price (step3_policiesAndCharges.teamAndEquipment) — included in the
  // subtotal. Overtime is a rate disclosure only (only charged if the event
  // actually runs over), so it's surfaced separately, not added here.
  const packageTotal = (selectedVariant?.price ?? 0) + data.pricing.teamAndEquipmentCharge + addonsTotal;

  // Lifted here (rather than inside StickyBookingCard, as it used to be) so
  // the exact same booking state can also drive the mobile sticky bar/sheet
  // (MobileBookingBar) — one source of truth for one in-flight booking,
  // instead of two independent copies that could drift apart.
  const bookingForm = useBookingForm({
    packageId: data.id,
    packageName: data.title,
    packageCategory: data.categoryLabel,
    packageTotal,
    gstPercent: data.pricing.gstPercent,
    tokenAmount: data.pricing.tokenAmount,
    tokenType: data.pricing.tokenType,
    tokenValue: data.pricing.tokenValue,
    requiresGuestCount: data.requiresGuestCount,
    eventCategories: data.eventCategories,
    selectedAddons,
    customizeRequests: workshop.requests,
    colourPreferences: workshop.colourPreferences,
    vendorNote,
    onVendorNoteChange: setVendorNote,
    vendorNoteAttachments,
    onVendorNoteAttachmentsChange: setVendorNoteAttachments,
    editItemId: editCartItem?._id,
    returnTo,
    prefillEventDetails: editCartItem?.eventDetails,
  });

  // The "+" on an add-on card (AddonCard.tsx) always calls this, whether or
  // not that add-on already has a quantity — real bug fixed 2026-10-01: the
  // card used to hide its own "+" once any quantity existed, which made a
  // second colour of the same add-on unreachable. If a line with the exact
  // same addon+colour already exists, its quantity is incremented instead
  // of creating a duplicate; a genuinely different colour (or no colour
  // options at all, picked twice) becomes its own independent line.
  function addAddon(addonId: string, colourId?: string) {
    const addon = data.addons.find((a) => a.id === addonId);
    const colourLabel = colourId ? addon?.colourOptions?.find((c) => c.id === colourId)?.label : undefined;
    setAddonLines((prev) => {
      const existingIndex = prev.findIndex((line) => line.addonId === addonId && line.colourLabel === colourLabel);
      if (existingIndex === -1) return [...prev, { addonId, colourLabel, quantity: 1 }];
      return prev.map((line, i) => (i === existingIndex ? { ...line, quantity: line.quantity + 1 } : line));
    });
  }

  // lineKey-scoped (not addonId-scoped) — see SelectedAddon.lineKey's own
  // comment for why: an addonId alone can no longer identify a single line.
  function changeAddonLineQuantity(lineKey: string, delta: number) {
    setAddonLines((prev) =>
      prev
        .map((line) =>
          `${line.addonId}::${line.colourLabel ?? ""}` === lineKey
            ? { ...line, quantity: Math.max(0, line.quantity + delta) }
            : line
        )
        .filter((line) => line.quantity > 0)
    );
  }

  // Absolute set, for the quantity input field — delta-based changeAddonLineQuantity
  // can't express "type 12 directly". Same 0-floor as the +/- buttons.
  function setAddonLineQuantity(lineKey: string, qty: number) {
    setAddonLines((prev) =>
      prev
        .map((line) => (`${line.addonId}::${line.colourLabel ?? ""}` === lineKey ? { ...line, quantity: Math.max(0, qty) } : line))
        .filter((line) => line.quantity > 0)
    );
  }

  return (
    <div className="w-full bg-white">
    <main className="mx-auto max-w-[1280px] px-4 py-6 md:px-6">
      <SectionNavBar />
      <HeroGallery
        images={data.gallery}
        categoryLabel={data.categoryLabel}
        vendorUnitName={data.vendorUnitName}
      />

      {/* Header (Figma node 3233:25522) sits in the left column with the
          booking card (node 3233:26781) beside it, both starting at the same
          row; the card stays sticky as the rest of the page scrolls past. */}
      <div className="relative grid grid-cols-1 gap-10 pt-6 md:pt-0 lg:grid-cols-3 lg:gap-x-[55px]">
        <div className="space-y-10 lg:col-span-2">
          <PackageHeaderInfo data={data} onCreateQuotation={scrollToBookingCard} />

          {data.variants.length > 1 && (
            <VariantSelector
              variants={data.variants}
              selectedId={selectedVariantId}
              pendingId={switchingTo}
              onSelect={selectVariant}
            />
          )}

          <div
            aria-busy={isSwitchingVariant}
            className={`space-y-10 transition-opacity ${isSwitchingVariant ? "pointer-events-none opacity-40" : ""}`}
          >
          <AboutPackage text={data.aboutText} />
          {data.includedItems.length > 0 && (
            <IncludedItems items={data.includedItems} notIncluded={data.notIncluded} workshop={workshop} />
          )}
          {data.addons.length > 0 && (
            <AddonsCarousel
              addons={data.addons}
              lines={selectedAddons}
              onAdd={addAddon}
              onChangeLineQuantity={changeAddonLineQuantity}
              onSetLineQuantity={setAddonLineQuantity}
            />
          )}
          <VendorRequirements
            requirements={data.vendorRequirements}
            summary={data.summary}
            facts={data.instructionFacts}
            packageTitle={data.title}
          />
          <BookingJourney />
          <PaymentProtection protection={data.paymentProtection} />
          <PoliciesSection
            eventDateIso={bookingForm.validEventDate}
            vendorPolicyText={data.policies.find((policy) => policy.id === "policy-cancellation")?.description}
          />
          <VendorSection vendor={data.vendor} />
          {data.reviews.total > 0 && <ReviewsSection reviews={data.reviews} />}
          </div>
        </div>

        {/* Desktop/tablet sidebar card — unchanged. Hidden on mobile, where
            MobileBookingBar (a fixed bottom bar + bottom sheet, Figma nodes
            2548:28662 onward) replaces it instead of just stacking below
            all the page content like this card used to on narrow screens. */}
        {/* pt-20: the card starts 80px below the row holding Share/Wishlist (Figma node 3233:26781). */}
        <div
          className={`hidden lg:block lg:pt-20 ${isSwitchingVariant ? "opacity-40" : ""}`}
          inert={isSwitchingVariant}
          aria-busy={isSwitchingVariant}
        >
          <StickyBookingCard
            form={bookingForm}
            packageTotal={packageTotal}
            overtimeChargeRate={data.pricing.overtimeChargeRate}
            overtimeBillingUnit={data.pricing.overtimeBillingUnit}
            gstPercent={data.pricing.gstPercent}
            requiresGuestCount={data.requiresGuestCount}
            packageTitle={data.title}
            categoryLabel={data.categoryLabel}
            teamAndEquipmentCharge={data.pricing.teamAndEquipmentCharge}
            includedItems={data.includedItems}
            selectedAddons={selectedAddons}
            editItemId={editCartItem?._id}
            cancellationPolicyText={data.policies.find((policy) => policy.id === "policy-cancellation")?.description}
          />
        </div>
      </div>

      {/* After Reviews, full width: the table needs more room than the left column has. */}
      <SimilarPackagesComparison current={data} />

      <MoreFromVendorSection current={data} />

      <SimilarFromOthersSection current={data} />

      <div inert={isSwitchingVariant} aria-busy={isSwitchingVariant}>
        <MobileBookingBar
          form={bookingForm}
          title={data.title}
          variantLabel={selectedVariant?.label}
          setupsCount={selectedVariant?.setupsCount}
          packageTotal={packageTotal}
          gstPercent={data.pricing.gstPercent}
          addonsTotal={addonsTotal}
          requiresGuestCount={data.requiresGuestCount}
          editItemId={editCartItem?._id}
          categoryLabel={data.categoryLabel}
        />
      </div>
    </main>
    </div>
  );
}
