"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Breadcrumb from "@/components/customer/Breadcrumb";
import AuthModal from "@/features/customer-auth/components/AuthModal";
import { useCustomerSession } from "@/features/customer-auth/hooks/useCustomerSession";
import {
  updateCartItem,
  removeCartItem,
  moveCartItemToWishlist,
  clearCart,
  getCartQuote,
  type RawCartAddOn,
  type RawCartPayload,
  type RawCartQuote,
} from "@/lib/customerCartApi";
import { ApiError } from "@/lib/apiClient";
import { lineTotalWithFee } from "@/lib/convenienceFee";
import type { AppliedCoupon, CartPageData, CartVendor, RecommendedAddon } from "../types";
import { getCartPageData, mapCartPayload, type VendorCardMeta } from "../services/getCartPageData";
import { buildCartPaymentSummary } from "../services/getCartPaymentSummary";
import { mockCartPageData, mockRecommendedAddons } from "../data/mockCartData";
import { applyCouponCode, removeCouponCode } from "../services/applyCouponCode";
import { getRecommendedAddons } from "../services/getRecommendedAddons";
import { startCheckout } from "../services/startCheckout";
import { trackBeginCheckout } from "@/lib/analytics";
import { formatPrice } from "../utils/currency";
import CartItemRow from "./CartItemRow";
import CartPageSkeleton from "./CartPageSkeleton";
import PaymentSummary from "./PaymentSummary";
import LoggedInPaymentSummary from "@/features/customer-booking/components/PaymentSummary";
import PaymentScheduleDialog from "@/features/customer-booking/components/PaymentScheduleDialog";
import { quantityStepFor, stepQuantity } from "@/features/customer-package-detail/utils/quantityStep";

type AuthIntent =
  | { type: "continue" }
  | { type: "wishlist"; itemId: string }
  | { type: "wishlist-all" }
  | null;

function toRawAddOns(addons: CartVendor["addons"]): RawCartAddOn[] {
  // Forward category/subCategory/color/image back as-is when re-saving an
  // existing cart addon (e.g. bumping its quantity) — these are already on
  // the addon from GET /customer/cart (now that the backend persists them),
  // and dropping them here would silently erase them on the next save.
  // subCategory/color must be coerced from null to undefined — real bug
  // fixed 2026-10-01: the backend returns these as `null` (Mongoose's
  // default for an unset String field), but the update validator's zod
  // schema is `.optional()` (undefined-only, not `.nullable()`), so
  // forwarding that `null` straight through failed EVERY re-save that
  // touched a previously-added addon with no subCategory/color ("Validation
  // failed": "expected string, received null") — including a second
  // recommended-addon add, since that path resends every existing line too.
  return addons.map((addon) => ({
    addOnId: addon.id,
    name: addon.title,
    price: addon.price,
    quantity: addon.quantity,
    category: addon.category || undefined,
    subCategory: addon.subCategory ?? undefined,
    color: addon.color ?? undefined,
    image: addon.image,
  }));
}

