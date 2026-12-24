"use client";

import { usePathname } from "next/navigation";

const STEPS = [
  { label: "Review", href: "/booking-summary" },
  { label: "Details", href: "/contact" },
  { label: "Payment", href: "/payment/return" },
];

export default function CheckoutStepper() {
  const pathname = usePathname();
  const activeIndex = STEPS.findIndex((step) => step.href === pathname);

  return (
    <>
    {/* Phone (Figma 3642:129709): number circle stacked above the label, 40px connectors at circle height. */}
    <div className="flex w-full items-start justify-center gap-1 bg-white px-6 lg:hidden" aria-label="Checkout steps">
      {STEPS.map((step, i) => {
        const isDone = i <= activeIndex;
        const isCurrent = i === activeIndex;
        return (
          <div key={step.href} className="flex items-start">
            {i > 0 && (
              <div className="flex w-10 flex-col pt-5">
                <div className={`h-px w-full ${isDone ? "bg-[#F0596F]" : "bg-[#E4E4E7]"}`} />
              </div>
            )}
            <div
              className={`flex min-h-11 flex-col items-center justify-center gap-2 py-2.5 ${
                i === 0 ? "pl-4 pr-2" : i === STEPS.length - 1 ? "pl-2 pr-4" : "px-2"
              }`}
            >
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full border font-figtree text-[12px] leading-[18px] font-semibold ${
                  isDone ? "border-[#F0596F] text-[#F0596F]" : "border-[#9F9FA9] text-[#71717B]"
                }`}
              >
                {i + 1}
              </span>
              <span
                className={`font-figtree text-[14px] leading-5 ${
                  isCurrent || isDone ? "font-semibold text-[#030303]" : "font-medium text-[#71717B]"
                }`}
              >
                {step.label}
              </span>
            </div>
          </div>
        );
      })}
    </div>

    <div className="hidden w-full items-center justify-center overflow-x-auto bg-white px-4 py-1 lg:flex">
      <div className="flex items-center gap-2 lg:gap-4">
        {STEPS.map((step, i) => {
          // Linear flow, not tabs: the current step and every step already
          // passed through get the pink circle/line treatment. The heading
          // itself is only pink for the step being worked on right now —
          // once you move past it, its heading turns dark (done), and steps
          // still ahead stay gray.
          const isDone = i <= activeIndex;
          const isCurrent = i === activeIndex;
          return (
            <div
              key={step.href}
              className="flex shrink-0 items-center gap-2 lg:gap-4"
            >
              {i > 0 && (
                <div
                  className={`h-px w-5 shrink-0 lg:w-10 ${
                    isDone ? "bg-[#F0596F]" : "bg-[#E4E4E7]"
                  }`}
                />
              )}

              <div className="flex shrink-0 items-center gap-1.5 lg:gap-2">
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border font-figtree text-[11px] font-semibold leading-[18px] lg:h-6 lg:w-6 lg:text-[12px] ${
                    isDone
                      ? "border-[#F0596F] bg-white text-[#F0596F]"
                      : "border-[#9F9FA9] bg-transparent text-[#71717B]"
                  }`}
                >
                  {i + 1}
                </span>
                <span
                  className={`font-figtree text-[12px] font-semibold whitespace-nowrap lg:text-[14px] lg:leading-[20px] ${
                    isCurrent
                      ? "text-[#F0596F]"
                      : isDone
                        ? "text-[#030303]"
                        : "text-[#71717B]"
                  }`}
                >
                  {step.label}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
    </>
  );
}
