"use client";

import Image from "next/image";
import Link from "next/link";
import { Bookmark, Calendar, Map, Pencil, Share2, Star } from "lucide-react";
import { formatEventTags, type WishlistCardItem } from "../utils/wishlistCards";

/**
 * One saved item in the wishlist drill-down (node 1541:6257).
 *
 * The compare checkbox sits on the image, the Wishlist/Share actions top
 * right, and the note panel runs the full width below — all three are on the
 * package card in the design. A saved vendor reuses the same card without the
 * price block (vendors have no package price to show).
 *
 * The card holds its own buttons, so the image and the title link to the
 * package rather than the whole card being wrapped in an anchor.
 */
export default function WishlistItemCard({
  item,
  isSelected,
  onToggleSelect,
  onRemove,
  onShare,
  isShared,
  layout = "list",
}: {
  item: WishlistCardItem;
  /** Omitted when the card can't join a comparison (saved vendors). */
  isSelected?: boolean;
  onToggleSelect?: (packageId: string) => void;
  onRemove: (itemId: string) => void;
  onShare: (item: WishlistCardItem) => void;
  /** True right after Share copied this card's link, for the transient label. */
  isShared?: boolean;
  /** "grid" is the vertical tile (Figma 4452:118413); "list" the wide row (4452:118892). */
  layout?: "list" | "grid";
}) {
  const image = item.image ? (
    <Image src={item.image} alt={item.title} fill sizes="150px" className="object-cover" />
  ) : null;

  if (layout === "grid" && item.vendor) {
    const v = item.vendor;
    const shown = v.locations.slice(0, 3).join(", ");
    const extra = v.locations.length - 3;
    return (
      <article className="relative flex flex-col overflow-hidden rounded-[20px] border border-[#E4E4E7] bg-white">
        <div className="relative h-[100px] w-full shrink-0 overflow-hidden bg-gradient-to-br from-[#fdeef0] to-[#ffe5e9]">
          {v.coverImage && <Image src={v.coverImage} alt="" fill sizes="320px" className="object-cover" />}
          <button
            type="button"
            onClick={() => onRemove(item.itemId)}
            aria-label="Remove from wishlist"
            className="absolute right-4 top-4 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/10 shadow-[0_0_8.2px_rgba(0,0,0,0.15)] backdrop-blur-[5.6px] transition-colors hover:bg-white/30"
          >
            <Bookmark className="h-5 w-5 fill-white text-white" strokeWidth={1.6} />
          </button>
        </div>

        <div className="absolute left-[15px] top-[69px] z-10 h-[84px] w-[84px] overflow-hidden rounded-full border-2 border-white bg-white">
          <Image src={item.image || item.categoryIcon || "/images/customer/packages-pics.png"} alt="" fill sizes="84px" className="object-cover" />
        </div>

        <div className="flex flex-col gap-3 px-[15px] pb-4 pt-[61px]">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-1.5">
              <p className="truncate text-[16px] font-semibold leading-6 text-[#030303]">{item.title}</p>
              {v.isVerified && (
                <Image src="/images/customer/vendors/verified-badge.svg" alt="Verified vendor" width={18} height={18} className="h-[18px] w-[18px] shrink-0" />
              )}
            </div>
            {item.reviewCount > 0 && (
              <div className="flex items-center gap-1.5">
                <Star className="h-4 w-4 shrink-0 fill-[#EA1D3B] text-[#EA1D3B]" />
                <p className="text-[12px] font-medium leading-[18px] text-[#3F3F47]">
                  {item.rating.toFixed(1)}{" "}
                  <span className="text-[#71717B]">
                    ({item.reviewCount} {item.reviewCount === 1 ? "Review" : "Reviews"})
                  </span>
                </p>
              </div>
            )}
          </div>

          <div className="h-px w-full bg-[#E4E4E7]" />

          <div className="flex items-center justify-between gap-2">
            <div className="flex shrink-0 items-center gap-4">
              {v.bookings && (
                <div className="flex flex-col">
                  <span className="text-[14px] font-bold leading-5 text-[#030303]">{v.bookings}</span>
                  <span className="text-[11px] font-medium leading-4 text-[#71717B]">Bookings</span>
                </div>
              )}
              {v.wishlisted && (
                <div className="flex flex-col">
                  <span className="text-[14px] font-bold leading-5 text-[#030303]">{v.wishlisted}</span>
                  <span className="text-[11px] font-medium leading-4 text-[#71717B]">Wishlisted</span>
                </div>
              )}
            </div>
            <span
              className="flex shrink-0 items-center gap-2 rounded-[52px] py-0.5 pl-1 pr-2"
              style={{ background: `linear-gradient(to right, #ffffff, ${item.categoryGradientFrom ?? "#FFE5E9"} 80%)` }}
            >
              {item.categoryIcon && <Image src={item.categoryIcon} alt="" width={16} height={16} className="h-4 w-4 object-contain" />}
              <span className="whitespace-nowrap text-[11px] font-bold leading-4 text-[#3C060D]">{item.categoryLabel.toUpperCase()}</span>
            </span>
          </div>
        </div>

        {shown && (
          <div className="flex items-center gap-2 border-t border-[#E4E4E7] px-4 py-2">
            <Map className="h-4 w-4 shrink-0 text-[#B4112A]" />
            <p className="truncate text-[14px] font-medium leading-5 text-[#3F3F47]">
              {shown}
              {extra > 0 && <span className="font-bold text-[#030303]">, {extra}+</span>}
            </p>
          </div>
        )}

        <div className="mx-[15px] mb-[15px] mt-auto flex flex-col gap-1 rounded-2xl border border-[#DBEAFE] bg-[#EFF6FF] px-4 py-3">
          <div className="flex items-center gap-2">
            <Pencil className="h-3.5 w-3.5 text-[#2B7FFF]" />
            <p className="text-[11px] font-semibold leading-4 text-[#2B7FFF]">YOUR NOTES</p>
          </div>
          {item.note && <p className="text-[12px] leading-[18px] text-[#030303]">{item.note}</p>}
        </div>
      </article>
    );
  }

  if (layout === "grid") {
    const titleText = item.variantLabel ? `${item.title} - ${item.variantLabel}` : item.title;
    return (
      <article className="flex flex-col overflow-hidden rounded-[20px] border border-[#F4F4F5] bg-white">
        <div className="relative m-[15px] mb-0 h-[150px] shrink-0 overflow-hidden rounded-xl bg-[#F4F4F5]">
          {item.href ? (
            <Link href={item.href} className="absolute inset-0" aria-label={item.title}>
              {item.image && <Image src={item.image} alt={item.title} fill sizes="320px" className="object-cover" />}
            </Link>
          ) : (
            item.image && <Image src={item.image} alt={item.title} fill sizes="320px" className="object-cover" />
          )}

          <button
            type="button"
            onClick={() => onRemove(item.itemId)}
            aria-label="Remove from wishlist"
            className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/10 backdrop-blur-[5.6px] transition-colors hover:bg-black/20"
          >
            <Bookmark className="h-4 w-4 fill-white text-white" />
          </button>
        </div>

        <div className="flex flex-col gap-[19px] px-[15px] pt-4">
          <div className="flex min-w-0 items-center gap-3">
            <span
              className="flex h-6 shrink-0 items-center justify-center gap-2 rounded-[52px] py-1 pl-1 pr-3"
              style={{ background: `linear-gradient(to right, #ffffff, ${item.categoryGradientFrom ?? "#FFE5E9"} 80%)` }}
            >
              {item.categoryIcon && (
                <Image src={item.categoryIcon} alt="" width={16} height={16} className="h-4 w-4 object-contain" />
              )}
              <span className="whitespace-nowrap text-[12px] font-bold leading-[18px] tracking-[-0.01em] text-[#3C060D]">
                {item.categoryLabel.toUpperCase()}
              </span>
            </span>
            {item.eventTags.length > 0 && (
              <>
                <span aria-hidden className="h-3 w-px shrink-0 bg-black/10" />
                <p className="min-w-0 flex-1 truncate text-[14px] font-medium leading-[18px] tracking-[-0.01em] text-[#B4112A]">
                  {formatEventTags(item.eventTags, item.moreEventTagsCount)}
                </p>
              </>
            )}
          </div>

          <div className="flex flex-col gap-3">
            {item.href ? (
              <Link href={item.href} className="text-[16px] font-semibold leading-[22px] tracking-[-0.01em] text-[#1A1A1A] hover:underline">
                {titleText}
              </Link>
            ) : (
              <p className="text-[16px] font-semibold leading-[22px] tracking-[-0.01em] text-[#1A1A1A]">{titleText}</p>
            )}
            {item.reviewCount > 0 && (
              <div className="flex items-center gap-1.5">
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#EA1D3B]">
                  <Star className="h-2.5 w-2.5 fill-white text-white" />
                </span>
                <p className="text-[14px] tracking-[-0.01em]">
                  <span className="font-semibold leading-5 text-[#1A1A1A]">{item.rating} </span>
                  <span className="leading-5 text-[#666]">from {item.reviewCount} reviews</span>
                </p>
              </div>
            )}
          </div>

          {item.price && (
            <>
              <div className="h-px w-full bg-[#F0F0F0]" />
              <div className="flex flex-col gap-1">
                <p className="text-[11px] leading-[14px] text-[#9F9FA9]">STARTING FROM</p>
                <p className="whitespace-nowrap font-bold tracking-[-0.012em] text-black">
                  <span className="text-[20px] leading-6">{item.price}</span>
                  <span className="text-[14px] leading-6">/event</span>
                </p>
                {item.priceChanged && (
                  <p className="text-[11px] leading-[14px] text-[#C81E0D]">Price changed since you saved it</p>
                )}
              </div>
            </>
          )}
        </div>

        {item.locationSummary && (
          <div className="mt-3 flex items-center gap-2 border-t border-[#F0F0F0] px-4 py-1.5">
            <Map className="h-4 w-4 shrink-0 text-[#790B1A]" />
            <p className="truncate text-[14px] font-medium leading-5 text-[#790B1A]">Available in {item.locationSummary}</p>
          </div>
        )}

        <div className="mx-[15px] mb-[15px] mt-3 flex flex-col gap-1 rounded-2xl border border-[#DBEAFE] bg-[#EFF6FF] px-4 py-3">
          <div className="flex items-center gap-2">
            <Pencil className="h-3.5 w-3.5 text-[#2B7FFF]" />
            <p className="text-[11px] font-semibold leading-4 text-[#2B7FFF]">YOUR NOTES</p>
          </div>
          {item.note && <p className="text-[12px] leading-[18px] text-[#030303]">{item.note}</p>}
        </div>
      </article>
    );
  }

  if (item.vendor) {
    const v = item.vendor;
    const shown = v.locations.slice(0, 3).join(", ");
    const extra = v.locations.length - 3;
    const stats = [
      { Icon: Calendar, value: v.bookings, label: "Bookings" },
      { Icon: Bookmark, value: v.wishlisted, label: "Wishlisted" },
    ].filter((stat) => stat.value);
    return (
      <article className="overflow-hidden rounded-[20px] border border-[#E4E4E7] bg-white">
        <div className="flex flex-col gap-4 px-[19px] pt-[19px] sm:flex-row sm:gap-5">
          <div className="relative h-[84px] w-[84px] shrink-0 overflow-hidden rounded-full bg-[#F4F4F5]">
            <Image src={item.image || item.categoryIcon || "/images/customer/packages-pics.png"} alt="" fill sizes="84px" className="object-cover" />
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex items-start justify-between gap-4">
              <div className="flex min-w-0 flex-col gap-1">
                <div className="flex items-center gap-1.5">
                  <p className="truncate text-[16px] font-semibold leading-6 text-[#030303]">{item.title}</p>
                  {v.isVerified && (
                    <Image src="/images/customer/vendors/verified-badge.svg" alt="Verified vendor" width={18} height={18} className="h-[18px] w-[18px] shrink-0" />
                  )}
                </div>
                {item.reviewCount > 0 && (
                  <div className="flex items-center gap-1.5">
                    <Star className="h-4 w-4 shrink-0 fill-[#EA1D3B] text-[#EA1D3B]" />
                    <p className="text-[12px] font-medium leading-[18px] text-[#3F3F47]">
                      {item.rating.toFixed(1)}{" "}
                      <span className="text-[#71717B]">
                        ({item.reviewCount} {item.reviewCount === 1 ? "Review" : "Reviews"})
                      </span>
                    </p>
                  </div>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <button type="button" onClick={() => onRemove(item.itemId)} className="flex h-4 items-center gap-1.5 text-[12px] font-medium leading-[18px] text-[#3F3F47] transition-colors hover:text-brand-primary">
                  <Bookmark className="h-4 w-4 fill-current" />
                  Wishlist
                </button>
                <span aria-hidden className="h-3 w-px bg-black/10" />
                <button type="button" onClick={() => onShare(item)} className="flex h-4 items-center gap-1.5 text-[12px] font-medium leading-[18px] text-[#3F3F47] transition-colors hover:text-brand-primary">
                  <Share2 className="h-4 w-4" />
                  {isShared ? "Link copied" : "Share"}
                </button>
              </div>
            </div>
            {v.description && (
              <p className="mt-1 line-clamp-2 max-w-[532px] text-[12px] font-medium leading-[18px] text-[#3F3F47]">{v.description}</p>
            )}
          </div>
        </div>

        <div className="mx-[15px] mt-4 h-px bg-[#E4E4E7]" />

        <div className="flex flex-wrap items-center justify-between gap-4 px-[15px] py-4">
          <div className="flex flex-wrap items-center gap-8">
            {stats.map(({ Icon, value, label }) => (
              <div key={label} className="flex items-center gap-3">
                <span className="flex items-center rounded-full border border-[#E4E4E7] bg-[#F4F4F5] p-[7px]">
                  <Icon className="h-5 w-5 text-[#27272A]" />
                </span>
                <div className="flex flex-col">
                  <span className="text-[16px] font-bold leading-6 text-[#030303]">{value}</span>
                  <span className="text-[11px] font-medium leading-4 text-[#71717B]">{label}</span>
                </div>
              </div>
            ))}
          </div>
          <span
            className="flex shrink-0 items-center gap-2 rounded-[52px] py-0.5 pl-1 pr-2"
            style={{ background: `linear-gradient(to right, #ffffff, ${item.categoryGradientFrom ?? "#FFE5E9"} 80%)` }}
          >
            {item.categoryIcon && <Image src={item.categoryIcon} alt="" width={16} height={16} className="h-4 w-4 object-contain" />}
            <span className="whitespace-nowrap text-[11px] font-bold leading-4 text-[#3C060D]">{item.categoryLabel.toUpperCase()}</span>
          </span>
        </div>

        {shown && (
          <div className="flex items-center gap-2 border-t border-[#E4E4E7] px-4 py-2">
            <Map className="h-4 w-4 shrink-0 text-[#B4112A]" />
            <p className="truncate text-[14px] font-medium leading-5 text-[#3F3F47]">
              {shown}
              {extra > 0 && <span className="font-bold text-[#030303]">, {extra}+</span>}
            </p>
          </div>
        )}

        <div className="mx-[19px] mb-[19px] mt-4 flex flex-col gap-1 rounded-xl border border-[#DBEAFE] bg-[#EFF6FF] px-4 py-3">
          <div className="flex items-center gap-2">
            <Pencil className="h-3.5 w-3.5 text-[#2B7FFF]" />
            <p className="text-[11px] font-semibold leading-4 text-[#2B7FFF]">YOUR NOTES</p>
          </div>
          {item.note && <p className="text-[12px] leading-[18px] text-[#030303]">{item.note}</p>}
        </div>
      </article>
    );
  }

  return (
    <article className="overflow-hidden rounded-[20px] border border-[#E4E4E7] bg-white">
      <div className="flex flex-col gap-4 px-[19px] pt-[19px] sm:flex-row sm:gap-5">
        <div className="relative h-[150px] w-full shrink-0 overflow-hidden rounded-xl bg-[#F4F4F5] sm:w-[150px]">
          {item.href ? (
            <Link href={item.href} className="absolute inset-0" aria-label={item.title}>
              {image}
            </Link>
          ) : (
            image
          )}
        </div>

        {/* Matches the image's height so the location strip lands on its bottom
            edge, as in the node — min, not fixed, so a long title can't spill. */}
        <div className="flex min-w-0 flex-1 flex-col gap-4 sm:min-h-[150px]">
          <div className="flex min-w-0 items-start justify-between gap-4">
            <div className="flex min-w-0 flex-col gap-4">
              {/* Category pill + event tags */}
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className="flex h-6 shrink-0 items-center justify-center gap-2 rounded-[52px] py-1 pl-1 pr-3"
                  style={{
                    background: `linear-gradient(to right, #ffffff, ${item.categoryGradientFrom ?? "#FFE5E9"} 80%)`,
                  }}
                >
                  {item.categoryIcon && (
                    <Image src={item.categoryIcon} alt="" width={16} height={16} className="h-4 w-4 object-contain" />
                  )}
                  <span className="whitespace-nowrap text-[12px] font-bold leading-[18px] tracking-[-0.01em] text-[#3C060D]">
                    {item.categoryLabel.toUpperCase()}
                  </span>
                </span>

                {item.eventTags.length > 0 && (
                  <>
                    <span aria-hidden className="h-3 w-px shrink-0 bg-black/10" />
                    <p className="truncate text-[14px] font-medium leading-[18px] tracking-[-0.01em] text-[#B4112A]">
                      {formatEventTags(item.eventTags, item.moreEventTagsCount)}
                    </p>
                  </>
                )}
              </div>

              {/* Title + variant, then rating */}
              <div className="flex flex-col gap-3">
                <div className="flex min-w-0 flex-wrap items-center gap-[3px]">
                  {item.href ? (
                    <Link
                      href={item.href}
                      className="truncate text-[16px] font-medium text-[#030303] hover:underline"
                    >
                      {item.title}
                    </Link>
                  ) : (
                    <span className="truncate text-[16px] font-medium text-[#030303]">{item.title}</span>
                  )}
                  {item.variantLabel && (
                    <>
                      <span aria-hidden className="h-1 w-1 rounded-full bg-[#D4D4D8]" />
                      <span className="truncate text-[16px] font-medium text-[#71717B]">{item.variantLabel}</span>
                    </>
                  )}
                </div>

                {item.reviewCount > 0 && (
                  <div className="flex items-center gap-1.5">
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#EA1D3B]">
                      <Star className="h-2.5 w-2.5 fill-white text-white" />
                    </span>
                    <p className="text-[14px] tracking-[-0.01em]">
                      <span className="font-semibold leading-5 text-[#1A1A1A]">{item.rating} </span>
                      <span className="leading-5 text-[#666]">from {item.reviewCount} reviews</span>
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Actions + price */}
            {/* 33px between the actions row and the price block, per the node */}
            <div className="flex shrink-0 flex-col items-end gap-8">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onRemove(item.itemId)}
                  className="flex h-4 items-center gap-1.5 text-[12px] font-medium leading-[18px] text-[#3F3F47] transition-colors hover:text-brand-primary"
                >
                  <Bookmark className="h-4 w-4 fill-current" />
                  Wishlist
                </button>

                <span aria-hidden className="h-3 w-px bg-black/10" />

                <button
                  type="button"
                  onClick={() => onShare(item)}
                  className="flex h-4 items-center gap-1.5 text-[12px] font-medium leading-[18px] text-[#3F3F47] transition-colors hover:text-brand-primary"
                >
                  <Share2 className="h-4 w-4" />
                  {isShared ? "Link copied" : "Share"}
                </button>
              </div>

              {item.price && (
                <div className="flex flex-col items-start gap-1">
                  <p className="text-[11px] leading-[14px] text-[#9F9FA9]">STARTING FROM</p>
                  <p className="whitespace-nowrap font-bold tracking-[-0.012em] text-black">
                    <span className="text-[20px] leading-6">{item.price}</span>
                    <span className="text-[14px] leading-6">/event</span>
                  </p>
                  {item.priceChanged && (
                    <p className="text-[11px] leading-[14px] text-[#C81E0D]">Price changed since you saved it</p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Location strip — bleeds into the card's padding on both sides, as designed */}
          {item.locationSummary && (
            <div className="mt-auto flex items-center gap-2 border-t border-[#F0F0F0] px-4 py-1.5 sm:-ml-5 sm:-mr-[19px]">
              <Map className="h-4 w-4 shrink-0 text-[#790B1A]" />
              <p className="truncate text-[14px] font-medium leading-5 text-[#790B1A]">
                Available in {item.locationSummary}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Notes — the panel is in the design even when nothing is written yet */}
      <div className="mx-[19px] mb-[19px] mt-4 flex flex-col gap-1 rounded-xl border border-[#DBEAFE] bg-[#EFF6FF] px-4 py-3">
        <div className="flex items-center gap-2">
          <Pencil className="h-3.5 w-3.5 text-[#2B7FFF]" />
          <p className="text-[11px] leading-4 text-[#2B7FFF]">YOUR NOTES</p>
        </div>
        {item.note && <p className="text-[12px] leading-[18px] text-[#030303]">{item.note}</p>}
      </div>
    </article>
  );
}
