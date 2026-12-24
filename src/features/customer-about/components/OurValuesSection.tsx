"use client";

import { useState } from "react";

// Figma: https://www.figma.com/design/fKzA9Z3TJHMEL93WM31azx/Customer-Side---Final-Dev?node-id=2438-22237
// Note: all three cards carry the exact same body copy in the Figma file
// itself (placeholder text, not yet written per-card) — not a mistake made
// while implementing this.

type ValueCard = {
  label: string;
  quote: string;
};

const CARDS: ValueCard[] = [
  {
    label: "Our Values",
    quote:
      "At Eventory, we believe clarity builds trust. We value structured planning, honest communication, and partnerships that actually deliver. Every event deserves accountability, not chaos, and that's the standard we hold ourselves to",
  },
  {
    label: "Our Vision",
    quote:
      "At Eventory, we believe clarity builds trust. We value structured planning, honest communication, and partnerships that actually deliver. Every event deserves accountability, not chaos, and that's the standard we hold ourselves to",
  },
  {
    label: "Our Mission",
    quote:
      "At Eventory, we believe clarity builds trust. We value structured planning, honest communication, and partnerships that actually deliver. Every event deserves accountability, not chaos, and that's the standard we hold ourselves to",
  },
];

// All three cards share the same neutral (cream) resting look — the pink
// "Our Values" treatment isn't one card's permanent identity, it's a hover
// state any of the three cards takes on (group/group-hover, so each card's
// own hover only affects itself, not its siblings).
function ValueCardItem({
  card,
  featured,
  onSelect,
}: {
  card: ValueCard;
  /** Phone only: the tapped (or default first) card is the pink one. */
  featured: boolean;
  onSelect: () => void;
}) {
  // Phone design (Figma 4180:38125): one card is pink, the others cream; tapping
  // a card moves the highlight to it (there is no hover on touch screens). From
  // lg up all three rest cream and any card turns pink on hover instead.
  return (
    <div
      onClick={onSelect}
      role="button"
      tabIndex={0}
      aria-pressed={featured}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
      className={`group relative flex flex-1 cursor-pointer flex-col p-1 transition-colors duration-200 lg:rounded-[28px] lg:bg-[#FFF0DB] lg:hover:bg-[#F0596F] ${
        featured ? "rounded-[20px] bg-[#F0596F]" : "rounded-[20px] bg-[#FFF0DB] p-2 lg:p-1"
      }`}
    >
      <div
        className={`relative flex flex-1 flex-col gap-2 bg-white px-5 pt-6 pb-[60px] transition-colors duration-200 lg:gap-0 lg:rounded-[24px] lg:border lg:border-[#FFF0DB] lg:px-6 lg:pt-10 lg:pb-14 lg:group-hover:border-transparent ${
          featured ? "rounded-2xl" : "rounded-xl border border-[#FFF0DB]"
        }`}
      >
        <span
          className={`font-figtree text-[72px] leading-[48px] font-bold tracking-[-0.5px] transition-colors duration-200 lg:text-[80px] lg:leading-[64px] lg:tracking-normal lg:text-[#3C060D] lg:group-hover:text-[#F0596F] ${
            featured ? "text-[#F0596F]" : "text-[#3C060D]"
          }`}
        >
          &ldquo;
        </span>
        <p className="font-figtree text-[14px] leading-5 font-medium tracking-[-0.14px] text-[#3F3F47] lg:mt-2 lg:text-[16px] lg:leading-[1.5] lg:tracking-[-0.16px]">
          {card.quote}
        </p>
      </div>

      <div
        className={`absolute bottom-0 left-0 flex h-11 items-center pr-7 transition-colors duration-200 lg:bottom-1 lg:left-1 lg:h-[56px] lg:rounded-tr-[50px] lg:rounded-bl-[27px] lg:bg-[#FFF0DB] lg:pr-9 lg:pl-6 lg:group-hover:bg-[#F0596F] ${
          featured ? "rounded-tr-[40px] rounded-bl-[20px] bg-[#F0596F] pl-4" : "rounded-tr-[40px] rounded-bl-[40px] bg-[#FFF0DB] pl-3"
        }`}
      >
        <span
          className={`font-figtree text-[18px] font-bold tracking-[-0.5px] whitespace-nowrap transition-colors duration-200 lg:text-[24px] lg:text-[#3C060D] lg:group-hover:text-white ${
            featured ? "text-white" : "text-[#3C060D]"
          }`}
        >
          {card.label}
        </span>
      </div>
    </div>
  );
}

export default function OurValuesSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  return (
    <section className="w-full bg-[#FFF8EB] px-4 py-10 sm:px-6 lg:px-16 lg:py-16">
      <div className="mx-auto flex max-w-[1312px] flex-col gap-2 lg:gap-4">
        <p className="font-figtree text-[12px] leading-[18px] font-semibold text-[#EA1D3B] uppercase lg:text-[16px] [text-shadow:0_0_4px_rgba(0,0,0,0.1)]">
          What Drives Us
        </p>
        <h2 className="font-figtree text-[24px] leading-8 font-semibold tracking-[-0.48px] text-[#030303] sm:text-[36px] sm:leading-[1.1] sm:tracking-[-0.72px]">
          Our Values, Mission &amp; Vision
        </h2>

        <div className="mt-4 flex flex-col gap-4 lg:mt-10 lg:flex-row lg:gap-6">
          {CARDS.map((card, i) => (
            <ValueCardItem key={card.label} card={card} featured={i === activeIndex} onSelect={() => setActiveIndex(i)} />
          ))}
        </div>
      </div>
    </section>
  );
}
