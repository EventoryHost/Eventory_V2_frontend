import Image from "next/image";
import Link from "next/link";
import { Apple, Play } from "lucide-react";
import { CATEGORY_META } from "@/lib/categoryMeta";

// The spec gave one exact conic-gradient ring colour (DJ Artist, #A06AFB —
// the saturated middle stop against CATEGORY_META's own pastel
// gradientFrom as the two outer stops) and asked for "the respective
// colour" on the rest. Only DJ Artist's value was actually given; the other
// five are my own reasonable saturated pick from the same pastel family
// CATEGORY_META already uses for that category, not sourced from a design
// file — flag if these need to match something more exact.
const RING_SATURATED: Record<string, string> = {
  photographer: "#34D399",
  caterer: "#FF6B81",
  decorator: "#FFC93C",
  "dj-artist": "#A06AFB",
  "venue-provider": "#4DA8FF",
  "makeup-artist": "#FF9F43",
};

const CATEGORY_BADGES: {
  id: keyof typeof CATEGORY_META;
  label: string;
  top: number;
  side: "left" | "right";
  offset: number;
  /** Seconds — varied per badge so all 6 don't bob in lockstep. */
  duration: number;
  delay: number;
}[] = [
  { id: "photographer", label: "Photographer", top: 54, side: "left", offset: 230, duration: 3.2, delay: 0 },
  { id: "decorator", label: "Decorator", top: 215, side: "left", offset: 125, duration: 3.8, delay: 0.5 },
  { id: "dj-artist", label: "DJ Artist", top: 356, side: "left", offset: 260, duration: 3.4, delay: 1 },
  { id: "caterer", label: "Caterer", top: 54, side: "right", offset: 230, duration: 3.6, delay: 0.3 },
  { id: "venue-provider", label: "Venue Provider", top: 215, side: "right", offset: 125, duration: 3, delay: 0.8 },
  { id: "makeup-artist", label: "Makeup Artist", top: 356, side: "right", offset: 260, duration: 4, delay: 0.2 },
];

function CategoryBadge({ id, label, top, side, offset, duration, delay }: (typeof CATEGORY_BADGES)[number]) {
  const meta = CATEGORY_META[id];
  const ring = RING_SATURATED[id];
  return (
    <div
      // Floating badges only make sense at the desktop size the exact px
      // offsets were measured about — hidden below lg rather than
      // rescaled, same approach as the Hero image's own absolute spec.
      // Continuous float (badge-float, customer-theme.css) — duration/delay
      // staggered per badge so all 6 don't bob in lockstep.
      className="absolute hidden flex-col items-center lg:flex"
      style={{ top, [side]: offset, animation: `badge-float ${duration}s ease-in-out ${delay}s infinite` }}
    >
      <div
        className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full p-[6.67px]"
        style={{
          background: `conic-gradient(from 189.38deg at 48.26% 8.33%, ${meta.gradientFrom} 0deg, ${ring} 302.08deg, ${meta.gradientFrom} 360deg)`,
        }}
      >
        <div className="flex h-full w-full items-center justify-center rounded-full bg-white">
          <Image src={meta.icon} alt="" width={48} height={48} className="h-12 w-12 object-contain" />
        </div>
      </div>
      <span
        className="-mt-2.5 flex h-[19px] items-center justify-center rounded-full border bg-white px-2 font-figtree text-[9px] leading-[13px] font-semibold whitespace-nowrap text-[#030303]"
        style={{ borderColor: ring, borderWidth: "0.67px" }}
      >
        {label}
      </span>
    </div>
  );
}

// Phone layout (Figma 4202:39859): small static badges scattered around the
// card edges, positioned from the card's top-left (px). `right` badges are
// placed from the right edge so they stay at the edge on any phone width.
const MOBILE_BADGES: {
  id: keyof typeof CATEGORY_META;
  label?: string;
  icon?: boolean;
  top: number;
  left?: number;
  right?: number;
  size: number;
}[] = [
  { id: "dj-artist", label: "DJ Artist", top: -23, left: 16, size: 32 },
  { id: "caterer", label: "Caterer", top: 8, right: 16, size: 32 },
  { id: "photographer", label: "Photographer", top: 95, left: -21, size: 32 },
  { id: "venue-provider", label: "Venue Provider", top: 144, right: -17, size: 24 },
  { id: "decorator", icon: true, top: 215, left: 17, size: 28 },
  { id: "makeup-artist", label: "Makeup Artist", top: 263, right: 41, size: 32 },
];

