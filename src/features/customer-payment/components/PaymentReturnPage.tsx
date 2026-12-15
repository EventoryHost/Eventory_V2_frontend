"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Loader2, XCircle } from "lucide-react";
import { getPaymentStatus, createTokenPayment, type PaymentStatus } from "@/lib/customerPaymentApi";
import { loadCashfree } from "@/lib/cashfree";
import { ApiError } from "@/lib/apiClient";
import CheckoutLoginGate from "@/features/customer-checkout/components/CheckoutLoginGate";

const POLL_INTERVAL_MS = 2000;
const TIMEOUT_MS = 2 * 60 * 1000;
const TERMINAL_STATUSES: PaymentStatus[] = ["PAID", "FAILED", "EXPIRED", "CANCELLED"];

type ViewState =
  | { kind: "missing-id" }
  | { kind: "polling" }
  | { kind: "timed-out"; checkoutSessionId: string }
  | { kind: "terminal-failed"; status: PaymentStatus; reason: string | null; checkoutSessionId: string }
  | { kind: "error"; message: string };

/**
 * Where "Back to your booking" goes. A milestone payment ("Pay advance N" on
 * Booking Details) belongs to an existing booking, so it goes back there; a
 * token payment is still mid-checkout, so it goes back to the summary.
 */
function backHref(milestoneBookingId: string | null) {
  return milestoneBookingId ? `/bookings/${milestoneBookingId}` : "/booking-summary";
}

function PaymentReturnContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const paymentId = searchParams.get("paymentId");

  const [view, setView] = useState<ViewState>(paymentId ? { kind: "polling" } : { kind: "missing-id" });
  const [retrying, setRetrying] = useState(false);
  /** Set once a poll says this was a milestone payment — the booking it pays toward. */
  const [milestoneBookingId, setMilestoneBookingId] = useState<string | null>(null);
  const stopRef = useRef(false);

  useEffect(() => {
    if (!paymentId) return;
    stopRef.current = false;
    const startedAt = Date.now();

    async function poll() {
      if (stopRef.current) return;
      try {
        const result = await getPaymentStatus(paymentId!);
        // A milestone payment pays toward one existing booking (bookingId,
        // its Mongo _id — the booking page resolves either id); a token
        // payment creates bookings (bookingIds).
        // A whole-event "Combined" payment also returns to its Booking Details.
        const milestoneBooking =
          result.paymentType === "Milestone" || result.paymentType === "Combined" ? result.bookingId : null;
        if (milestoneBooking) setMilestoneBookingId(milestoneBooking);

        if (result.paymentStatus === "PAID") {
          stopRef.current = true;
          router.replace(
            milestoneBooking
              ? `/bookings/${milestoneBooking}`
              : `/booking-success?bookingIds=${result.bookingIds.join(",")}`
          );
          return;
        }

        if (TERMINAL_STATUSES.includes(result.paymentStatus)) {
          stopRef.current = true;
          // A token payment that didn't go through (cancelled on Cashfree,
          // failed or expired) goes back to the checkout step it came from,
          // which shows a "your payment didn't go through" notice above the
          // form, rather than a dead-end status screen. A milestone payment
          // has no checkout session to return to, so it keeps its own screen.
          if (!milestoneBooking) {
            router.replace("/contact?paymentFailed=1");
            return;
          }
          setView({
            kind: "terminal-failed",
            status: result.paymentStatus,
            reason: result.failureReason,
            checkoutSessionId: result.checkoutSessionId,
          });
          return;
        }

        // Still PENDING.
        if (Date.now() - startedAt >= TIMEOUT_MS) {
          stopRef.current = true;
          setView({ kind: "timed-out", checkoutSessionId: result.checkoutSessionId });
          return;
        }

        setTimeout(poll, POLL_INTERVAL_MS);
      } catch (err) {
        stopRef.current = true;
        setView({
          kind: "error",
          message: err instanceof ApiError ? err.message : "Couldn't check your payment status. Please try again.",
        });
      }
    }

    void poll();
    return () => {
      stopRef.current = true;
    };
  }, [paymentId, router]);

  const handleRetry = useCallback(async (checkoutSessionId: string) => {
    setRetrying(true);
    try {
      const result = await createTokenPayment(checkoutSessionId);
      const cashfree = await loadCashfree();
      await cashfree.checkout({ paymentSessionId: result.paymentSessionId, redirectTarget: "_self" });
    } catch (err) {
      setRetrying(false);
      setView({
        kind: "error",
        message: err instanceof ApiError ? err.message : "Couldn't start a new payment attempt. Please try again.",
      });
    }
  }, []);

  return (
    <div className="mx-auto flex w-full max-w-[640px] flex-col items-center gap-4 px-4 py-24 text-center sm:px-6">
      {view.kind === "missing-id" && (
        <>
          <XCircle size={40} className="text-[#E7000B]" />
          <p className="font-figtree text-[16px] font-semibold text-[#030303]">
            We couldn&apos;t find a payment to check here.
          </p>
          <Link href={backHref(milestoneBookingId)} className="font-figtree text-[14px] font-semibold text-[#F0596F] underline">
            Back to your booking
          </Link>
        </>
      )}

      {view.kind === "polling" && (
        <>
          <Loader2 size={40} className="animate-spin text-[#F0596F]" />
          <p className="font-figtree text-[16px] font-semibold text-[#030303]">
            Confirming your payment…
          </p>
          <p className="font-figtree text-[14px] text-[#71717B]">
            This usually takes a few seconds. Don&apos;t close this tab.
          </p>
        </>
      )}

      {view.kind === "timed-out" && (
        <>
          <Loader2 size={40} className="text-[#71717B]" />
          <p className="font-figtree text-[16px] font-semibold text-[#030303]">
            Still processing.
          </p>
          <p className="font-figtree text-[14px] text-[#71717B]">
            Your payment is taking longer than expected to confirm. Check your bookings again in a
            few minutes — you&apos;ll see it there once it clears.
          </p>
          <Link href={backHref(milestoneBookingId)} className="font-figtree text-[14px] font-semibold text-[#F0596F] underline">
            Back to your booking
          </Link>
        </>
      )}

      {view.kind === "terminal-failed" && (
        <>
          <XCircle size={40} className="text-[#E7000B]" />
          <p className="font-figtree text-[16px] font-semibold text-[#030303]">
            {view.status === "FAILED" ? "Payment failed" : `Payment ${view.status.toLowerCase()}`}
          </p>
          {view.reason && (
            <p className="font-figtree text-[14px] text-[#71717B]">{view.reason}</p>
          )}
          {/* A token retry restarts the checkout session's payment; a milestone
              has no session, so it's paid again from its booking page. */}
          {milestoneBookingId ? (
            <Link
              href={backHref(milestoneBookingId)}
              className="mt-2 flex h-11 items-center justify-center rounded-full bg-[#F0596F] px-6 font-figtree text-[14px] font-semibold text-white"
            >
              Try again from your booking
            </Link>
          ) : (
            <button
              type="button"
              disabled={retrying}
              onClick={() => handleRetry(view.checkoutSessionId)}
              className="mt-2 flex h-11 items-center justify-center rounded-full bg-[#F0596F] px-6 font-figtree text-[14px] font-semibold text-white disabled:opacity-60"
            >
              {retrying ? "Starting…" : "Try again"}
            </button>
          )}
          {!milestoneBookingId && (
            <Link href={backHref(milestoneBookingId)} className="font-figtree text-[13px] font-medium text-[#71717B] underline">
              Back to your booking
            </Link>
          )}
        </>
      )}

      {view.kind === "error" && (
        <>
          <XCircle size={40} className="text-[#E7000B]" />
          <p className="font-figtree text-[16px] font-semibold text-[#030303]">{view.message}</p>
          <Link href={backHref(milestoneBookingId)} className="font-figtree text-[14px] font-semibold text-[#F0596F] underline">
            Back to your booking
          </Link>
        </>
      )}
    </div>
  );
}

export default function PaymentReturnPage() {
  return (
    <CheckoutLoginGate>
      <PaymentReturnContent />
    </CheckoutLoginGate>
  );
}
