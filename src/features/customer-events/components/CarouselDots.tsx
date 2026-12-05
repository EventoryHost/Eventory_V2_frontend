"use client";

import { useEffect, useState, type RefObject } from "react";

/**
 * Phone-only pagination dots under a snap carousel (Figma 3641:63050 — three
 * 8px dots). The highlighted dot is the card currently lined up with the
 * carousel's left edge (or the last card once scrolled to the very end).
 * Measured from real card positions, so it doesn't depend on card width or gap.
 */
export default function CarouselDots({
  scrollRef,
  count,
}: {
  scrollRef: RefObject<HTMLDivElement | null>;
  count: number;
}) {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    const update = () => {
      const cards = Array.from(el.children) as HTMLElement[];
      if (cards.length === 0) return;
      const left = el.getBoundingClientRect().left;
      let best = 0;
      let bestDist = Infinity;
      cards.forEach((card, i) => {
        const dist = Math.abs(card.getBoundingClientRect().left - left);
        if (dist < bestDist) {
          bestDist = dist;
          best = i;
        }
      });
      const atEnd = el.scrollLeft >= el.scrollWidth - el.clientWidth - 2;
      setActive(atEnd ? Math.min(count - 1, cards.length - 1) : Math.min(best, count - 1));
    };

    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [scrollRef, count]);

  return (
    <div className="mt-2 flex justify-center gap-2 sm:hidden" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          className={`h-2 w-2 rounded-full ${i === active ? "bg-[#9F9FA9]" : "bg-[#D4D4D8]"}`}
        />
      ))}
    </div>
  );
}
