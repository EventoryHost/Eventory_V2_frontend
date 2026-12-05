"use client";

/* eslint-disable @next/next/no-img-element -- static local artwork inside fixed-size illustrations */

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { clipRect, useStepTransition } from "./useStepTransition";

/**
 * Phone and tablet version of the four-step showcase (Figma 3890:48910 /
 * 48578 / 48684 / 48809). Steps advance on their own and can be swiped or
 * tapped. The app screens inside are illustrations, not working controls.
 */

const DIR = "/images/customer/how-it-works/mobile";
// The design is 358px of content; narrower screens scale it down, wider ones
// let it stretch up to MAX_W.
const DESIGN_W = 358;
const MAX_W = 420;
const STAGE_H = 640;
const TAB_W = 180;
const TAB_GAP = 12;
const SWIPE_PX = 50;
const STEP_SECONDS = 6;
const STEPS = ["Free customization", "Decor lead assigned", "Easy comparisons", "Free booking"];

type Role = "text" | "vis" | "a" | "b";
const ROLES: Role[] = ["text", "vis", "a", "b"];
type Rect = [number, number, number, number];

// Backgrounds drawn by the morphing shells (each tile's own box is measured, so the
// shells follow the real layout). `bw` is the border width drawn in colour `bc`.
type Look = { bg: string; bc: string; bw: number; r: number };
const look = (bg: string, bc: string, bw: number, r = 16): Look => ({ bg, bc, bw, r });
const LOOKS: Record<Role, Look>[] = [
  { text: look("#FAFAFA", "#FDE2E6", 6), vis: look("#FDECD6", "#FDECD6", 0), a: look("#F0596F", "#F0596F", 0), b: look("#FEF5F7", "#FDE2E6", 4) },
  { text: look("#FFFFFF", "#FEF3C6", 6), vis: look("#2A1812", "#2A1812", 0), a: look("#FFFFFF", "#FEF3C6", 4), b: look("#F0596F", "#F0596F", 0) },
  { text: look("#FFFFFF", "#FDE2E6", 6), vis: look("#FEF5F7", "#FDE2E6", 4), a: look("#F0596F", "#F0596F", 0), b: look("#FFFFFF", "#FEF5F7", 6, 24) },
  { text: look("#FFFFFF", "#FDE2E6", 6), vis: look("#FFFFFF", "#F4F4F5", 1), a: look("#F0596F", "#F0596F", 0), b: look("#FFFFFF", "#F4F4F5", 1) },
];

const STAGGER_MS = 70;
/** Marks a tile so its box can be measured for the shells, and staggers its fade-in. */
function tile(role: Role) {
  return {
    "data-tile": role,
    style: { "--d": `${ROLES.indexOf(role) * STAGGER_MS}ms` } as React.CSSProperties,
  };
}

const FINE = "font-figtree text-[11px] leading-4";
const SMALL = "font-figtree text-[12px] leading-[18px]";
const BASE = "font-figtree text-[14px] leading-5";
const INK = "text-[#49040E]";
const GREY = "text-[#3F3F47]";

function Icon({ name, size, className }: { name: string; size: number; className?: string }) {
  return <img src={`${DIR}/${name}.svg`} alt="" width={size} height={size} loading="lazy" className={className} />;
}

function IconDisc({ icon }: { icon: string }) {
  return (
    <span className="flex size-7 shrink-0 items-center justify-center rounded-full border-[3px] border-[#FDE2E6] bg-white">
      <Icon name={icon} size={14} />
    </span>
  );
}

function TextTile({
  eyebrow,
  title,
  accent,
  body,
  breakAccent,
  className,
}: {
  eyebrow: string;
  title: string;
  accent: string;
  body: string;
  breakAccent?: boolean;
  className: string;
}) {
  return (
    <div {...tile("text")} className={`hiw-t flex shrink-0 flex-col gap-2 rounded-2xl border-solid px-4 ${className}`}>
      <p className={`${FINE} w-fit rounded-full bg-[#FEF5F7] px-3 py-1 font-medium text-[#F0596F]`}>{eyebrow}</p>
      <h3 className={`font-figtree text-[24px] leading-8 font-medium ${INK}`}>
        {title}
        {breakAccent ? <br /> : " "}
        <span className="text-[#F0596F] italic" style={{ fontFamily: "var(--font-lora)" }}>
          {accent}
        </span>
        {breakAccent && "."}
      </h3>
      <p className={`${BASE} ${INK}`}>{body}</p>
    </div>
  );
}

