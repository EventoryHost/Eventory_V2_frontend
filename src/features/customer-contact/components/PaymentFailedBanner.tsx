"use client";

/**
 * Shown above the Contact step when the customer comes back from Cashfree
 * without a completed payment (cancelled, failed or expired). The booking
 * session is still saved, so the message says so and points at the payment
 * button to try again.
 */
export default function PaymentFailedBanner({ onDismiss }: { onDismiss: () => void }) {
  return (
    <div role="alert" className="rounded-2xl border border-[#C81E0D] bg-[#FFF2F1] px-6 py-5 max-lg:rounded-none max-lg:border-0 max-lg:p-3">
      <div className="flex flex-col gap-2 py-1 max-lg:gap-1">
        <div className="flex items-start justify-between max-lg:justify-start">
          <div className="flex items-start gap-2.5 sm:items-center">
            {/* eslint-disable-next-line @next/next/no-img-element -- static svg from Figma */}
            <img src="/images/customer/contact/alert-info.svg" alt="" width={24} height={24} className="size-6 shrink-0 max-lg:size-[18px]" />
            <p className="font-figtree text-[24px] leading-8 font-semibold tracking-[-0.48px] text-[#B91D34] max-lg:text-[14px] max-lg:leading-5 max-lg:tracking-normal">
              Your payment didn&apos;t go through
            </p>
          </div>
          <button type="button" aria-label="Dismiss" onClick={onDismiss} className="shrink-0 transition hover:opacity-70 max-lg:hidden">
            {/* eslint-disable-next-line @next/next/no-img-element -- static svg from Figma */}
            <img src="/images/customer/contact/close-20.svg" alt="" width={20} height={20} className="size-5" />
          </button>
        </div>
        <p className="pr-6 pl-9 font-figtree text-[16px] leading-6 text-[#C81E0D] max-lg:pr-0 max-lg:pl-7 max-lg:text-[12px] max-lg:leading-[18px]">
          Your payment couldn&apos;t be completed this time. Your booking is still saved, and if any amount was deducted,
          it&apos;ll be refunded automatically.
        </p>
      </div>
    </div>
  );
}
