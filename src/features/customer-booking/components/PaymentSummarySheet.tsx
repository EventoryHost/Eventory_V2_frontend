"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, BadgeCheck, ChevronRight, ShieldCheck, Tag } from "lucide-react";
import type { PaymentSummaryProps } from "./PaymentSummary";

/**
 * Phone-only bottom sheet version of the payment summary (Figma 3647:131011),
 * opened from the "Amount to be paid ˄" link in the sticky footer. Takes the
 * same props as the inline PaymentSummary card so both pages can feed it the
 * same data.
 */
export default function PaymentSummarySheet({
  isOpen,
  onClose,
  vendorCount,
  packageCount,
  rows,
  grandTotal,
  tokenAmount,
  payInFull = false,
  cancellationNote,
  ctaLabel,
  ctaHref,
  ctaDisabled = false,
  onCtaClick,
  ctaLoading = false,
  onApplyCoupon,
  couponLoading = false,
  couponFeedback,
  onViewSchedule,
  appliedCouponCode,
  isFreeCheckout = false,
}: PaymentSummaryProps & { isOpen: boolean; onClose: () => void }) {
  const [code, setCode] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [isOpen, onClose]);

  if (typeof document === "undefined") return null;

  const ctaClass =
    "flex w-full items-center justify-center gap-2 rounded-full border border-transparent bg-[#F0596F] px-6 py-2.5 font-figtree text-[16px] leading-6 font-semibold text-white";

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[9998] flex items-end lg:hidden">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/50"
          />
          <motion.div
            role="dialog"
            aria-modal
            aria-label="Payment summary"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "tween", duration: 0.25 }}
            className="hairline-scroll relative flex max-h-[92dvh] w-full flex-col overflow-y-auto rounded-t-3xl bg-white shadow-[0_-8px_30px_#0303031f]"
          >
            <div className="flex justify-center pt-2">
              <span className="h-1 w-10 rounded-sm bg-[#E4E4E7]" />
            </div>

            <div className="flex items-center gap-3 px-4 py-3">
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <p className="font-figtree text-[20px] leading-7 font-semibold text-[#030303]">Payment summary</p>
                <p className="font-figtree text-[12px] leading-[18px] text-[#71717B]">
                  {vendorCount} vendor{vendorCount === 1 ? "" : "s"} &middot; {packageCount} package
                  {packageCount === 1 ? "" : "s"}
                </p>
              </div>
              <button type="button" onClick={onClose} aria-label="Close" className="shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element -- static svg from Figma */}
                <img src="/images/customer/contact/close-circle.svg" alt="" width={28} height={28} className="size-7" />
              </button>
            </div>

            <div className="flex flex-col gap-3 border-t border-[#F4F4F5] px-4 pt-3 pb-4">
              {appliedCouponCode && (
                <div className="flex items-center gap-2 rounded-2xl border border-success-700/20 bg-success-subtle px-3 py-2.5">
                  <BadgeCheck size={16} className="shrink-0 text-success-700" />
                  <span className="font-figtree text-[13px] font-semibold text-success-700">
                    Coupon {appliedCouponCode} applied
                  </span>
                </div>
              )}

              <div className="flex items-center gap-2">
                <div className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-2xl border border-[#E4E4E7] bg-white px-[13px] py-0.5">
                  <Tag size={16} className="shrink-0 text-[#71717B]" />
                  <input
                    type="text"
                    value={code}
                    onChange={(event) => setCode(event.target.value)}
                    placeholder="Coupon code"
                    className="w-full bg-transparent py-[11.5px] font-figtree text-[14px] text-[#030303] outline-none placeholder:text-[#71717B]"
                  />
                </div>
                <button
                  type="button"
                  disabled={!code || couponLoading}
                  onClick={() => onApplyCoupon?.(code)}
                  className="flex w-[72px] shrink-0 items-center justify-center rounded-2xl border border-[#FDE2E6] py-3 font-figtree text-[14px] leading-5 font-medium text-[#FDE2E6] transition-colors enabled:border-[#F0596F] enabled:text-[#F0596F]"
                >
                  {couponLoading ? "…" : "Apply"}
                </button>
              </div>

              {couponFeedback && (
                <p className="font-figtree text-[12px] leading-[18px] text-[#71717B]">{couponFeedback}</p>
              )}

              <span className="flex items-center gap-1 py-2 font-figtree text-[12px] leading-[18px] font-semibold text-[#F0596F]">
                View available offers
                <ChevronRight size={12} />
              </span>

              <div className="h-px w-full bg-[#E4E4E7]" />

              <div className="flex flex-col">
                {rows.map((row) => (
                  <div key={row.label} className="flex items-baseline justify-between gap-3 py-1.5 font-figtree text-[14px] leading-5">
                    <span className="text-[#71717B]">{row.label}</span>
                    <span className="shrink-0 text-right text-[#3F3F47]">{row.value}</span>
                  </div>
                ))}
              </div>

              <div className="h-px w-full bg-[#E4E4E7]" />

              <div className="flex items-baseline justify-between py-1.5 text-[#030303]">
                <span className="font-figtree text-[16px] leading-6 font-semibold">Grand total</span>
                <span className="font-figtree text-[18px] leading-6 font-semibold">{grandTotal}</span>
              </div>

              {!isFreeCheckout && (
                <div className="w-full overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white">
                  <div className="flex items-end justify-between px-3 pt-3.5 pb-3">
                    <div className="flex flex-col gap-[6px]">
                      <span className="flex items-center gap-1.5 font-figtree text-[11px] leading-[16.5px] font-semibold tracking-[0.03em] text-[#71717B] uppercase">
                        <ShieldCheck size={12} />
                        {payInFull ? "Pay in full to confirm" : "Pay now to confirm"}
                      </span>
                      <span className="font-figtree text-[24px] leading-7 font-semibold tracking-[-0.02em] text-[#030303]">
                        {tokenAmount}
                      </span>
                    </div>
                    <span className="rounded-full border border-[#00C950] bg-gradient-to-l from-[#F0FDF4] to-white px-2 py-0.5 font-figtree text-[12px] leading-[18px] font-medium text-[#008236]">
                      Token Required
                    </span>
                  </div>
                  <div className="border-t border-[#E4E4E7] px-3 pt-[13px] pb-3">
                    <p className="font-figtree text-[12px] leading-[18px] font-medium text-[#3F3F47]">
                      {payInFull
                        ? `Pay ${tokenAmount} in full to confirm your booking.`
                        : `Pay just ${tokenAmount} today to lock in your event. The rest is due closer to the date.`}
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 bg-[#F0FDF4] px-4 py-2">
              <ShieldCheck size={12} className="shrink-0 text-[#16A34A]" />
              <p className="font-figtree text-[12px] leading-4 text-[#71717B]">{cancellationNote}</p>
            </div>

            <div className="flex flex-col border-t border-[#F4F4F5] px-4 pt-3 pb-4">
              {ctaDisabled ? (
                <span className={`${ctaClass} cursor-not-allowed opacity-50`}>{ctaLabel}</span>
              ) : onCtaClick ? (
                <button
                  type="button"
                  onClick={onCtaClick}
                  disabled={ctaLoading}
                  className={`${ctaClass} transition-opacity disabled:cursor-not-allowed disabled:opacity-60`}
                >
                  {ctaLabel}
                </button>
              ) : (
                <Link href={ctaHref ?? "#"} className={ctaClass}>
                  {ctaLabel}
                </Link>
              )}
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onViewSchedule?.();
                }}
                className="flex min-h-11 items-center justify-center gap-1 py-3 font-figtree text-[14px] leading-5 font-medium text-[#3F3F47]"
              >
                See full payment schedule
                <ArrowRight size={14} />
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