export default function CartPageContent() {
  const router = useRouter();
  const [data, setData] = useState<CartPageData | null>(null);
  const [recommendedAddons, setRecommendedAddons] = useState<RecommendedAddon[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [showingFallbackData, setShowingFallbackData] = useState(false);

  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);

  const [continueLoading, setContinueLoading] = useState(false);
  const [continueMessage, setContinueMessage] = useState<string | null>(null);

  const [authIntent, setAuthIntent] = useState<AuthIntent>(null);
  const { isLoggedIn, isHydrated } = useCustomerSession();

  // Only fetched for a logged-in customer — GET /customer/cart/quote is the
  // exact same shape as a checkout session's lockedQuote (see
  // getCartPaymentSummary.ts), which is what lets the logged-in Payment
  // Summary here render identically to Review's, before any checkout
  // session even exists.
  const [cartQuote, setCartQuote] = useState<RawCartQuote | null>(null);
  // Priced lines of unselected items (display only, outside the totals).
  const [unselectedLines, setUnselectedLines] = useState<RawCartQuote["lines"]>([]);
  const [isScheduleOpen, setIsScheduleOpen] = useState(false);
  // Phones only: the payment summary opens as a bottom sheet from the floater.
  const [isSummaryOpen, setIsSummaryOpen] = useState(false);
  useEffect(() => {
    if (!isSummaryOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsSummaryOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
    };
  }, [isSummaryOpen]);

  const vendorNamesRef = useRef(new Map<string, VendorCardMeta>());

  async function applyPayload(payload: RawCartPayload) {
    const mapped = mapCartPayload(payload, vendorNamesRef.current);
    setShowingFallbackData(false);
    setData(mapped);
    getRecommendedAddons(mapped.vendors)
      .then(setRecommendedAddons)
      .catch(() => setRecommendedAddons([]));
  }

  async function refreshCart() {
    setLoadError(null);
    try {
      const mapped = await getCartPageData();
      const isFallback = mapped === mockCartPageData;
      setShowingFallbackData(isFallback);
      mapped.vendors.forEach((v) => {
        if (!vendorNamesRef.current.has(v.vendorId)) {
          vendorNamesRef.current.set(v.vendorId, {
            name: v.vendorName,
            initial: v.avatarInitial,
            avatar: v.avatar,
            rating: v.rating,
            reviewCount: v.reviewCount,
            eventsOnEventory: v.eventsOnEventory,
            verified: v.verified,
          });
        }
      });
      setData(mapped);
      if (isFallback) {
        setRecommendedAddons(mockRecommendedAddons);
      } else {
        const addons = await getRecommendedAddons(mapped.vendors).catch(() => []);
        setRecommendedAddons(addons);
      }
    } catch (error) {
      setLoadError(error instanceof ApiError ? error.message : "Couldn't load your cart. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  // Wait for the stored session to be read, and refetch whenever the identity
  // changes (login, token refresh). Fetching once on mount could go out before
  // the session was ready, so the backend saw a guest and returned an empty
  // cart until the next cart action refetched with the real identity.
  useEffect(() => {
    if (!isHydrated) return;
    void refreshCart();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHydrated, isLoggedIn]);

  // Re-fetched whenever the cart itself changes (data) so the token
  // amount/rows stay in sync with every add/remove/quantity/coupon change.
  // Guests are quoted too, so their cart matches the package page.
  useEffect(() => {
    let cancelled = false;
    getCartQuote()
      .then((response) => {
        if (cancelled) return;
        setCartQuote(response.quote);
        setUnselectedLines(response.unselectedLines ?? []);
      })
      .catch(() => {
        if (cancelled) return;
        setCartQuote(null);
        setUnselectedLines([]);
      });
    return () => {
      cancelled = true;
    };
  }, [isLoggedIn, data]);

  const vendors = data?.vendors ?? [];
  const selectedVendors = useMemo(() => vendors.filter((v) => v.selected), [vendors]);
  const cartPaymentSummary = useMemo(() => buildCartPaymentSummary(cartQuote, vendors), [cartQuote, vendors]);

  // Packages are listed flat (not grouped by vendor) — Figma node 3259:52503.
  const allSelected = vendors.length > 0 && selectedVendors.length === vendors.length;

  async function handleToggleSelected(itemId: string) {
    const item = vendors.find((v) => v.id === itemId);
    if (!item) return;
    try {
      // Unchecking only excludes the item from the checkout total —
      // selectedForCheckout is a plain toggle, the item stays in the cart
      // either way. cartPricingService.js only sums selectedForCheckout:true
      // items, so the backend already reflects this correctly with no
      // change needed there.
      const payload = await updateCartItem(itemId, { selectedForCheckout: !item.selected });
      await applyPayload(payload);
    } catch (error) {
      setLoadError(error instanceof ApiError ? error.message : "Couldn't update that item.");
    }
  }

  /** Select/deselect every package under one vendor at once (the header checkbox). */
  async function handleToggleVendorSelected(itemIds: string[], nextSelected: boolean) {
    try {
      let payload: RawCartPayload | null = null;
      // Sequential, not Promise.all — each PATCH returns the full cart
      // snapshot, so overlapping writes could have one response clobber
      // another's; awaiting one at a time keeps the final `payload` correct.
      for (const itemId of itemIds) {
        payload = await updateCartItem(itemId, { selectedForCheckout: nextSelected });
      }
      if (payload) await applyPayload(payload);
    } catch (error) {
      setLoadError(error instanceof ApiError ? error.message : "Couldn't update those items.");
    }
  }

  async function handleRemove(itemId: string) {
    try {
      const payload = await removeCartItem(itemId);
      await applyPayload(payload);
    } catch (error) {
      setLoadError(error instanceof ApiError ? error.message : "Couldn't remove that item.");
    }
  }

  async function moveToWishlistNow(itemId: string) {
    try {
      const payload = await moveCartItemToWishlist(itemId);
      await applyPayload(payload);
    } catch (error) {
      setLoadError(error instanceof ApiError ? error.message : "Couldn't move that item to your wishlist.");
    }
  }

  function handleMoveToWishlist(itemId: string) {
    if (!isLoggedIn) {
      setAuthIntent({ type: "wishlist", itemId });
      return;
    }
    void moveToWishlistNow(itemId);
  }

  async function moveAllToWishlistNow() {
    try {
      let payload: RawCartPayload | null = null;
      // Sequential — each request returns the full cart snapshot, so
      // overlapping writes could have one response clobber another's.
      for (const item of vendors) {
        payload = await moveCartItemToWishlist(item.id);
      }
      if (payload) await applyPayload(payload);
    } catch (error) {
      setLoadError(error instanceof ApiError ? error.message : "Couldn't move everything to your wishlist.");
    }
  }

  function handleWishlistAll() {
    if (vendors.length === 0) return;
    if (!isLoggedIn) {
      setAuthIntent({ type: "wishlist-all" });
      return;
    }
    void moveAllToWishlistNow();
  }

  async function handleRemoveAll() {
    if (vendors.length === 0) return;
    if (!window.confirm("Remove every package from your cart? This can't be undone.")) return;
    try {
      // clearCart's response is just {status,message,count} — not the full
      // cart payload every other mutation returns — so re-fetch instead of
      // applyPayload.
      await clearCart();
      await refreshCart();
    } catch (error) {
      setLoadError(error instanceof ApiError ? error.message : "Couldn't clear your cart.");
    }
  }

  async function handleAddRecommendedAddon(addon: RecommendedAddon) {
    const item = vendors.find((v) => v.id === addon.itemId);
    if (!item) return;
    const existingAddOns = toRawAddOns(item.addons);
    // No colour picker on this one-click "recommended" add (RecommendedAddon
    // has no colourOptions at all), so addOnId alone is enough to tell two
    // adds of the same add-on apart — merge into that line's quantity
    // instead of appending a duplicate array entry (real bug fixed
    // 2026-10-01, same underlying issue as the PDP's colour-line bug).
    const alreadyAdded = existingAddOns.some((a) => a.addOnId === addon.id);
    const nextAddOns = alreadyAdded
      ? existingAddOns.map((a) =>
          a.addOnId === addon.id
            ? { ...a, quantity: stepQuantity(a.quantity, 1, quantityStepFor(a.category, a.subCategory, a.name), 1) }
            : a
        )
      : [
          ...existingAddOns,
          {
            addOnId: addon.id,
            name: addon.title,
            price: addon.price,
            quantity: 1,
            category: addon.category || undefined,
            subCategory: addon.subCategory || undefined,
            image: addon.image,
          },
        ];
    try {
      const payload = await updateCartItem(item.id, { selectedAddOns: nextAddOns });
      await applyPayload(payload);
    } catch (error) {
      setLoadError(error instanceof ApiError ? error.message : "Couldn't add that add-on.");
    }
  }

  async function handleIncrementAddon(itemId: string, addonId: string) {
    const item = vendors.find((v) => v.id === itemId);
    if (!item) return;
    const nextAddOns = toRawAddOns(item.addons).map((a) =>
      a.addOnId === addonId
        ? { ...a, quantity: stepQuantity(a.quantity, 1, quantityStepFor(a.category, a.subCategory, a.name), 1) }
        : a
    );
    try {
      const payload = await updateCartItem(itemId, { selectedAddOns: nextAddOns });
      await applyPayload(payload);
    } catch (error) {
      setLoadError(error instanceof ApiError ? error.message : "Couldn't update that add-on.");
    }
  }

  async function handleDecrementAddon(itemId: string, addonId: string) {
    const item = vendors.find((v) => v.id === itemId);
    if (!item) return;
    const nextAddOns = toRawAddOns(item.addons).map((a) =>
      a.addOnId === addonId
        ? { ...a, quantity: stepQuantity(a.quantity, -1, quantityStepFor(a.category, a.subCategory, a.name), 1) }
        : a
    );
    try {
      const payload = await updateCartItem(itemId, { selectedAddOns: nextAddOns });
      await applyPayload(payload);
    } catch (error) {
      setLoadError(error instanceof ApiError ? error.message : "Couldn't update that add-on.");
    }
  }

  async function handleSetAddonQuantity(itemId: string, addonId: string, qty: number) {
    const item = vendors.find((v) => v.id === itemId);
    if (!item) return;
    const nextAddOns = toRawAddOns(item.addons).map((a) =>
      a.addOnId === addonId ? { ...a, quantity: Math.max(1, qty) } : a
    );
    try {
      const payload = await updateCartItem(itemId, { selectedAddOns: nextAddOns });
      await applyPayload(payload);
    } catch (error) {
      setLoadError(error instanceof ApiError ? error.message : "Couldn't update that add-on.");
    }
  }

  async function handleRemoveAddon(itemId: string, addonId: string) {
    const item = vendors.find((v) => v.id === itemId);
    if (!item) return;
    const nextAddOns = toRawAddOns(item.addons).filter((a) => a.addOnId !== addonId);
    try {
      const payload = await updateCartItem(itemId, { selectedAddOns: nextAddOns });
      await applyPayload(payload);
    } catch (error) {
      setLoadError(error instanceof ApiError ? error.message : "Couldn't remove that add-on.");
    }
  }

  // codeOverride: the logged-in Payment Summary (customer-booking's
  // PaymentSummary) manages its own input and calls onApplyCoupon(code)
  // directly, instead of reading the couponCode state this component itself
  // uses for the logged-out variant's own coupon input.
  async function handleApplyCoupon(codeOverride?: string) {
    const code = codeOverride ?? couponCode;
    if (!code.trim()) return;
    setCouponLoading(true);
    setCouponError(null);
    try {
      const result = await applyCouponCode(code);
      setAppliedCoupon(result);
      setCouponCode("");
      await refreshCart();
    } catch (error) {
      setCouponError(error instanceof ApiError ? error.message : "Something went wrong.");
    } finally {
      setCouponLoading(false);
    }
  }

  async function handleRemoveCoupon() {
    try {
      await removeCouponCode();
    } finally {
      setAppliedCoupon(null);
      await refreshCart();
    }
  }

  async function proceedToCheckout() {
    setContinueLoading(true);
    setContinueMessage(null);
    try {
      const result = await startCheckout({
        vendorIds: selectedVendors.map((v) => v.id),
        addonIds: selectedVendors.flatMap((v) => v.addons.map((a) => a.id)),
        couponCode: appliedCoupon?.code,
      });
      if (result.redirectHref) {
        trackBeginCheckout({
          value: cartQuote?.grandTotal ?? data?.total ?? 0,
          items: selectedVendors.map((v) => ({
            id: v.package.id,
            name: v.package.title,
            category: v.package.categoryLabel,
            price: v.package.price,
          })),
        });
        router.push(result.redirectHref);
        return;
      }
      setContinueMessage("Your cart is ready — checkout will open here once it's live.");
    } finally {
      setContinueLoading(false);
    }
  }

  function handleContinue() {
    if (!isLoggedIn) {
      setAuthIntent({ type: "continue" });
      return;
    }
    void proceedToCheckout();
  }

  return (
    <div className="mx-auto max-w-[1440px] px-4 pt-2 pb-28 sm:px-6 md:pb-12 lg:px-16 lg:pt-[18px]">
      <div className="mb-8 hidden md:block">
        <Breadcrumb items={data?.breadcrumb ?? [{ label: "Home", href: "/" }, { label: "Cart" }]} />
      </div>

      {/* Figma node 3259:49569: 64px page gutters, a 876px card column, a 48px
          gutter and a 388px summary column. The title sits 20px above the
          "Select all" row. */}
      <div className="mb-5">
        <div className="flex flex-col gap-[5px]">
          <h1 className="font-figtree text-[24px] leading-8 md:text-[28px] md:leading-[36px] font-semibold tracking-[-0.42px] text-[#030303]">
            Cart
            {vendors.length > 0 && (
              <span className="ml-2 text-[14px] leading-5 font-normal tracking-normal text-[#3F3F47]">
                ({vendors.length} {vendors.length === 1 ? "package" : "packages"})
              </span>
            )}
          </h1>
        </div>
      </div>

      {loadError && (
        <div className="mb-6 rounded-2xl border border-error-700/20 bg-error-subtle px-5 py-4 font-figtree text-[13px] text-error-700">
          {loadError}
        </div>
      )}

      {showingFallbackData && (
        <div className="mb-6 rounded-2xl border border-amber-500/20 bg-amber-50 px-5 py-4 font-figtree text-[13px] text-amber-800">
          We couldn&apos;t reach your cart right now, so we&apos;re showing example data. Refresh to try loading your real cart again.
        </div>
      )}

      {loading ? (
        <CartPageSkeleton />
      ) : (
      <div className="flex flex-col items-start gap-8 lg:flex-row lg:gap-12">
        <div className="flex w-full min-w-0 flex-col gap-5 lg:flex-1 lg:gap-9">
          {vendors.length > 0 && (
            <div className="mb-3 flex flex-wrap items-center justify-between gap-4 lg:-mb-1">
            <label className="flex w-fit cursor-pointer items-center gap-1.5 font-figtree text-[14px] leading-5 text-[#030303]">
              <input
                type="checkbox"
                checked={allSelected}
                ref={(el) => {
                  if (el) el.indeterminate = !allSelected && selectedVendors.length > 0;
                }}
                onChange={() =>
                  void handleToggleVendorSelected(
                    vendors.filter((v) => v.selected === allSelected).map((v) => v.id),
                    !allSelected
                  )
                }
                className="h-5 w-5 shrink-0 cursor-pointer appearance-none rounded-[5px] border-[1.5px] border-[#A1A1AA] bg-white bg-center bg-no-repeat outline-none checked:border-transparent checked:bg-[url(/images/customer/cart/checkbox-checked.svg)] checked:bg-[length:20px_20px] indeterminate:border-transparent indeterminate:bg-[url(/images/customer/cart/checkbox-checked.svg)] indeterminate:bg-[length:20px_20px]"
              />
              Select all items
            </label>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={handleWishlistAll}
              className="flex items-center gap-1.5 font-figtree text-[12px] leading-4 font-medium text-[#030303] transition-opacity hover:opacity-70"
            >
              <img src="/images/customer/cart/bookmark-dark.svg" alt="" className="h-4 w-4" /> Wishlist All
            </button>
            <span className="h-3 w-px bg-[#E4E4E7]" aria-hidden="true" />
            <button
              type="button"
              onClick={handleRemoveAll}
              className="flex items-center gap-1.5 font-figtree text-[12px] leading-4 font-medium text-[#030303] transition-opacity hover:opacity-70"
            >
              <img src="/images/customer/cart/minus-circle-dark.svg" alt="" className="h-4 w-4" /> Remove All
            </button>
          </div>
            </div>
          )}

          {vendors.map((item) => {
            const price = lineTotalWithFee(
              cartQuote?.lines.find((line) => line.lineId === item.id) ?? unselectedLines.find((line) => line.lineId === item.id)
            );
            return (
            <CartItemRow
              key={item.id}
              item={price == null ? item : { ...item, package: { ...item.package, price } }}
              recommendedAddons={recommendedAddons.filter((a) => a.itemId === item.id)}
              onToggleSelected={handleToggleSelected}
              onRemove={handleRemove}
              onMoveToWishlist={handleMoveToWishlist}
              onIncrementAddon={handleIncrementAddon}
              onDecrementAddon={handleDecrementAddon}
              onSetAddonQuantity={handleSetAddonQuantity}
              onRemoveAddon={handleRemoveAddon}
              onAddRecommendedAddon={handleAddRecommendedAddon}
            />
            );
          })}

          {vendors.length === 0 && (
            <div className="rounded-3xl border border-neutral-subtle bg-white p-10 text-center">
              <p className="font-figtree text-[15px] text-neutral-secondary">
                Your cart is empty. Explore packages to add vendors.
              </p>
            </div>
          )}
        </div>

        {/* On phones this column is the bottom sheet opened from the floater
            (Figma 3831:62961); from md up it is the normal in-page summary. */}
        {isSummaryOpen && (
          <div
            className="fixed inset-0 z-40 bg-black/40 md:hidden"
            onClick={() => setIsSummaryOpen(false)}
            aria-hidden="true"
          />
        )}
        <div
          id="cart-payment-summary"
          role={isSummaryOpen ? "dialog" : undefined}
          aria-label="Payment summary"
          className={`flex w-full flex-col gap-6 max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-50 max-md:max-h-[92vh] max-md:overflow-y-auto max-md:rounded-t-3xl max-md:bg-white max-md:px-4 max-md:pt-8 max-md:pb-5 max-md:shadow-[0_-8px_24px_rgba(3,3,3,0.12)] max-md:transition-transform max-md:duration-300 max-md:[&>div]:rounded-none max-md:[&>div]:border-0 max-md:[&>div]:p-0 ${isSummaryOpen ? "" : "max-md:invisible max-md:translate-y-full"} lg:sticky lg:top-24 lg:w-[388px] lg:shrink-0 ${vendors.length > 0 ? "lg:mt-[46px]" : ""}`}
        >
          <span className="absolute top-2.5 left-1/2 h-1 w-10 -translate-x-1/2 rounded-full bg-[#D4D4D8] md:hidden" aria-hidden="true" />
          <button
            type="button"
            onClick={() => setIsSummaryOpen(false)}
            aria-label="Close payment summary"
            className="absolute top-6 right-4 z-10 flex h-8 w-8 items-center justify-center rounded-full border-[1.5px] border-[#1F2A5A] text-[#1F2A5A] md:hidden"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
              <path d="m3 3 8 8M11 3l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
          {isLoggedIn ? (
            <LoggedInPaymentSummary
              vendorCount={data?.vendorCount ?? 0}
              packageCount={data?.itemCount ?? 0}
              rows={cartPaymentSummary.rows}
              grandTotal={cartPaymentSummary.grandTotal}
              tokenAmount={cartPaymentSummary.tokenAmount}
              payInFull={cartPaymentSummary.payInFull}
              isFreeCheckout={cartPaymentSummary.isFreeCheckout}
              cancellationNote={cartPaymentSummary.cancellationNote}
              ctaLabel="Continue to Book"
              onCtaClick={handleContinue}
              ctaLoading={continueLoading}
              ctaDisabled={selectedVendors.length === 0}
              onApplyCoupon={handleApplyCoupon}
              couponLoading={couponLoading}
              couponFeedback={couponError}
              appliedCouponCode={appliedCoupon?.code ?? null}
              onViewSchedule={() => setIsScheduleOpen(true)}
            />
          ) : (
            <PaymentSummary
              vendorCount={data?.vendorCount ?? 0}
              itemCount={data?.itemCount ?? 0}
              subtotal={cartQuote ? cartQuote.subtotal + cartQuote.convenienceFee : (data?.subtotal ?? 0)}
              discount={data?.discount ?? 0}
              total={cartQuote?.grandTotal ?? data?.total ?? 0}
              couponCode={couponCode}
              onCouponCodeChange={setCouponCode}
              onApplyCoupon={handleApplyCoupon}
              couponLoading={couponLoading}
              couponError={couponError}
              appliedCoupon={appliedCoupon}
              onRemoveCoupon={handleRemoveCoupon}
              onContinue={handleContinue}
              continueLoading={continueLoading}
              continueDisabled={selectedVendors.length === 0}
              continueMessage={continueMessage}
              isLoggedIn={isLoggedIn}
            />
          )}
        </div>
      </div>
      )}

      {/* Mobile payment floater (Figma 3831:62954) — the full summary stays at
          the bottom of the page; "View price details" scrolls to it. */}
      {!loading && vendors.length > 0 && (
        <div className="fixed inset-x-3 bottom-3 z-40 flex items-center gap-3 rounded-3xl border border-[#F4F4F5] bg-white py-3 pr-3 pl-4 shadow-[0_8px_14px_rgba(3,3,3,0.14)] md:hidden">
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="font-figtree text-[20px] leading-7 font-bold text-[#030303]">
              {isLoggedIn ? cartPaymentSummary.grandTotal : formatPrice(cartQuote?.grandTotal ?? data?.total ?? 0)}
            </span>
            <button
              type="button"
              onClick={() => setIsSummaryOpen(true)}
              className="flex w-fit items-center gap-1 font-figtree text-[12px] leading-[18px] font-semibold text-[#B91D34]"
            >
              View price details
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                <path d="M3 8.5 7 4.5l4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
          <button
            type="button"
            onClick={handleContinue}
            disabled={selectedVendors.length === 0 || continueLoading}
            className="shrink-0 rounded-full bg-brand-primary px-6 py-2.5 font-figtree text-[16px] leading-6 font-semibold text-white transition-opacity disabled:opacity-50"
          >
            {continueLoading ? "Please wait…" : "Continue to Book"}
          </button>
        </div>
      )}

      <PaymentScheduleDialog
        isOpen={isScheduleOpen}
        onClose={() => setIsScheduleOpen(false)}
        milestones={cartPaymentSummary.milestones}
        rows={cartPaymentSummary.rows}
        grandTotal={cartPaymentSummary.grandTotal}
      />

      <AuthModal
        isOpen={authIntent !== null}
        onClose={() => setAuthIntent(null)}
        onAuthenticated={() => {
          const intent = authIntent;
          setAuthIntent(null);
          if (!intent) return;
          if (intent.type === "continue") void proceedToCheckout();
          else if (intent.type === "wishlist-all") void moveAllToWishlistNow();
          else void moveToWishlistNow(intent.itemId);
        }}
      />
    </div>
  );
}
