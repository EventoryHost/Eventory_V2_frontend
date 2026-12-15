import Image from "next/image";
import Link from "next/link";
import type { FestiveOffer } from "../types";
import PlaceholderMedia from "./PlaceholderMedia";

// Centred layout, Figma 3641:63863: headline + subline, then the discount,
// a thin divider and the CTA in one row.
export default function FestiveOfferBanner({ offer }: { offer: FestiveOffer }) {
  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-16">
      <div className="relative h-[300px] w-full overflow-hidden rounded-[28px] text-center sm:h-[320px] sm:rounded-[40px]">
        {offer.image ? (
          <Image src={offer.image} alt="" fill sizes="100vw" className="object-cover" />
        ) : (
          <PlaceholderMedia tone="dark" className="absolute inset-0" />
        )}
        <div className="absolute inset-0 bg-black/40" />

        <div className="absolute inset-0 flex flex-col items-center justify-center gap-6 px-6 sm:gap-12">
          <div className="flex flex-col gap-[11px]">
            <h3 className="font-figtree text-[28px] leading-[1.1] font-bold tracking-[-0.56px] text-white sm:text-[48px] sm:tracking-[-0.96px]">
              {offer.title}
            </h3>
            <p className="mx-auto max-w-[300px] font-figtree text-[14px] font-semibold text-white/90 [text-shadow:0px_4px_4px_rgba(0,0,0,0.25)] sm:max-w-none sm:text-[20px]">
              {offer.subtitle}
            </p>
          </div>

          <div className="flex flex-col items-center gap-4 sm:flex-row sm:gap-12">
            <div className="flex flex-col items-center gap-1 text-white sm:w-[153px]">
              <p className="font-figtree text-[24px] leading-8 font-bold sm:text-[32px]">{offer.discountLabel}</p>
              <p className="font-figtree text-[14px] leading-5 font-semibold tracking-[0.14px] uppercase">
                {offer.discountCaption}
              </p>
            </div>
            <span className="hidden h-12 w-px rounded-2xl bg-white sm:block" />
            <Link
              href={offer.ctaHref}
              className="rounded-[34px] bg-white px-8 py-3.5 font-figtree text-[16px] leading-5 font-semibold tracking-[-0.16px] whitespace-nowrap text-black sm:py-[18px]"
            >
              {offer.ctaLabel}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
