import Image from "next/image";
import Link from "next/link";
import type { PackageCategoryItem } from "../types";
import { formatStartingPrice } from "../utils/formatPrice";
import PlaceholderMedia from "./PlaceholderMedia";

export default function PackagePromoCard({
  item,
  seed = 0,
  variant = "default",
}: {
  item: PackageCategoryItem;
  seed?: number;
  /** "campaign" = shown over the Magical Moments blue background: shadow instead of border. */
  variant?: "default" | "campaign";
}) {
  return (
    <Link
      href={item.href}
      // Phone (Figma 3641:63818): portrait photo filling the card, white label bar
      // overlaid along the bottom. From sm up it is the stacked photo-over-text card.
      className={`relative aspect-[313/377] w-[80vw] shrink-0 snap-start overflow-hidden rounded-[20px] bg-white sm:aspect-auto sm:w-[260px] sm:rounded-2xl md:w-[290px] ${
        variant === "campaign" ? "shadow-lg" : "border border-[#E4E4E7] sm:border-black/5"
      }`}
    >
      <div className="absolute inset-0 sm:relative sm:inset-auto sm:aspect-[4/3] sm:w-full">
        {item.image ? (
          <Image
            src={item.image}
            alt={item.title}
            fill
            sizes="(min-width: 768px) 290px, (min-width: 640px) 260px, 72vw"
            className="object-cover"
          />
        ) : (
          <PlaceholderMedia seed={seed} label={item.title} className="absolute inset-0" />
        )}
      </div>
      <div className="absolute inset-x-0 bottom-0 flex flex-col gap-1 bg-white px-4 py-3 sm:static sm:p-4">
        <p className="font-figtree text-[16px] font-semibold tracking-[-0.32px] text-[#030303] sm:font-bold sm:tracking-normal sm:text-brand-950">
          {item.title}
        </p>
        {item.priceFrom !== undefined && (
          <p className="font-figtree text-[14px] leading-5 text-[#B91D34] sm:text-[13px] sm:leading-normal sm:font-medium sm:text-brand-primary">
            {formatStartingPrice(item.priceFrom)}
          </p>
        )}
      </div>
    </Link>
  );
}