function CustomizationPanel() {
  const swatches = [
    { name: "White", dot: "border border-[#D4D4D8] bg-white" },
    { name: "Marigold", dot: "bg-[#FFB900]" },
    { name: "Cream", dot: "border border-[#E4E4E7] bg-[#FEF3C6]" },
    { name: "Maroon", dot: "bg-[#931023]", picked: true },
    { name: "Blush", dot: "bg-[#FBB1BC]" },
  ];
  const items = ["Flowers", "Lighting", "Carpet", "Furniture"];
  return (
    <div className="flex h-full flex-col gap-3">
      <TextTile
        eyebrow="TAILORED THEMES"
        title="Custom Built, making"
        accent="No Extra Fee"
        breakAccent
        body="Adjust color palettes, swap elements, or customize the entire setup to match your style."
        className="border-[6px] border-transparent py-3.5"
      />

      <div {...tile("vis")} className="hiw-t relative flex min-h-0 flex-1 items-end overflow-hidden rounded-2xl p-4">
        <img src={`${DIR}/custom.webp`} alt="Pink balloon and arch birthday decor" loading="lazy" decoding="async" className="hiw-kb absolute inset-0 size-full object-cover" />
        <div aria-hidden className="relative flex w-full flex-col gap-2 rounded-2xl bg-white p-2.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className={`${BASE} font-medium ${INK}`}>Arch Roses</p>
              <p className={`${SMALL} ${GREY}`}>Flower · Rose · High volume</p>
            </div>
            <span className={`${FINE} rounded-full bg-[#FEF5F7] px-2.5 py-0.5 font-medium text-[#B91D34]`}>Customizing</span>
          </div>
          <p className={`${FINE} font-medium ${GREY}`}>COLOURS · PICK AS MANY AS YOU LIKE</p>
          <div className="flex justify-between">
            {swatches.map((swatch) => (
              <div key={swatch.name} className="flex w-14 flex-col items-center gap-0.5">
                <span className={`flex size-8 items-center justify-center rounded-full ${swatch.picked ? "border-[1.5px] border-[#B91D34]" : ""}`}>
                  <span className={`flex items-center justify-center rounded-full ${swatch.picked ? "size-6" : "size-7"} ${swatch.dot}`}>
                    {swatch.picked && <Icon name="swatch-check" size={14} />}
                  </span>
                </span>
                <span className={`${FINE} ${swatch.picked ? `font-semibold ${INK}` : GREY}`}>{swatch.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex h-[162px] shrink-0 gap-3">
        <div {...tile("a")} className="hiw-t flex w-[181px] shrink-0 flex-col gap-2 rounded-2xl px-3 pt-2 pb-3">
          <div className="flex items-center gap-2">
            <IconDisc icon="swap" />
            <p className={`${BASE} font-medium whitespace-nowrap text-white`}>Swap Any Element</p>
          </div>
          <div aria-hidden className="grid grid-cols-2 gap-1.5">
            {items.map((item) => (
              <div key={item} className="relative h-12 overflow-hidden rounded-lg bg-white">
                <span className={`${FINE} absolute top-1.5 left-[7px] font-medium ${INK}`}>{item}</span>
                <img src={`${DIR}/${item.toLowerCase()}.webp`} alt="" width={30} height={30} loading="lazy" className="absolute top-4 left-[38.5px] size-[30px] object-cover" />
              </div>
            ))}
          </div>
        </div>
        <div {...tile("b")} aria-hidden className="hiw-t flex min-w-0 flex-1 flex-col gap-2 overflow-hidden rounded-2xl border-4 border-transparent p-3">
          <p className={`${FINE} font-medium text-[#B91D34]`}>YOUR REQUESTS</p>
          <div className="flex items-center justify-between gap-1.5 rounded-xl bg-white p-2 whitespace-nowrap">
            <div className="min-w-0">
              <p className={`${SMALL} font-medium ${INK}`}>Entrance Roses</p>
              <p className={`${FINE} ${GREY}`}>Flower · Rose · Medium</p>
            </div>
            <Icon name="pending" size={7} className="shrink-0" />
          </div>
          <div className="flex items-center justify-between gap-1.5 rounded-xl bg-white p-2 whitespace-nowrap">
            <div className="min-w-0">
              <p className={`${SMALL} font-medium ${INK}`}>Table</p>
              <p className={`${FINE} ${GREY}`}>Furniture · Maroon</p>
            </div>
            <div className={`${FINE} flex shrink-0 items-center gap-0.5 font-medium ${INK}`}>
              <span className={`flex size-4 items-center justify-center rounded-full border border-[#D4D4D8] ${GREY}`}>−</span>
              12
              <span className={`flex size-4 items-center justify-center rounded-full border border-[#D4D4D8] ${GREY}`}>+</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ManagerPanel() {
  const timeline: [string, string, boolean][] = [
    ["2:00", "Team on site", true],
    ["3:00", "Arch styled", true],
    ["5:30", "Centerpieces set", true],
    ["6:00", "Lights check", false],
  ];
  return (
    <div className="flex h-full flex-col gap-3">
      <TextTile
        eyebrow="ON-SITE COORDINATION"
        title="An Expert on Ground"
        accent="Every Time"
        breakAccent
        body="An on-ground manager handles setup, styling, and timelines so you can just enjoy the party."
        className="border-[6px] border-transparent py-[18px]"
      />

      <div {...tile("vis")} className="hiw-t relative flex min-h-0 flex-1 flex-col justify-end overflow-hidden rounded-2xl p-2">
        <img src={`${DIR}/manager.webp`} alt="Event managers going over the plan at a venue" loading="lazy" decoding="async" className="hiw-kb absolute inset-0 size-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-b from-[rgba(74,4,14,0)] to-[rgba(74,4,14,0.5)]" />
        <div aria-hidden className="absolute top-3 left-3 flex items-center gap-2 rounded-full bg-white py-1 pr-3 pl-1">
          <span className="flex size-5 items-center justify-center rounded-full bg-[#00A63E]">
            <Icon name="assigned-check" size={12} />
          </span>
          <span className={`${BASE} font-medium ${INK}`}>Manager assigned</span>
        </div>
        <div aria-hidden className="relative flex flex-col gap-2 rounded-2xl bg-white p-2.5">
          <div className="flex items-center gap-2.5">
            <span className="relative flex size-10 items-center justify-center rounded-full bg-[#04222D]">
              <Icon name="person" size={20} />
              <span className="absolute top-[29px] left-[29px] size-3 rounded-full border-2 border-white bg-[#00A63E]" />
            </span>
            <div>
              <p className={`${BASE} font-medium ${INK}`}>Neha Verma</p>
              <p className={`${SMALL} ${GREY}`}>Your on-ground manager</p>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-[#FEF3C6] bg-[#FFFBEB] py-2 pr-2.5 pl-2">
            <span className="flex size-7 items-center justify-center rounded-full bg-[#FEF3C6]">
              <Icon name="phone" size={15} />
            </span>
            <div>
              <p className={`${BASE} font-medium ${INK}`}>On site since 2 PM</p>
              <p className={`${SMALL} ${GREY}`}>One call away, all evening.</p>
            </div>
          </div>
        </div>
      </div>

      <div aria-hidden className="flex h-[170px] shrink-0 gap-3">
        <div {...tile("a")} className="hiw-t flex min-w-0 flex-1 flex-col gap-2 overflow-hidden rounded-2xl border-4 border-transparent p-3">
          <div className="flex items-center gap-1.5">
            <span className="flex size-6 items-center justify-center rounded-full bg-[#04222D]">
              <Icon name="person-small" size={13} />
            </span>
            <p className={`${SMALL} font-medium ${INK}`}>Event Manager</p>
          </div>
          <p className={`${FINE} self-end rounded-xl rounded-br-[4px] bg-[#F0596F] px-2.5 py-1.5 whitespace-nowrap text-white`}>
            Is the décor on track for 7?
          </p>
          <p className={`${FINE} rounded-xl rounded-bl-[4px] bg-[#FEF5F7] px-2.5 py-2 ${INK}`}>
            Yes! Arch is up, centerpieces go on at 5:30. Just enjoy the party.
          </p>
        </div>
        <div {...tile("b")} className="hiw-t flex min-w-0 flex-1 flex-col gap-2 rounded-2xl p-3">
          <div className="flex items-center gap-2">
            <IconDisc icon="clock" />
            <p className={`${BASE} font-medium whitespace-nowrap text-white`}>Right on Time</p>
          </div>
          <ul className="flex flex-col gap-1.5 rounded-xl bg-white p-2">
            {timeline.map(([time, label, done]) => (
              <li key={time} className={`${FINE} flex items-center gap-1.5 whitespace-nowrap`}>
                <span className={GREY}>{time}</span>
                <span className={`flex size-3.5 shrink-0 items-center justify-center rounded-full ${done ? "bg-[#F0596F]" : "border-[1.5px] border-[#F0596F]"}`}>
                  {done && <Icon name="timeline-check" size={9} />}
                </span>
                <span className={INK}>{label}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function ComparisonPanel() {
  const packages = [
    { name: "Minimal Chic", price: "₹45,000", photo: "package-a" },
    { name: "Grand Gala", price: "₹1,80,000", photo: "package-b" },
  ];
  const rows = [
    ["Stage size", "12 × 8 ft", "32 × 16 ft"],
    ["Floral volume", "Accent florals", "Full-hall florals"],
    ["Lighting", "Fairy lights", "Chandeliers"],
  ];
  const columns = "grid grid-cols-[70px_1fr_1fr]";
  return (
    <div className="flex h-full flex-col gap-2">
      <TextTile
        eyebrow="TRANSPARENT PRICING"
        title="Compare"
        accent="at a Glance"
        body="Evaluate stage sizes, floral volumes, and lighting specs side by side to pick what matches your scale."
        className="border-[6px] border-transparent py-3.5"
      />

      <div {...tile("vis")} aria-hidden className="hiw-t flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border-4 border-transparent p-3">
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl bg-white">
          <div className="flex shrink-0 items-center justify-between px-3 pt-2 pb-1.5">
            <div>
              <p className={`${BASE} font-medium ${INK}`}>Comparing Packages</p>
              <p className={`${FINE} ${GREY}`}>Comparing 2 decor packages</p>
            </div>
            <span className={`${FINE} rounded-full border border-[#E4E4E7] px-2.5 py-1 font-medium ${GREY}`}>Print / Export</span>
          </div>
          <div className={`${columns} shrink-0`}>
            <span />
            {packages.map((pkg) => (
              <div key={pkg.name} className="flex min-w-0 flex-col gap-1 px-2 pt-1 pb-2">
                <img src={`${DIR}/${pkg.photo}.webp`} alt="" loading="lazy" decoding="async" className="h-10 w-full rounded-lg object-cover" />
                <p className={`${SMALL} font-medium whitespace-nowrap ${INK}`}>{pkg.name}</p>
                <div>
                  <p className={`${FINE} font-medium text-[#71717B]`}>STARTING FROM</p>
                  <p className={`${BASE} font-semibold ${INK}`}>{pkg.price}</p>
                </div>
              </div>
            ))}
          </div>
          <p className={`${FINE} shrink-0 bg-[#FAFAFA] px-3 py-1 font-semibold ${GREY}`}>PACKAGE OVERVIEW</p>
          {rows.map(([label, a, b]) => (
            <div key={label} className={`${columns} shrink-0 border-t border-[#F4F4F5]`}>
              <span className={`${FINE} p-2 whitespace-nowrap ${GREY}`}>{label}</span>
              <span className={`${SMALL} p-2 ${INK}`}>{a}</span>
              <span className={`${SMALL} p-2 ${INK}`}>{b}</span>
            </div>
          ))}
        </div>
      </div>

      <div {...tile("a")} className="hiw-t flex shrink-0 flex-col gap-2 rounded-2xl p-3">
        <div className="flex items-center gap-2">
          <IconDisc icon="compare" />
          <p className={`${BASE} font-medium text-white`}>Up to 3 at Once</p>
        </div>
        <div aria-hidden className="flex flex-col gap-1.5 rounded-2xl bg-white px-2.5 py-2">
          <p className={`${FINE} font-medium ${INK}`}>Comparing 2 of 3 packages · add 1 more</p>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {packages.map((pkg) => (
                <span key={pkg.photo} className="relative size-9">
                  <img src={`${DIR}/${pkg.photo}.webp`} alt="" width={36} height={36} loading="lazy" className="size-9 rounded-lg object-cover" />
                  <span className="absolute -top-1 left-[26px] flex size-3.5 items-center justify-center rounded-full bg-white drop-shadow-[0px_1px_1.5px_rgba(0,0,0,0.25)]">
                    <Icon name="remove" size={8} />
                  </span>
                </span>
              ))}
              <span className="flex size-9 items-center justify-center rounded-lg border-[1.5px] border-dashed border-[#D4D4D8] font-figtree text-[16px] text-[#71717B]">+</span>
            </div>
            <div className="flex items-center gap-2.5 whitespace-nowrap">
              <span className={`${FINE} font-medium text-[#B91D34] underline`}>Clear all</span>
              <span className={`${SMALL} rounded-full bg-[#F0596F] px-3.5 py-1.5 font-medium text-white`}>Compare now</span>
            </div>
          </div>
        </div>
      </div>

      <div {...tile("b")} aria-hidden className="hiw-t flex shrink-0 flex-wrap gap-1.5 rounded-3xl border-[6px] border-transparent p-3">
        {["LARGEST STAGE", "MOST SETUP", "BEST PRICE", "INSTANT COMPARISONS"].map((tag) => (
          <span key={tag} className={`${FINE} rounded-md bg-[#FDEEF0] px-2 py-1 font-medium text-[#F0596F]`}>
            {tag}
          </span>
        ))}
      </div>
    </div>
  );
}

function BookingPanel() {
  const line = `${SMALL} flex justify-between ${GREY}`;
  const guarantees = [
    ["BOOKING FEE", "₹0"],
    ["ADVANCE", "None"],
    ["CANCELLATION FEE", "₹0"],
  ];
  return (
    <div className="flex h-full flex-col gap-3">
      <TextTile
        eyebrow="ZERO UPFRONT RISK"
        title="Lock Your Date"
        accent="For Free"
        body="Secure your favorite decor theme and reserve your celebration on the calendar without paying a single rupee upfront."
        className="border-[6px] border-transparent py-3.5"
      />

      <div {...tile("a")} className="hiw-t flex shrink-0 flex-col gap-0.5 rounded-2xl p-3 text-white">
        <p className={`${SMALL} font-medium`}>Free Booking</p>
        <p className="flex items-end gap-1.5">
          <span className="font-figtree text-[28px] leading-9">₹0</span>
          <span className={`${BASE} pb-1`}>paid upfront to lock your date</span>
        </p>
      </div>

      <div {...tile("vis")} aria-hidden className="hiw-t flex min-h-0 flex-1 flex-col gap-3.5 overflow-hidden rounded-2xl border border-transparent p-3">
        <div className="flex shrink-0 items-start gap-3">
          <div className="w-[52px] shrink-0 overflow-hidden rounded-xl border border-[#E4E4E7] text-center">
            <p className={`${FINE} bg-[#931023] py-0.5 font-semibold text-white`}>DEC</p>
            <p className={`font-figtree text-[20px] leading-7 font-semibold ${INK}`}>19</p>
            <p className={`${FINE} ${GREY}`}>Sat</p>
          </div>
          <div className="flex min-w-0 flex-col gap-0.5">
            <p className={`${BASE} font-semibold ${INK}`}>Marigold Haldi Decor</p>
            <p className={`${SMALL} flex items-center gap-1.5 ${GREY}`}>
              4:00 PM → 10:00 PM
              <span className={`${FINE} rounded-full bg-[#F4F4F5] px-1.5 py-0.5 font-medium`}>6hrs</span>
            </p>
            <p className={`${FINE} ${GREY}`}>150 guests · BK-12347890</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2 rounded-xl bg-[#FEF5F7] py-2 pr-2 pl-3">
          <span className="flex size-[22px] shrink-0 items-center justify-center rounded-full bg-[#F0596F]">
            <Icon name="reserved" size={12} />
          </span>
          <div>
            <p className={`${BASE} font-medium ${INK}`}>Your date is reserved</p>
            <p className={`${FINE} ${GREY}`}>Held for you while the vendor confirms.</p>
          </div>
        </div>
        <div className="flex shrink-0 flex-col gap-1 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] px-3 py-1.5">
          <p className={`${FINE} font-semibold ${GREY}`}>PRICE SUMMARY</p>
          <p className={line}>
            Package total <span className={`font-medium ${INK}`}>₹45,000</span>
          </p>
          <p className={line}>
            Advance required <span className={`font-medium ${INK}`}>None</span>
          </p>
          <span className="h-px bg-[#E4E4E7]" />
          <p className={line}>
            Paid today <span className="font-semibold text-[#B91D34]">₹0</span>
          </p>
        </div>
      </div>

      <div {...tile("b")} className="hiw-t flex shrink-0 rounded-2xl border border-transparent px-4 py-3">
        {guarantees.map(([label, value]) => (
          <div key={label} className="min-w-0 flex-1">
            <p className={`${FINE} font-semibold text-[#B91D34]`}>{label}</p>
            <p className="font-figtree text-[20px] leading-7 font-bold text-[#030303]">{value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

const PANELS = [CustomizationPanel, ManagerPanel, ComparisonPanel, BookingPanel];

export default function HowItWorksMobile() {
  const [width, setWidth] = useState(DESIGN_W);
  const [touching, setTouching] = useState(false);
  const [focused, setFocused] = useState(false);
  const [inView, setInView] = useState(false);
  const [rects, setRects] = useState<Record<Role, Rect>[] | null>(null);
  const reducedMotion = useReducedMotion();
  const { active, shellStep, stateOf, goTo, step: stepBy, stageRef } = useStepTransition(STEPS.length, reducedMotion);
  const frameRef = useRef<HTMLDivElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const frame = frameRef.current;
    const stage = stageRef.current;
    if (!frame || !stage) return;
    const resize = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0) setWidth(entry.contentRect.width);
    });
    resize.observe(frame);
    // The shells follow each tile's real box, so re-measure whenever any tile resizes
    // (screen width, font loading). offset* ignores the scale/fade transforms.
    const tiles = new ResizeObserver(() => {
      setRects(
        PANELS.map((_, i) => {
          const boxes = {} as Record<Role, Rect>;
          stage.querySelectorAll<HTMLElement>(`#hiwm-panel-${i} [data-tile]`).forEach((el) => {
            boxes[el.dataset.tile as Role] = [el.offsetLeft, el.offsetTop, el.offsetWidth, el.offsetHeight];
          });
          return boxes;
        }),
      );
    });
    stage.querySelectorAll("[data-tile]").forEach((el) => tiles.observe(el));
    // The timer only runs while the section is actually on screen.
    const visible = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.4 });
    visible.observe(frame);
    return () => {
      resize.disconnect();
      tiles.disconnect();
      visible.disconnect();
    };
  }, [stageRef]);

  const scale = Math.min(1, width / DESIGN_W);
  const stageWidth = Math.max(DESIGN_W, width);
  // Keeps the active tab fully in view, right-aligned once it would run off.
  const railOffset = Math.min(0, width - (active * (TAB_W + TAB_GAP) + TAB_W));
  const paused = touching || focused || !inView;

  function onTouchEnd(event: React.TouchEvent) {
    setTouching(false);
    const start = touchStart.current;
    touchStart.current = null;
    if (!start) return;
    const dx = event.changedTouches[0].clientX - start.x;
    const dy = event.changedTouches[0].clientY - start.y;
    if (Math.abs(dx) >= SWIPE_PX && Math.abs(dx) > Math.abs(dy)) stepBy(dx < 0 ? 1 : -1, true);
  }

  function onTabKeyDown(event: React.KeyboardEvent) {
    const delta = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!delta) return;
    event.preventDefault();
    const next = (active + delta + STEPS.length) % STEPS.length;
    goTo(next, true);
    document.getElementById(`hiwm-tab-${next}`)?.focus({ preventScroll: true });
  }

  return (
    <section
      aria-label="How Eventory makes your event easy"
      className="mx-auto mt-16 w-full px-4 lg:hidden"
      onTouchStart={(event) => {
        setTouching(true);
        touchStart.current = { x: event.touches[0].clientX, y: event.touches[0].clientY };
      }}
      onTouchEnd={onTouchEnd}
      onTouchCancel={() => {
        setTouching(false);
        touchStart.current = null;
      }}
      onFocus={(event) => setFocused(event.target.matches(":focus-visible"))}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false);
      }}
    >
      <div ref={frameRef} className="mx-auto w-full" style={{ maxWidth: MAX_W }}>
        {/* overflow-clip, not hidden: focusing a tab must not scroll the rail. */}
        <div className="h-12 overflow-clip">
          <div
            role="tablist"
            aria-label="Steps"
            onKeyDown={onTabKeyDown}
            className="flex transition-transform duration-500 ease-out motion-reduce:transition-none"
            style={{ gap: TAB_GAP, transform: `translateX(${railOffset}px)` }}
          >
            {STEPS.map((label, i) => {
              const selected = i === active;
              return (
                <button
                  key={label}
                  id={`hiwm-tab-${i}`}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={`hiwm-panel-${i}`}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => goTo(i, true)}
                  className="flex shrink-0 flex-col gap-2.5 text-left focus-visible:underline focus:outline-none"
                  style={{ width: TAB_W }}
                >
                  <span className="flex items-center gap-2.5">
                    <span
                      className={`${BASE} flex size-7 items-center justify-center rounded-full font-semibold transition-colors duration-500 ${
                        selected ? "bg-[#F0596F] text-white" : "bg-[#FEF3C6] text-[#6D0917]"
                      }`}
                    >
                      {i + 1}
                    </span>
                    <span className={`${BASE} font-medium whitespace-nowrap transition-colors duration-500 ${selected ? "text-[#B91D34]" : "text-[#6D0917]"}`}>
                      {label}
                    </span>
                  </span>
                  <span className="relative h-[3px] w-full overflow-hidden rounded-full bg-[#FEF3C6]">
                    {/* Earlier steps stay filled; the current one fills as it plays. */}
                    {i < active && <span className="absolute inset-0 bg-[#F0596F]" />}
                    {selected && (
                      <span
                        className="absolute inset-0 origin-left rounded-full bg-[#F0596F]"
                        style={
                          reducedMotion
                            ? undefined
                            : {
                                animation: `hiw-progress ${STEP_SECONDS}s linear forwards`,
                                animationPlayState: paused ? "paused" : "running",
                              }
                        }
                        onAnimationEnd={() => stepBy(1, false)}
                      />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="relative mt-4" style={{ height: STAGE_H * scale }}>
          <div
            ref={stageRef}
            className="absolute top-0 left-0 origin-top-left"
            style={{ width: stageWidth, height: STAGE_H, transform: `scale(${scale})`, opacity: rects ? 1 : 0 }}
          >
            {/* Background shells: the border colour is the outer one, the fill the inner one. */}
            {rects &&
              ROLES.map((role) => {
                const rect = rects[shellStep]?.[role];
                if (!rect) return null;
                const { bg, bc, bw, r } = LOOKS[shellStep][role];
                return (
                  <div key={role} aria-hidden>
                    <div
                      className="hiw-shell"
                      style={{ clipPath: clipRect(rect, 0, stageWidth, STAGE_H, r), backgroundColor: bw ? bc : bg }}
                    />
                    <div
                      className="hiw-shell"
                      style={{ clipPath: clipRect(rect, bw, stageWidth, STAGE_H, r), backgroundColor: bg }}
                    />
                  </div>
                );
              })}

            {PANELS.map((Panel, i) => (
              <div
                key={STEPS[i]}
                id={`hiwm-panel-${i}`}
                role="tabpanel"
                aria-labelledby={`hiwm-tab-${i}`}
                inert={i !== active}
                data-state={stateOf(i)}
                className="hiw-panel pointer-events-none absolute inset-0"
              >
                <Panel />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
