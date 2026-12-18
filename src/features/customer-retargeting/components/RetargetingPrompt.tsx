"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, CalendarDays, ChevronRight, Loader2, MapPin, Tag, Users, X } from "lucide-react";
import { isValidImageSrc } from "@/lib/isValidImageSrc";
import { resolveVendorCategory } from "@/lib/vendorType";
import type { RecoveryItem } from "@/lib/customerRecoveryApi";
import type { AbandonedCheckoutPrompt, BrowsingItem, RetargetingPrompt as Prompt } from "@/lib/customerRetargetingApi";
import { useRetargetingPrompt, type ResumeError } from "../hooks/useRetargetingPrompt";

const FALLBACK_IMAGE = "/images/customer/packages-pics.png";
const MAX_VISIBLE_ITEMS = 2;

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Kolkata",
});
const priceFormatter = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

function formatEventDate(value: string | null) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : dateFormatter.format(date);
}

function imageOf(src?: string | null) {
  return isValidImageSrc(src) ? src : FALLBACK_IMAGE;
}

const primaryButton =
  "flex w-full items-center justify-center gap-2 rounded-xl bg-brand-primary py-3 font-figtree text-[15px] font-bold text-white transition-opacity outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-brand-primary/40 focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-80";
const secondaryButton =
  "w-full rounded-xl py-2.5 font-figtree text-[14px] font-semibold text-neutral-secondary transition-colors hover:text-brand-950 disabled:opacity-60";

// ---------------------------------------------------------------------------
// Rows
// ---------------------------------------------------------------------------

function Thumb({ src }: { src?: string | null }) {
  return (
    <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-neutral-subtle">
      <Image src={imageOf(src)} alt="" fill sizes="56px" className="object-cover" />
    </span>
  );
}

function CheckoutItemRow({ item }: { item: RecoveryItem }) {
  const date = formatEventDate(item.date);
  const eventType = item.eventType?.trim();
  return (
    <li className="flex items-start gap-3 py-3">
      <Thumb src={item.image} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-figtree text-[14px] font-semibold text-brand-950">{item.name ?? "Your selected package"}</p>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 font-figtree text-[12px] text-neutral-secondary">
          {(eventType || date) && (
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="h-3.5 w-3.5 shrink-0" aria-hidden />
              {[eventType, date].filter(Boolean).join(" · ")}
            </span>
          )}
          {item.guestCount ? (
            <span className="inline-flex items-center gap-1">
              <Users className="h-3.5 w-3.5 shrink-0" aria-hidden />
              {item.guestCount} guests
            </span>
          ) : null}
          {item.location && (
            <span className="inline-flex min-w-0 items-center gap-1">
              <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden />
              <span className="truncate">{item.location}</span>
            </span>
          )}
        </div>
        {item.dateAvailable === false && (
          <p className="mt-1 font-figtree text-[12px] font-medium text-error-700">
            This date may no longer be available. You can review it before paying.
          </p>
        )}
      </div>
    </li>
  );
}

