"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import ContactPageHeader from "./ContactPageHeader";
import PaymentFailedBanner from "./PaymentFailedBanner";
import ContactDetailsForm from "./ContactDetailsForm";
import AlternateCoordinatorSection from "./AlternateCoordinatorSection";
import BookingNotesSection from "./BookingNotesSection";
import EventVenueSection from "./EventVenueSection";
import EventTimingSection from "./EventTimingSection";
import GstinToggleSection from "./GstinToggleSection";
import PaymentSummary from "@/features/customer-booking/components/PaymentSummary";
import PaymentScheduleDialog from "@/features/customer-booking/components/PaymentScheduleDialog";
import { useBookingSummaryData } from "@/features/customer-booking/hooks/useBookingSummaryData";
import { useCheckoutStepGuard } from "@/features/customer-checkout/hooks/useCheckoutStepGuard";
import CheckoutLoginGate from "@/features/customer-checkout/components/CheckoutLoginGate";
import { confirmFreeCheckout, createTokenPayment } from "@/lib/customerPaymentApi";
import { loadCashfree } from "@/lib/cashfree";
import { clearCheckoutSessionId } from "@/lib/checkoutSession";
import { ApiError } from "@/lib/apiClient";

export default function ContactPage() {
  const router = useRouter();
  const { data, loading, error, refresh, applyCoupon, couponLoading, couponFeedback } = useBookingSummaryData();
  const { redirecting } = useCheckoutStepGuard(data, loading, error);
  const [confirming, setConfirming] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [isScheduleOpen, setIsScheduleOpen] = useState(false);

  // Sent back here by /payment/return when a payment was cancelled or failed.
  // Show the notice once, then drop the flag from the URL so a refresh or a
  // share doesn't bring it back.
  const searchParams = useSearchParams();
  const [paymentFailed, setPaymentFailed] = useState(searchParams.get("paymentFailed") === "1");
  useEffect(() => {
    if (searchParams.get("paymentFailed") !== "1") return;
    const params = new URLSearchParams(window.location.search);
    params.delete("paymentFailed");
    const query = params.toString();
    window.history.replaceState(null, "", query ? `${window.location.pathname}?${query}` : window.location.pathname);
  }, [searchParams]);

  // Real, in-app Cashfree payment (pay-integrate.txt, 2026-08-27) — the
  // customer is redirected to Cashfree's hosted page to actually pay, then
  // back to /payment/return, which polls status and hands off to
  // /booking-success once the real Booking(s) exist. A genuinely Free
  // (zero-token) package skips Cashfree entirely via confirm-free, since
  // there's nothing to pay — see getBookingSummaryData.ts's isFreeCheckout.
  // (confirm-offline still exists on the backend and works exactly as
  // before, but this flow no longer calls it — see PaymentSummary usages
  // elsewhere if that path is ever wanted again.)
  async function handleContinue() {
    if (!data?.sessionId) return;

    if (!data.paymentSummary.isFreeCheckout && !data.paymentSummary.tokenConfigured) {
      // Belt-and-suspenders — ctaDisabled below should already prevent this
      // click, but pay-integrate.txt is explicit this call should never be
      // attempted when there's no known amount to charge (a null
      // tokenAmountTotal 400s on the backend rather than being silently
      // safe to call).
      setConfirmError(
        "Token amount is unavailable — one or more vendors haven't configured an advance/token yet. Edit a line in Review to refresh the quote, or contact support."
      );
      return;
    }

    setConfirming(true);
    setConfirmError(null);
    try {
      if (data.paymentSummary.isFreeCheckout) {
        const result = await confirmFreeCheckout(data.sessionId);
        clearCheckoutSessionId();
        router.push(`/booking-success?bookingIds=${result.bookingIds.join(",")}`);
        return;
      }

      const result = await createTokenPayment(data.sessionId);
      const cashfree = await loadCashfree();
      // Navigates the browser away to Cashfree's own hosted page entirely —
      // nothing after this line runs; the redirect back to /payment/return
      // is what resumes the flow.
      await cashfree.checkout({ paymentSessionId: result.paymentSessionId, redirectTarget: "_self" });
    } catch (err) {
      setConfirmError(err instanceof ApiError ? err.message : "Couldn't start payment. Please try again.");
      setConfirming(false);
    }
  }

  if (redirecting) {
    return (
      <div className="mx-auto w-full max-w-[1320px] px-4 pt-8 pb-16 text-center sm:px-6 lg:px-16">
        <p className="mt-10 font-figtree text-[14px] text-[#71717B]">Redirecting…</p>
      </div>
    );
  }

  return (
    <CheckoutLoginGate>
      {/* The checkout layout's background is off-white; this page wants pure
          white edge to edge, so the box-shadow/clip-path pair extends white
          past this max-width container to the full viewport width. */}
      <div className="mx-auto w-full max-w-[1320px] bg-white px-4 pt-8 pb-16 shadow-[0_0_0_100vmax_white] [clip-path:inset(0_-100vmax)] sm:px-6 lg:px-16">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
          <div className="flex w-full flex-col gap-6 lg:flex-1">
            {paymentFailed && <PaymentFailedBanner onDismiss={() => setPaymentFailed(false)} />}

            <ContactPageHeader />

            {/* readyForPayment being false already bounces this page back to
                Review via useCheckoutStepGuard above, so canContinue can
                still be false here for two reasons: unmet contact.valid, or
                a line missing eventType/date/location that predates this
                step (nothing on Review edits that — see lineErrors' doc
                comment in customer-booking/types.ts). */}
            {!loading && !error && data && !data.canContinue && data.contact.errors.length > 0 && (
              <div className="rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] px-5 py-4 font-figtree text-[13px] text-[#92400E]">
                Can&apos;t continue yet — {data.contact.errors.join(", ")}.
              </div>
            )}

            {!loading && !error && data && (data.lineErrors?.length ?? 0) > 0 && (
              <div className="flex flex-col gap-1 rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] px-5 py-4 font-figtree text-[13px] text-[#92400E]">
                <span>Can&apos;t continue yet — some packages are missing details:</span>
                <ul className="list-disc pl-5">
                  {data.lineErrors.map((message) => (
                    <li key={message}>{message}</li>
                  ))}
                </ul>
              </div>
            )}

            <ContactDetailsForm
              sessionId={data?.sessionId ?? ""}
              initialName={data?.contact.name ?? ""}
              initialPhone={data?.contact.phone ?? ""}
              initialEmail={data?.contact.email ?? ""}
              phoneVerified={data?.contact.phoneVerified ?? false}
              onSaved={refresh}
            />
            <EventVenueSection
              packageIds={Array.from(new Set(data?.vendorGroups.flatMap((group) => group.services.map((service) => service.packageId)).filter(Boolean) ?? []))}
            />
            <EventTimingSection
              sessionId={data?.sessionId ?? ""}
              initialStartTime={data?.eventTiming.startTime ?? ""}
              initialEndTime={data?.eventTiming.endTime ?? ""}
              eventDateIso={data?.eventDateIso ?? null}
              onSaved={refresh}
            />
            <AlternateCoordinatorSection
              sessionId={data?.sessionId ?? ""}
              initialName={data?.alternateCoordinator.name ?? ""}
              initialPhone={data?.alternateCoordinator.phone ?? ""}
              onSaved={refresh}
            />
            <BookingNotesSection
              sessionId={data?.sessionId ?? ""}
              initialNote={data?.bookingNote ?? ""}
              onSaved={refresh}
            />
            <GstinToggleSection
              sessionId={data?.sessionId ?? ""}
              initialBusinessName={data?.gstin.businessName ?? ""}
              initialGstin={data?.gstin.number ?? ""}
              onSaved={refresh}
            />
          </div>

          <div className="w-full lg:w-[424px] lg:shrink-0">
            {loading && (
              <p className="text-center font-figtree text-[13px] text-[#71717B]">Loading summary…</p>
            )}
            {!loading && error && (
              <p className="text-center font-figtree text-[13px] text-[#B91C1C]">{error}</p>
            )}
            {!loading && !error && data && (
              <>
                <PaymentSummary
                  vendorCount={data.paymentSummary.vendorCount}
                  packageCount={data.paymentSummary.packageCount}
                  rows={data.paymentSummary.rows}
                  grandTotal={data.paymentSummary.grandTotal}
                  tokenAmount={data.paymentSummary.tokenAmount}
                  remainingAmount={data.paymentSummary.remainingAmount}
                  payInFull={data.paymentSummary.payInFull}
                  cancellationNote={data.paymentSummary.cancellationNote}
                  ctaLabel={
                    confirming
                      ? "Redirecting to payment…"
                      : data.paymentSummary.isFreeCheckout
                        ? "Confirm Booking"
                        : !data.paymentSummary.tokenConfigured
                          ? "Payment not set up yet"
                          : "Continue to Payment"
                  }
                  onCtaClick={handleContinue}
                  ctaLoading={confirming}
                  ctaDisabled={
                    data.vendorGroups.length === 0 ||
                    !data.canContinue ||
                    (!data.paymentSummary.isFreeCheckout && !data.paymentSummary.tokenConfigured)
                  }
                  onApplyCoupon={applyCoupon}
                  couponLoading={couponLoading}
                  couponFeedback={couponFeedback}
                  appliedCouponCode={data.paymentSummary.appliedCouponCode}
                  isFreeCheckout={data.paymentSummary.isFreeCheckout}
                  onViewSchedule={() => setIsScheduleOpen(true)}
                />
                {confirmError && (
                  <p className="mt-3 text-center font-figtree text-[13px] text-[#B91C1C]">{confirmError}</p>
                )}
              </>
            )}
          </div>
        </div>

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
