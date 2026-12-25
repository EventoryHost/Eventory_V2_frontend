"use client";

import { useState } from "react";
import Link from "next/link";
import BookingSummaryHeader from "./BookingSummaryHeader";
import ServiceBookingCard from "./ServiceBookingCard";
import PaymentSummary from "./PaymentSummary";
import PaymentSummarySheet from "./PaymentSummarySheet";
import PaymentScheduleDialog from "./PaymentScheduleDialog";
import CheckoutLoginGate from "@/features/customer-checkout/components/CheckoutLoginGate";
import BookingSummarySkeleton from "./BookingSummarySkeleton";
import { useBookingSummaryData } from "../hooks/useBookingSummaryData";

export default function BookingSummaryPage() {
  const {
    data,
    loading,
    error,
    refresh,
    applyCoupon,
    couponLoading,
    couponFeedback,
  } = useBookingSummaryData();
  const [isScheduleOpen, setIsScheduleOpen] = useState(false);
  const [isSummaryOpen, setIsSummaryOpen] = useState(false);

  const blockedServices =
    data && !data.readyForPayment
      ? data.vendorGroups
          .flatMap((g) => g.services)
          .filter((s) => !s.isBookable)
      : [];

  return (
    <CheckoutLoginGate>
      <div className="mx-auto w-full max-w-[1320px] px-4 pb-28 sm:px-6 lg:px-16 lg:pb-16">
        <div className="max-sm:pt-4"><BookingSummaryHeader /></div>

        {loading && <BookingSummarySkeleton />}

        {!loading && error && (
          <div className="mt-6 rounded-2xl border border-[#FCA5A5]/60 bg-[#FEF2F2] px-5 py-4 font-figtree text-[13px] text-[#B91C1C]">
            {error}
          </div>
        )}

        {!loading && !error && data && data.vendorGroups.length === 0 && (
          <div className="mt-10 flex flex-col items-center gap-3 rounded-3xl border border-[#E4E4E7] bg-white py-16 text-center">
            <p className="font-figtree text-[15px] text-[#3F3F47]">
              You don&apos;t have any packages selected for checkout yet.
            </p>
            <Link
              href="/cart"
              className="font-figtree text-[14px] font-semibold text-[#F0596F] underline"
            >
              Go back to your cart
            </Link>
          </div>
        )}

        {!loading &&
          !error &&
          data &&
          data.vendorGroups.length > 0 &&
          blockedServices.length > 0 && (
            <div className="mt-6 rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] px-5 py-4 font-figtree text-[13px] text-[#92400E]">
              Can&apos;t continue yet —{" "}
              {blockedServices
                .map((s) => `${s.serviceName} (${s.vendorName})`)
                .join(", ")}{" "}
              {blockedServices.length === 1 ? "doesn't" : "don't"} work with the
              current date, time or guest count. Edit the package&apos;s event
              details (via &quot;Edit Package&quot;) or remove it to continue.
            </div>
          )}

        {!loading && !error && data && (data.lineErrors?.length ?? 0) > 0 && (
          <div className="mt-6 flex flex-col gap-1 rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] px-5 py-4 font-figtree text-[13px] text-[#92400E]">
            <span>
              You&apos;ll be blocked at the Details step until these are fixed
              (via &quot;Edit Package&quot;):
            </span>
            <ul className="list-disc pl-5">
              {data.lineErrors.map((message) => (
                <li key={message}>{message}</li>
              ))}
            </ul>
          </div>
        )}

        {!loading && !error && data && data.vendorGroups.length > 0 && (
          <div className="mt-6 flex flex-col gap-8 sm:mt-8 lg:flex-row lg:items-start">
            <div className="flex w-full flex-col gap-5 lg:flex-1">
              {data.vendorGroups.map((group) => (
                <div
                  key={group.vendorId}
                  className="flex w-full flex-col gap-5"
                >
                  {group.services.map((service) => (
                    <ServiceBookingCard
                      key={service.lineId}
                      packageId={service.packageId}
                      sessionId={data.sessionId}
                      lineId={service.lineId}
                      cartItemId={service.cartItemId}
                      image={service.image}
                      categoryLabel={service.categoryLabel}
                      categoryIcon={service.categoryIcon}
                      categoryGradientFrom={service.categoryGradientFrom}
                      vendorName={service.vendorName}
                      serviceName={service.serviceName}
                      packageTier={service.packageTier}
                      date={service.date}
                      eventDateIso={service.eventDateIso}
                      time={service.time}
                      location={service.location}
                      eventType={service.eventType}
                      cancellationNote={service.cancellationNote}
                      cancellationTierStatus={service.cancellationTierStatus}
                      isBookable={service.isBookable}
                      price={service.price}
                      addons={service.addons}
                      note={service.note}
                      noteAttachments={service.noteAttachments}
                      customizeRequests={service.customizeRequests}
                      onUpdated={refresh}
                    />
                  ))}
                </div>
              ))}
            </div>

            <div id="payment-summary" className="w-full scroll-mt-4 max-lg:hidden lg:w-[424px] lg:shrink-0">
              <PaymentSummary
                vendorCount={data.paymentSummary.vendorCount}
                packageCount={data.paymentSummary.packageCount}
                rows={data.paymentSummary.rows}
                grandTotal={data.paymentSummary.grandTotal}
                tokenAmount={data.paymentSummary.tokenAmount}
                remainingAmount={data.paymentSummary.remainingAmount}
                payInFull={data.paymentSummary.payInFull}
                cancellationNote={data.paymentSummary.cancellationNote}
                ctaLabel="Continue to Book"
                ctaHref="/contact"
                // Not data.canContinue: that also requires contact.valid, which
                // can only become true after the Details step — gating this
                // button on it would make it impossible to ever reach Details.
                ctaDisabled={
                  data.vendorGroups.length === 0 || !data.readyForPayment
                }
                onApplyCoupon={applyCoupon}
                couponLoading={couponLoading}
                couponFeedback={couponFeedback}
                appliedCouponCode={data.paymentSummary.appliedCouponCode}
                isFreeCheckout={data.paymentSummary.isFreeCheckout}
                onViewSchedule={() => setIsScheduleOpen(true)}
              />
            </div>
          </div>
        )}

        {/* Phone-only sticky footer (Figma 3642:130000): amount to pay now + the CTA. The full payment summary stays in the page above. */}
        {!loading && !error && data && data.vendorGroups.length > 0 && (
          <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-[#F4F4F5] bg-white px-4 pt-3 pb-4 lg:hidden">
            <div className="flex w-[120px] shrink-0 flex-col">
              <span className="font-figtree text-[20px] leading-7 font-bold text-[#030303]">
                {data.paymentSummary.tokenAmount}
              </span>
              <button
                type="button"
                onClick={() => setIsSummaryOpen(true)}
                aria-haspopup="dialog"
                className="flex items-center gap-1 font-figtree text-[12px] leading-[18px] font-semibold  text-[#B91D34]"
              >
                Amount to be paid
                {/* eslint-disable-next-line @next/next/no-img-element -- tiny static svg from Figma */}
                <img src="/images/customer/booking-summary/card/chevron-down.svg" alt="" className="h-3.5 w-3.5 rotate-180" />
              </button>
            </div>
            {data.vendorGroups.length === 0 || !data.readyForPayment ? (
              <span className="flex flex-1 cursor-not-allowed items-center justify-center rounded-full bg-[#F0596F] px-6 py-2.5 font-figtree text-[16px] leading-6 font-semibold text-white opacity-50">
                Proceed to Book
              </span>
            ) : (
              <Link
                href="/contact"
                className="flex flex-1 items-center justify-center rounded-full bg-[#F0596F] px-6 py-2.5 font-figtree text-[16px] leading-6 font-semibold text-white"
              >
                Proceed to Book
              </Link>
            )}
          </div>
        )}

        {data && (
          <PaymentSummarySheet
            isOpen={isSummaryOpen}
            onClose={() => setIsSummaryOpen(false)}
            vendorCount={data.paymentSummary.vendorCount}
            packageCount={data.paymentSummary.packageCount}
            rows={data.paymentSummary.rows}
            grandTotal={data.paymentSummary.grandTotal}
            tokenAmount={data.paymentSummary.tokenAmount}
            remainingAmount={data.paymentSummary.remainingAmount}
            payInFull={data.paymentSummary.payInFull}
            cancellationNote={data.paymentSummary.cancellationNote}
            ctaLabel="Proceed to Book"
            ctaHref="/contact"
            ctaDisabled={data.vendorGroups.length === 0 || !data.readyForPayment}
            onApplyCoupon={applyCoupon}
            couponLoading={couponLoading}
            couponFeedback={couponFeedback}
            appliedCouponCode={data.paymentSummary.appliedCouponCode}
            isFreeCheckout={data.paymentSummary.isFreeCheckout}
            onViewSchedule={() => setIsScheduleOpen(true)}
          />
        )}

        <PaymentScheduleDialog
          isOpen={isScheduleOpen}
          onClose={() => setIsScheduleOpen(false)}
          milestones={data?.paymentSummary.milestones ?? []}
          rows={data?.paymentSummary.rows ?? []}
          grandTotal={data?.paymentSummary.grandTotal ?? ""}
        />
      </div>
    </CheckoutLoginGate>
  );
}