function BrowsingItemBody({ item }: { item: BrowsingItem }) {
  const category = resolveVendorCategory(item.vendorType)?.label;
  const events = item.eventCategories.slice(0, 2).join(" · ");
  return (
    <>
      <Thumb src={item.image} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-figtree text-[14px] font-semibold text-brand-950">{item.name ?? "Package"}</p>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 font-figtree text-[12px] text-neutral-secondary">
          {category && (
            <span className="inline-flex items-center gap-1">
              <Tag className="h-3.5 w-3.5 shrink-0" aria-hidden />
              {category}
            </span>
          )}
          {events && (
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="h-3.5 w-3.5 shrink-0" aria-hidden />
              {events}
            </span>
          )}
        </div>
        {item.startingPrice ? (
          <p className="mt-1 font-figtree text-[13px] font-semibold text-brand-950">
            From {priceFormatter.format(item.startingPrice)}
          </p>
        ) : null}
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------
// Per-campaign content
// ---------------------------------------------------------------------------

interface Content {
  eyebrow: string;
  title: string;
  subtitle: string;
  heroImage?: string | null;
  body: ReactNode;
  actions: ReactNode;
  footnote: string;
}

function checkoutContent(
  prompt: AbandonedCheckoutPrompt,
  ctx: { resuming: boolean; resumeError: ResumeError | null; resume: () => void; dismiss: () => void; close: () => void }
): Content {
  const visible = prompt.items.slice(0, MAX_VISIBLE_ITEMS);
  const hidden = prompt.items.length - visible.length;
  const { resumeError, resuming } = ctx;
  const blocked = resumeError && resumeError.kind !== "network";
  return {
    eyebrow: "Saved for you",
    title: "Still interested? Your booking is waiting!",
    subtitle:
      prompt.paymentState === "failed"
        ? "Your last payment attempt didn't complete. Pick up right where you left off."
        : prompt.items.length > 1
          ? "You were a few steps away from locking in your vendors. Pick up right where you left off."
          : "You were a few steps away from locking it in. Pick up right where you left off.",
    heroImage: prompt.items[0]?.image,
    body: (
      <>
        <ul className="mt-3 divide-y divide-black/5 border-y border-black/5">
          {visible.map((item) => (
            <CheckoutItemRow key={item.packageId} item={item} />
          ))}
        </ul>
        {hidden > 0 && (
          <p className="mt-2 font-figtree text-[12px] text-neutral-secondary">
            + {hidden} more {hidden === 1 ? "package" : "packages"} in this booking
          </p>
        )}
        {prompt.unavailableItemCount > 0 && (
          <p className="mt-2 font-figtree text-[12px] text-neutral-secondary">
            {prompt.unavailableItemCount === 1 ? "1 package" : `${prompt.unavailableItemCount} packages`} from your earlier selection{" "}
            {prompt.unavailableItemCount === 1 ? "is" : "are"} no longer available and won&apos;t be included.
          </p>
        )}
        {resumeError && (
          <div role="alert" className="mt-4 flex items-start gap-2 rounded-xl bg-error-subtle px-3 py-2.5 font-figtree text-[13px] text-error-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <span>{resumeError.message}</span>
          </div>
        )}
      </>
    ),
    actions: blocked ? (
      resumeError.kind === "unavailable" ? (
        <button type="button" onClick={ctx.close} className="w-full rounded-xl bg-brand-950 py-3 font-figtree text-[15px] font-bold text-white transition-opacity hover:opacity-90">
          Close
        </button>
      ) : (
        <Link href="/bookings" onClick={ctx.close} className="w-full rounded-xl bg-brand-primary py-3 text-center font-figtree text-[15px] font-bold text-white transition-opacity hover:opacity-90">
          Go to My Bookings
        </Link>
      )
    ) : (
      <>
        <button data-autofocus type="button" onClick={ctx.resume} disabled={resuming} aria-busy={resuming} className={primaryButton}>
          {resuming && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          {resuming ? "Checking availability…" : resumeError ? "Try again" : "Continue Booking"}
        </button>
        <button type="button" onClick={ctx.dismiss} disabled={resuming} className={secondaryButton}>
          Not now
        </button>
      </>
    ),
    footnote: "Prices and availability are re-checked before you pay. We keep checkouts you start on your account so you can finish them later.",
  };
}

function browsingContent(
  prompt: Exclude<Prompt, AbandonedCheckoutPrompt>,
  ctx: { explore: (packageId?: string) => void; dismiss: () => void }
): Content {
  const footnote = "Suggested from packages you viewed while signed in. Prices shown are current and may change.";
  const actions = (label: string) => (
    <>
      <button data-autofocus type="button" onClick={() => ctx.explore()} className={primaryButton}>
        {label}
      </button>
      <button type="button" onClick={ctx.dismiss} className={secondaryButton}>
        Not now
      </button>
    </>
  );

  if (prompt.campaign === "RECENTLY_VIEWED") {
    const item = prompt.items[0];
    return {
      eyebrow: "Recently viewed",
      title: "Still interested in this event?",
      subtitle: prompt.anchor.alternative
        ? "The option you viewed isn't offered anymore, but this package is still available."
        : prompt.anchor.viewCount > 1
          ? "You've come back to this a few times. It's still available — take another look."
          : "You checked this out recently. It's still available — take another look.",
      heroImage: item?.image,
      body: (
        <div className="mt-3 flex items-start gap-3 border-y border-black/5 py-3">
          <BrowsingItemBody item={item} />
        </div>
      ),
      actions: actions("Explore Event"),
      footnote,
    };
  }

  return {
    eyebrow: "Suggested for you",
    title: prompt.anchor.available ? "We found similar events you might like" : "That one's no longer available",
    subtitle: prompt.anchor.available
      ? `Based on ${prompt.anchor.name ?? "a package"} you viewed recently.`
      : `${prompt.anchor.name ?? "A package you viewed"} isn't being offered right now. Here are similar options.`,
    heroImage: prompt.items[0]?.image,
    body: (
      <ul className="mt-3 divide-y divide-black/5 border-y border-black/5">
        {prompt.items.map((item) => (
          <li key={item.packageId}>
            <button
              type="button"
              onClick={() => ctx.explore(item.packageId)}
              className="flex w-full items-start gap-3 py-3 text-left transition-colors hover:bg-black/[0.02]"
            >
              <BrowsingItemBody item={item} />
              <ChevronRight className="mt-5 h-4 w-4 shrink-0 text-neutral-tertiary" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    ),
    actions: actions("Explore Similar Events"),
    footnote,
  };
}

// ---------------------------------------------------------------------------
// Shell
// ---------------------------------------------------------------------------

/**
 * The one personalized popup — abandoned checkout ("Continue Booking"),
 * recently viewed ("Explore Event") or similar events ("Explore Similar
 * Events"), whichever the backend picked. Everything shown comes from
 * /api/customer/retargeting; see useRetargetingPrompt for when it appears.
 *
 * Mount once, keyed by customer id, in the customer layout.
 */
export default function RetargetingPrompt({ customerId, enabled }: { customerId: string | null; enabled: boolean }) {
  const { prompt, open, resuming, resumeError, dismiss, resume, explore, close } = useRetargetingPrompt({ customerId, enabled });
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    // On phones the prompt is a modal sheet, so its main CTA (marked
    // data-autofocus) takes focus. On wider screens it is a corner card that
    // leaves the page usable, so it must not pull focus from what the user is doing.
    if (!window.matchMedia("(min-width: 640px)").matches) {
      dialogRef.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus({ preventScroll: true });
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") dismiss();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, dismiss]);

  if (typeof document === "undefined" || !prompt) return null;

  const content =
    prompt.campaign === "ABANDONED_CHECKOUT"
      ? checkoutContent(prompt, { resuming, resumeError, resume, dismiss, close })
      : browsingContent(prompt, { explore, dismiss });

  return createPortal(
    <AnimatePresence>
      {open && (
        // Phones: bottom sheet over a dimmed page. sm and up: a card in the
        // bottom-right corner, above the help pill, with the page still usable.
        <div className="fixed inset-0 z-[9999] flex items-end justify-center sm:pointer-events-none sm:inset-auto sm:right-4 sm:bottom-[88px] lg:right-6">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/50 sm:hidden" onClick={dismiss} />
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-labelledby={titleId}
            initial={{ opacity: 0, y: 32 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 32 }}
            transition={{ type: "spring", stiffness: 380, damping: 34 }}
            className="relative max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white shadow-xl sm:pointer-events-auto sm:max-h-[calc(100dvh-112px)] sm:w-[400px] sm:rounded-3xl sm:border sm:border-black/5 sm:shadow-[0_12px_40px_rgba(0,0,0,0.18)]"
          >
            <div className="relative h-36 w-full overflow-hidden bg-brand-subtle sm:h-40">
              <Image src={imageOf(content.heroImage)} alt="" fill sizes="(min-width: 640px) 440px, 100vw" className="object-cover" priority />
              <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/5 to-transparent" />
              <span className="absolute bottom-3 left-4 rounded-full bg-white/95 px-3 py-1 font-figtree text-[11px] font-semibold tracking-[0.03em] text-brand-primary uppercase">
                {content.eyebrow}
              </span>
              <button
                type="button"
                aria-label="Close"
                onClick={dismiss}
                disabled={resuming}
                className="absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-brand-950 shadow-sm transition-colors hover:bg-white disabled:opacity-60"
              >
                <X size={16} />
              </button>
            </div>

            <div className="px-5 pt-5 pb-6 sm:px-6">
              <h2 id={titleId} className="font-figtree text-[20px] leading-tight font-bold text-brand-950">
                {content.title}
              </h2>
              <p className="mt-1.5 font-figtree text-[13px] leading-relaxed text-neutral-secondary">{content.subtitle}</p>
              {content.body}
              <div className="mt-5 flex flex-col gap-2">{content.actions}</div>
              <p className="mt-3 text-center font-figtree text-[11px] leading-snug text-neutral-tertiary">{content.footnote}</p>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
