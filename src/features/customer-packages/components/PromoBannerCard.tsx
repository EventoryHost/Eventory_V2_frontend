import Image from "next/image";
import Link from "next/link";
import { Calendar, Users } from "lucide-react";
import type { PromoBanner } from "../types";
import PlaceholderMedia from "./PlaceholderMedia";

export default function PromoBannerCard({ banner, seed = 0 }: { banner: PromoBanner; seed?: number }) {
  const plainTitle = banner.title.replace(/\n/g, " ");
  return (
    <div className="relative h-[200px] w-[calc(100vw-32px)] shrink-0 snap-start overflow-hidden rounded-2xl sm:h-[206.75px] sm:w-[424.808px] sm:snap-align-none">
      {banner.image ? (
        <Image
          src={banner.image}
          alt={plainTitle}
          fill
          sizes="(min-width: 640px) 420px, 100vw"
          className="object-cover"
        />
      ) : (
        <PlaceholderMedia seed={seed} tone="dark" className="absolute inset-0" />
      )}
      {/* Phone: maroon scrim from the left, like the events page banners (Figma 3641:63417). */}
      <div className="absolute inset-0 bg-gradient-to-l from-[rgba(61,5,13,0.05)] via-[45%] via-[rgba(61,5,13,0.35)] to-[rgba(61,5,13,0.92)] sm:hidden" />
      <div className="absolute inset-0 hidden bg-gradient-to-t from-black/70 via-black/10 to-transparent sm:block" />

      {/* Phone layout */}
      <div className="absolute inset-0 flex flex-col justify-center gap-4 px-3 pt-6 pb-3 sm:hidden">
        <div className="flex flex-col text-white">
          <h3 className="font-figtree text-[20px] leading-7 font-semibold">{plainTitle}</h3>
          <p className="font-figtree text-[14px] leading-5">{banner.subtitle}</p>
        </div>
        {(banner.date || banner.peopleBooked) && (
          <div className="flex items-center gap-4 font-figtree text-[14px] leading-[18px] tracking-[-0.14px] text-white">
            {banner.date && (
              <span className="flex items-center gap-1.5">
                <Calendar size={16} aria-hidden />
                {banner.date}
              </span>
            )}
            {banner.peopleBooked && (
              <span className="flex items-center gap-1.5">
                <Users size={16} aria-hidden />
                {banner.peopleBooked}
              </span>
            )}
          </div>
        )}
        <Link
          href={banner.ctaHref}
          className="w-fit rounded-xl bg-white px-3 py-2 font-figtree text-[14px] leading-5 font-medium text-brand-primary"
        >
          {banner.ctaLabel}
        </Link>
      </div>

      <div className="absolute inset-0 hidden flex-col justify-between p-6 sm:flex">
        <div>
          <h3 className="font-figtree text-[22px] font-bold leading-[1.25] whitespace-pre-line text-white">
            {banner.title}
          </h3>
          <p className="mt-2 max-w-[260px] font-figtree text-[13px] font-medium leading-snug text-white/85">
            {banner.subtitle}
          </p>
        </div>

        <Link
          href={banner.ctaHref}
          className="w-fit rounded-full bg-white px-4 py-2 font-figtree text-[12px] font-bold uppercase tracking-wide text-brand-primary"
        >
          {banner.ctaLabel}
        </Link>
      </div>
    </div>
  );
}
