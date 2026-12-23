import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export type UpcomingEventListItemProps = {
  image: string;
  title: string;
  description: string;
  /** Omit when there's no real stat to back it (e.g. a calendar festival with no known vendor services) — never a fabricated price. */
  priceLabel?: string;
  /** Where "Explore Packages" goes — the package listing page, with this event forwarded as a real search term (`q`). */
  href: string;
};

export default function UpcomingEventListItem({
  image,
  title,
  description,
  priceLabel,
  href,
}: UpcomingEventListItemProps) {
  return (
    <>
    {/* Phone card — Figma 3641:63193 */}
    <div className="flex w-full flex-col gap-3 overflow-hidden rounded-2xl border border-[#F4F4F5] bg-white p-3 md:hidden">
      <div className="flex items-start gap-3">
        <div className="relative size-[72px] shrink-0 overflow-hidden rounded-xl">
          <Image src={image} alt={title} fill className="object-cover" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h3 className="font-figtree text-[14px] leading-5 text-[#030303]">{title}</h3>
          <p className="line-clamp-3 font-figtree text-[12px] leading-[18px] text-[#71717B]">{description}</p>
        </div>
      </div>
      <div className="flex items-center justify-between gap-2 border-t border-[#F4F4F5] pt-2.5">
        {priceLabel ? (
          <div className="flex flex-col whitespace-nowrap">
            <span className="font-figtree text-[12px] leading-[18px] text-[#71717B]">Starting packages from</span>
            <span className="font-figtree text-[16px] leading-6 font-semibold text-[#030303]">{priceLabel}</span>
          </div>
        ) : (
          <span />
        )}
        <Link href={href} className="flex items-center gap-1 font-figtree text-[14px] leading-5 font-semibold whitespace-nowrap text-[#D92640]">
          Explore Packages
          <ArrowRight size={16} />
        </Link>
      </div>
    </div>

    <div className="hidden w-full items-center justify-between gap-4 md:flex rounded-[20px] border border-[#F1F1F1] py-4 pr-5 pl-4">
      <div className="flex min-w-0 items-center gap-4">
        <div className="relative h-[72px] w-[72px] shrink-0 overflow-hidden rounded-[12px]">
          <Image src={image} alt={title} fill className="object-cover" />
        </div>

        <div className="flex min-w-0 flex-col gap-1">
          <h3 className="font-figtree text-[16px] font-bold text-brand-950">
            {title}
          </h3>
          <p className="truncate font-figtree text-[14px] font-normal text-body-secondary">
            {description}
          </p>
          {priceLabel && (
            <p className="font-figtree text-[16px] font-semibold leading-[20px] tracking-[-0.01em] text-black">
              {priceLabel}
            </p>
          )}
        </div>
      </div>

      <Link
        href={href}
        className="flex shrink-0 items-center gap-2 font-figtree text-[14px] font-semibold text-brand-primary"
      >
        Explore Packages
        <ArrowRight size={16} />
      </Link>
    </div>
    </>
  );
}