function MobileBadge({ id, label, icon, top, left, right, size }: (typeof MOBILE_BADGES)[number]) {
  const meta = CATEGORY_META[id];
  const ring = RING_SATURATED[id];
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute flex w-12 flex-col items-center lg:hidden"
      style={{ top, left, right }}
    >
      {(icon || label) && (
        <div
          className="flex size-12 shrink-0 items-center justify-center rounded-full p-[3.3px]"
          style={{
            background: `conic-gradient(from 189.38deg at 48.26% 8.33%, ${meta.gradientFrom} 0deg, ${ring} 302.08deg, ${meta.gradientFrom} 360deg)`,
          }}
        >
          <div className="flex size-full items-center justify-center rounded-full bg-white">
            <Image src={meta.icon} alt="" width={size} height={size} style={{ width: size, height: size }} className="object-contain" />
          </div>
        </div>
      )}
      {label && (
        <span
          className="-mt-[11.5px] flex items-center justify-center rounded-full border bg-white px-1 py-px font-figtree text-[6px] leading-[9px] font-semibold whitespace-nowrap text-[#030303]"
          style={{ borderColor: meta.gradientFrom, borderWidth: "0.33px" }}
        >
          {label}
        </span>
      )}
    </div>
  );
}

export default function GrowBusinessSection() {
  return (
    // Plain page background, NOT the Why Choose section's cream (#FFF8EB)
    // — this is its own separate section, the card floats on white/the
    // page's own background, not a continuation of the cream block above
    // it. pt-16 is a REAL 64px gap between the two sections, distinct from
    // (on top of) Why Choose's own internal pb-16, which just spaces its
    // cards from its own rounded bottom corner.
    <section className="w-full bg-white px-4 pt-0 pb-10 sm:px-6 sm:pt-16 sm:pb-20 lg:px-16">
      <div className="relative mx-auto flex w-full max-w-[1312px] flex-col items-center justify-center overflow-hidden rounded-[28px] border border-[#FDE2E6] bg-[#FFFAFA] px-4 py-10 text-center sm:min-h-[552px] sm:rounded-[44px] sm:border-[#FCDEE2] sm:px-6 sm:py-16">
        {CATEGORY_BADGES.map((badge) => (
          <CategoryBadge key={badge.id} {...badge} />
        ))}

        {MOBILE_BADGES.map((badge) => (
          <MobileBadge key={badge.id} {...badge} />
        ))}
        {/* Phone: the Decorator ring and its label are placed apart in the design. */}
        <span
          aria-hidden
          className="pointer-events-none absolute top-6 left-[154px] rounded-full border border-[#D5FEE6] bg-white px-1 py-px font-figtree text-[6px] leading-[9px] font-semibold text-[#030303] lg:hidden"
        >
          Decorator
        </span>

        <h2 className="relative max-w-[720px] font-figtree text-[28px] leading-9 font-semibold tracking-[-0.56px] text-[#030303] sm:text-[38px] sm:leading-[120%] sm:font-bold sm:tracking-[-0.64px] lg:text-[44px]">
          Grow your Event Business with Eventory
        </h2>

        <p className="relative mt-4 max-w-[620px] font-figtree text-[14px] leading-5 font-medium text-[#6D0917] sm:mt-6 sm:text-[16px] sm:leading-[24px] sm:text-[#3C060D]">
          Register in minutes and open your online store on Eventory. Set up your profile, add your packages, and
          connect with clients who are ready to book your services.
        </p>

        <Link
          href="/register"
          className="relative mt-4 font-figtree text-[16px] font-semibold text-[#D92640] hover:underline sm:mt-6 sm:text-[#EA1D3B]"
        >
          Register Now
        </Link>

        <div className="relative mt-4 flex w-full items-center gap-3 py-2 sm:mt-8 sm:max-w-[240px] sm:py-0">
          <span className="h-px flex-1 border-t border-dashed border-black/15" />
          <span className="font-figtree text-[14px] font-semibold text-[#FCCAD1] sm:text-[13px] sm:font-medium sm:text-neutral-tertiary">OR</span>
          <span className="h-px flex-1 border-t border-dashed border-black/15" />
        </div>

        <div className="relative mt-4 flex items-center justify-center gap-5 sm:mt-6 sm:flex-wrap sm:gap-3">
          <a
            href="https://play.google.com/store"
            target="_blank"
            rel="noreferrer"
            className="flex h-11 items-center gap-2 rounded-xl bg-black px-4 text-white transition hover:bg-black/85"
          >
            <Play className="h-5 w-5 shrink-0 fill-current" />
            <span className="flex flex-col items-start leading-none">
              <span className="font-figtree text-[10px]">GET IT ON</span>
              <span className="font-figtree text-[15px] font-semibold">Google Play</span>
            </span>
          </a>
          <a
            href="https://apps.apple.com"
            target="_blank"
            rel="noreferrer"
            className="flex h-11 items-center gap-2 rounded-xl bg-black px-4 text-white transition hover:bg-black/85"
          >
            <Apple className="h-6 w-6 shrink-0 fill-current" />
            <span className="flex flex-col items-start leading-none">
              <span className="font-figtree text-[10px]">Download on the</span>
              <span className="font-figtree text-[15px] font-semibold">App Store</span>
            </span>
          </a>
        </div>
      </div>
    </section>
  );
}
