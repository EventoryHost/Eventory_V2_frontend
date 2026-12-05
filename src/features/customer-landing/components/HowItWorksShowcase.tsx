"use client";

/* eslint-disable @next/next/no-img-element -- static local artwork inside a fixed-size, scaled canvas */

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useReducedMotion } from "framer-motion";

/**
 * Desktop landing section: four steps shown as tabs that advance on their own
 * (Figma 3890:75001 / 75277 / 75414 / 75607). Each panel is drawn at the
 * design's 1312 x 500 and scaled down to fit narrower desktop screens. The
 * little app screens inside the cards are illustrations, not working controls.
 */

const DIR = "/images/customer/how-it-works";
const STAGE_W = 1312;
const STAGE_H = 500;
const STEP_SECONDS = 6;
const STEPS = ["Free Customization", "Personal Event Manager", "Easy Package Comparisons", "Free Booking"];

const CTA =
  "inline-flex h-12 shrink-0 items-center justify-center rounded-full bg-[#F0596F] px-9 font-figtree text-[16px] font-medium whitespace-nowrap text-white transition hover:bg-[#E64A62]";
const BADGE = "w-fit rounded-full bg-[#FDEEF0] px-3 py-[5px] font-figtree whitespace-nowrap text-[#F0596F]";

function Accent({ children }: { children: React.ReactNode }) {
  return (
    <span className="font-medium text-[#F0596F] italic" style={{ fontFamily: "var(--font-lora)" }}>
      {children}
    </span>
  );
}

const HEADING = "font-figtree text-[36px] leading-[1.2] font-medium tracking-[-0.72px] text-[#49040E]";
const BODY = "font-figtree text-[16px] leading-6 text-[#49040E]";

/** One column of a panel: fades up slightly later than the one before it. */
function Rise({
  order,
  active,
  className,
  children,
}: {
  order: number;
  active: boolean;
  className: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
        active ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
      } ${className}`}
      style={{ transitionDelay: active ? `${120 + order * 90}ms` : "0ms" }}
    >
      {children}
    </div>
  );
}

function IconDisc({ src, size, icon }: { src: string; size: number; icon: number }) {
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-full border-[3px] border-[#FCDEE2] bg-white"
      style={{ width: size, height: size }}
    >
      <img src={`${DIR}/${src}.svg`} alt="" width={icon} height={icon} loading="lazy" />
    </span>
  );
}

function CustomizationPanel({ active }: { active: boolean }) {
  const swatches = [
    { name: "White", color: "#FFFFFF", border: true },
    { name: "Marigold", color: "#FFB900", original: true },
    { name: "Cream", color: "#FEF3C6", border: true },
    { name: "Maroon", color: "#790B1A", picked: true },
    { name: "Blush", color: "#F69BA9" },
  ];
  return (
    <div className="flex h-full gap-5">
      <Rise order={0} active={active} className="h-full flex-1">
        <div className="flex h-full flex-col justify-center gap-[60px] overflow-hidden rounded-3xl border-[6px] border-[#FDE2E6] bg-[#FAFAFA] px-[34px] pt-[34px] pb-[46px] shadow-[0px_4px_20px_0px_rgba(60,6,13,0.04)]">
          <p className={`${BADGE} text-[13px] leading-[18px] font-semibold tracking-[0.4px]`}>TAILORED THEMES</p>
          <div className="flex flex-col gap-10">
            <div className="flex flex-col gap-3">
              <h3 className={HEADING}>
                Custom Built, making <Accent>No Extra Fee</Accent>.
              </h3>
              <p className={`${BODY} max-w-[320px]`}>
                Adjust color palettes, swap elements, or customize the entire setup to match your style.
              </p>
            </div>
            <Link href="/packages/browse" className={`${CTA} w-fit`}>
              Customize Your Packages
            </Link>
          </div>
        </div>
      </Rise>

      <Rise order={1} active={active} className="h-full flex-1">
        <div className="relative h-full overflow-hidden rounded-3xl bg-[#FDECD6]">
          <img src={`${DIR}/custom.webp`} alt="Pink balloon and arch birthday decor" loading="lazy" decoding="async" className="size-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-[rgba(61,5,13,0.75)] via-[rgba(61,5,13,0.35)] via-[55%] to-[rgba(61,5,13,0.05)]" />
          <div aria-hidden className="absolute inset-x-4 bottom-4 flex flex-col gap-3.5 rounded-2xl bg-white p-4 drop-shadow-[0px_10px_15px_rgba(30,3,6,0.18)]">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-figtree text-[16px] leading-6 font-semibold text-[#1E0306]">Arch Roses</p>
                <p className="font-figtree text-[12px] leading-[18px] text-[#3C060D]">Flower · Rose · High volume</p>
              </div>
              <span className="rounded-full bg-[#FDEEF0] px-2.5 py-[3px] font-figtree text-[12px] leading-[18px] font-semibold text-[#B4112A]">
                Customizing
              </span>
            </div>
            <div className="flex flex-col gap-2.5">
              <p className="font-figtree text-[11px] leading-4 tracking-[0.4px] text-[#3C060D]">
                <span className="font-semibold">COLOURS </span>· PICK AS MANY AS YOU LIKE
              </p>
              <div className="flex justify-between">
                {swatches.map((swatch) => (
                  <div key={swatch.name} className="flex w-14 flex-col items-center gap-1">
                    <span
                      className={`flex size-9 items-center justify-center rounded-full ${swatch.border ? "border border-[#D4D4D8]" : ""} ${
                        swatch.picked ? "shadow-[0px_0px_0px_2px_white,0px_0px_0px_4px_#B4112A]" : ""
                      }`}
                      style={{ backgroundColor: swatch.color }}
                    >
                      {swatch.picked && <img src={`${DIR}/swatch-check.svg`} alt="" width={14} height={14} loading="lazy" />}
                    </span>
                    <span className={`font-figtree text-[12px] leading-4 text-[#1E0306] ${swatch.picked ? "font-semibold" : ""}`}>
                      {swatch.name}
                    </span>
                    {swatch.original && <span className="font-figtree text-[11px] leading-[14px] text-[#71717B]">(original)</span>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </Rise>

      <Rise order={2} active={active} className="flex h-full w-[360px] shrink-0 flex-col gap-5">
        <div className="flex flex-col gap-3.5 rounded-3xl bg-[#F0596F] p-5 shadow-[0px_8px_24px_0px_rgba(240,89,111,0.2)]">
          <div className="flex items-center gap-3">
            <IconDisc src="swap" size={40} icon={20} />
            <p className="font-figtree text-[20px] leading-7 font-semibold text-white">Swap Any Element</p>
          </div>
          <div aria-hidden className="grid grid-cols-2 gap-2">
            {[
              ["Flowers", "flowers"],
              ["Lighting", "lighting"],
              ["Carpet", "carpet"],
              ["Furniture", "furniture"],
            ].map(([label, file]) => (
              <div key={file} className="relative h-[100px] overflow-hidden rounded-[11px] border border-[#E4E4E7] bg-white">
                <img src="/images/customer/package-detail/new-item-card-circle.svg" alt="" width={157} height={157} loading="lazy" className="absolute top-[21px] left-[75px] max-w-none" />
                <img src={`/images/customize/${file}.png`} alt="" loading="lazy" decoding="async" className="absolute right-0 bottom-0 size-[76px] object-contain object-bottom mix-blend-multiply" />
                <p className="relative px-2 pt-2 font-figtree text-[16px] leading-[26px] font-medium text-black">{label}</p>
              </div>
            ))}
          </div>
        </div>
        <div aria-hidden className="flex min-h-0 flex-1 flex-col justify-center gap-3 overflow-hidden rounded-3xl border-[6px] border-[#FEF5F7] bg-[#FFF8F0] px-[18px] shadow-[0px_4px_20px_0px_rgba(60,6,13,0.04)]">
          <p className="font-figtree text-[11px] leading-4 font-semibold tracking-[0.4px] text-[#B4112A]">YOUR REQUESTS</p>
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between rounded-xl bg-white px-3 py-2 shadow-[0px_1px_3px_rgba(0,0,0,0.04)]">
              <div>
                <p className="font-figtree text-[14px] leading-5 font-semibold text-[#1E0306]">Entrance Roses</p>
                <p className="font-figtree text-[12px] leading-4 text-[#3C060D]">Flower · Rose · Medium</p>
              </div>
              <span className="size-2 rounded-full bg-[#E17100]" />
            </div>
            <div className="flex items-center justify-between rounded-xl bg-white px-3 py-2 shadow-[0px_1px_3px_rgba(0,0,0,0.04)]">
              <div>
                <p className="font-figtree text-[14px] leading-5 font-semibold text-[#1E0306]">Table</p>
                <p className="font-figtree text-[12px] leading-4 text-[#3C060D]">Furniture · Maroon</p>
              </div>
              <div className="flex items-center gap-2 font-figtree text-[13px] font-semibold text-[#3C060D]">
                <span className="flex size-6 items-center justify-center rounded-full border border-[#D4D4D8]">−</span>
                12
                <span className="flex size-6 items-center justify-center rounded-full border border-[#D4D4D8]">+</span>
              </div>
            </div>
          </div>
        </div>
      </Rise>
    </div>
  );
}

function ManagerPanel({ active }: { active: boolean }) {
  return (
    <div className="flex h-full gap-5">
      <Rise order={0} active={active} className="relative size-[500px] shrink-0 overflow-hidden rounded-3xl bg-[#2A1812]">
        <img src={`${DIR}/manager.webp`} alt="Event managers going over the plan at a venue" loading="lazy" decoding="async" className="size-full object-cover" />
        <div className="absolute inset-0 bg-black/20" />
        <div className="absolute inset-0 bg-gradient-to-t from-[rgba(61,5,13,0.75)] via-[rgba(61,5,13,0.35)] via-[55%] to-[rgba(61,5,13,0.05)]" />
        <div aria-hidden className="absolute top-4 left-4 flex items-center gap-2 rounded-full bg-white py-1.5 pr-3.5 pl-1.5 shadow-[0px_4px_16px_0px_rgba(30,3,6,0.2)]">
          <span className="flex size-[22px] items-center justify-center rounded-full bg-[#16A34A] font-figtree text-[12px] font-semibold text-white">✓</span>
          <span className="font-figtree text-[14px] leading-5 font-medium text-[#1E0306]">Manager assigned</span>
        </div>
        <div aria-hidden className="absolute inset-x-4 bottom-4 flex items-center justify-between rounded-2xl bg-white p-3.5 shadow-[0px_8px_32px_0px_rgba(30,3,6,0.25)]">
          <div className="flex items-center gap-2.5">
            <span className="relative flex size-[42px] items-center justify-center rounded-full bg-[#04222D]">
              <img src={`${DIR}/person.svg`} alt="" width={20} height={20} loading="lazy" />
              <span className="absolute -right-px -bottom-px size-3 rounded-full border-2 border-white bg-[#16A34A]" />
            </span>
            <div>
              <p className="font-figtree text-[15px] leading-[22px] font-semibold text-[#1E0306]">Neha Verma</p>
              <p className="font-figtree text-[12px] leading-4 text-[#3C060D]">Your on-ground manager</p>
            </div>
          </div>
          <div className="flex w-[226px] gap-2.5 rounded-[14px] border border-[#FDECD6] bg-[#FFF8F0] px-3.5 py-3">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#FEF3C6]">
              <img src={`${DIR}/phone.svg`} alt="" width={18} height={18} loading="lazy" />
            </span>
            <div className="min-w-0">
              <p className="font-figtree text-[13px] leading-[18px] font-semibold text-[#1E0306]">On site since 2 PM</p>
              <p className="font-figtree text-[12px] leading-4 text-[#3C060D]">One call away, all evening.</p>
            </div>
          </div>
        </div>
      </Rise>

      <div className="flex h-full flex-1 flex-col gap-5">
        <Rise order={1} active={active} className="h-[240px]">
          <div className="flex h-full flex-col justify-between rounded-3xl border-[6px] border-[#FDECD6] bg-white px-8 py-7">
            <p className={`${BADGE} text-[14px] leading-5 font-semibold`}>ON-SITE COORDINATION</p>
            <h3 className={HEADING}>
              An Expert on Ground <Accent>Every Time</Accent>.
            </h3>
            <div className="flex items-end justify-between gap-6">
              <p className={`${BODY} max-w-[440px]`}>
                An on-ground manager handles setup, styling, and timelines so you can just enjoy the party.
              </p>
              <Link href="/packages/browse" className={CTA}>
                Browse Packages
              </Link>
            </div>
          </div>
        </Rise>

        <div className="flex h-[240px] gap-5">
          <Rise order={2} active={active} className="h-full flex-1">
            <div aria-hidden className="flex h-full flex-col overflow-hidden rounded-3xl border-[6px] border-[#FDECD6] bg-white">
              <div className="flex items-center gap-2.5 border-b border-[#F4F4F5] px-[18px] py-3">
                <span className="flex size-9 items-center justify-center rounded-full bg-[#04222D]">
                  <img src={`${DIR}/person-small.svg`} alt="" width={18} height={18} loading="lazy" />
                </span>
                <div>
                  <p className="font-figtree text-[15px] leading-[22px] font-semibold text-[#09090B]">Event Manager</p>
                  <p className="font-figtree text-[12px] leading-4 text-[#71717B]">Usually replies within 30 min · 9 AM–9 PM</p>
                </div>
              </div>
              <div className="flex flex-col gap-2.5 px-[18px] py-3">
                <p className="self-end rounded-2xl rounded-br-[4px] bg-[#F0596F] px-[13px] py-[9px] font-figtree text-[14px] leading-5 font-medium text-white">
                  Is the décor on track for 7?
                </p>
                <div className="flex w-[300px] flex-col gap-1.5 rounded-2xl rounded-bl-[4px] bg-[#FDEEF0] px-3.5 py-[11px]">
                  <p className="font-figtree text-[14px] leading-5 text-[#1E0306]">Yes! Arch is up, centerpieces go on at 5:30. Just enjoy the party.</p>
                  <p className="self-end font-figtree text-[11px] leading-[14px] text-[#71717B]">5:12 PM</p>
                </div>
              </div>
            </div>
          </Rise>

          <Rise order={3} active={active} className="h-full flex-1">
            <div className="flex h-full flex-col justify-between rounded-3xl bg-[#F0596F] p-5">
              <div className="flex items-center gap-2.5">
                <IconDisc src="clock" size={36} icon={18} />
                <p className="font-figtree text-[20px] leading-[26px] font-semibold text-white">Right on Time</p>
              </div>
              <ul aria-hidden className="flex flex-col gap-[9px] rounded-[14px] bg-white px-3.5 py-3">
                {[
                  ["2:00 PM", "Team on site", true],
                  ["3:00 PM", "Arch styled", true],
                  ["5:30 PM", "Centerpieces set", true],
                  ["6:00 PM", "Lights check", false],
                ].map(([time, label, done]) => (
                  <li key={String(time)} className="flex items-center gap-2.5 font-figtree text-[13px] leading-[18px] font-medium">
                    <span className="w-[54px] text-[#71717B]">{time}</span>
                    <span
                      className={`flex size-[18px] items-center justify-center rounded-full ${done ? "bg-[#F0596F]" : "border border-[#F0596F]"}`}
                    >
                      {done && <img src={`${DIR}/timeline-check.svg`} alt="" width={11} height={11} loading="lazy" />}
                    </span>
                    <span className="text-[#1E0306]">{label}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Rise>
        </div>
      </div>
    </div>
  );
}

function ComparisonPanel({ active }: { active: boolean }) {
  const chips = ["LARGEST STAGE", "MOST SETUP", "MOST SETUP", "BEST PRICE", "BEST PRICE", "BEST PRICE", "INSTANT COMPARISONS", "INSTANT COMPARISONS"];
  const rows: [string, React.ReactNode, React.ReactNode][] = [
    ["Stage size", "12 × 8 ft", "32 × 16 ft"],
    ["Floral volume", "Accent florals", "Full-hall florals"],
    ["Lighting", "Fairy lights", "Chandeliers"],
  ];
  const columns = [
    { name: "Minimal Chic · Intimate", price: "₹45,000", art: "column-a" },
    { name: "Grand Gala · Full hall", price: "₹1,80,000", art: "column-b" },
  ];
  return (
    <div className="flex h-full gap-5">
      <Rise order={0} active={active} className="flex h-full w-[388px] shrink-0 flex-col gap-5">
        <div className="flex flex-col gap-5 rounded-3xl bg-[#F0596F] p-3 shadow-[0px_4px_20px_0px_rgba(240,89,111,0.2)]">
          <div className="flex items-center gap-3">
            <IconDisc src="compare" size={42} icon={20} />
            <p className="font-figtree text-[20px] leading-7 font-semibold text-white">Up to 3 at Once</p>
          </div>
          <div aria-hidden className="flex flex-col gap-3 rounded-2xl bg-white p-4">
            <div>
              <p className="font-figtree text-[14px] leading-5 font-semibold text-[#1E0306]">Comparing 2 of 3 packages</p>
              <p className="font-figtree text-[12px] leading-4 text-[#71717B]">Same category only · you can add 1 more</p>
            </div>
            <div className="flex items-center gap-2.5">
              {[0, 1].map((i) => (
                <span key={i} className="relative size-12">
                  <img src={`${DIR}/thumb.svg`} alt="" width={48} height={48} loading="lazy" className="rounded-[10px]" />
                  <span className="absolute -top-[5px] -right-[5px] flex size-[18px] items-center justify-center rounded-full bg-white drop-shadow-[0px_1px_2px_rgba(3,3,3,0.25)]">
                    <img src={`${DIR}/remove.svg`} alt="" width={10} height={10} loading="lazy" />
                  </span>
                </span>
              ))}
              <span className="flex size-12 items-center justify-center rounded-[10px] border border-dashed border-[#9F9FA9] font-figtree text-[22px] text-[#71717B]">+</span>
            </div>
            <div className="flex items-center justify-between pt-1">
              <span className="font-figtree text-[13px] leading-[18px] font-medium text-[#B4112A] underline">Clear all</span>
              <span className="rounded-full bg-[#F0596F] px-[18px] py-[7px] font-figtree text-[14px] leading-5 font-medium text-white">Compare now</span>
            </div>
          </div>
        </div>
        <div aria-hidden className="flex min-h-0 flex-1 items-center overflow-hidden rounded-3xl border-[6px] border-[#FEF5F7] bg-white px-3">
          <div className="flex flex-wrap gap-3">
            {chips.map((chip, i) => (
              <span key={i} className="rounded-[6px] bg-[#FDEEF0] px-2 py-1 font-figtree text-[14px] leading-5 text-[#F0596F]">
                {chip}
              </span>
            ))}
          </div>
        </div>
      </Rise>

      <Rise order={1} active={active} className="h-full w-[428px] shrink-0">
        <div aria-hidden className="h-full rounded-3xl bg-[#FFF8F0] p-5 shadow-[inset_0px_0px_0px_1px_#FDECD6]">
          <div className="flex h-full flex-col overflow-hidden rounded-2xl bg-white shadow-[0px_8px_32px_0px_rgba(30,3,6,0.12)]">
            <div className="flex items-center justify-between border-b border-[#F4F4F5] px-4 py-3">
              <div>
                <p className="font-figtree text-[15px] leading-[22px] font-semibold text-[#1E0306]">Comparing Packages</p>
                <p className="font-figtree text-[12px] leading-4 text-[#71717B]">Comparing 2 decor packages</p>
              </div>
              <span className="flex items-center gap-[5px] rounded-full border border-[#E4E4E7] px-[13px] py-[5px] font-figtree text-[12px] leading-[18px] font-medium text-[#3F3F47]">
                <img src={`${DIR}/print.svg`} alt="" width={12} height={12} loading="lazy" />
                Print / Export
              </span>
            </div>
            <div className="grid grid-cols-[0.8fr_1fr_1fr] border-b border-[#F4F4F5]">
              <span />
              {columns.map((column) => (
                <div key={column.name} className="flex flex-col gap-2 border-l border-[#F4F4F5] p-3 first-of-type:border-l-0">
                  <div className="relative h-[92px] overflow-hidden rounded-[10px]">
                    <img src={`${DIR}/${column.art}.svg`} alt="" width={124} height={124} loading="lazy" className="absolute top-1/2 left-1/2 max-w-none -translate-x-1/2 -translate-y-1/2" />
                  </div>
                  <p className="font-figtree text-[13px] leading-[18px] font-semibold text-[#1E0306]">{column.name}</p>
                  <div>
                    <p className="font-figtree text-[10px] leading-[14px] font-semibold tracking-[0.4px] text-[#71717B]">STARTING FROM</p>
                    <p className="font-figtree text-[16px] leading-[22px] font-bold text-[#1E0306]">{column.price}</p>
                  </div>
                  <span className="rounded-full bg-[#FDEEF0] py-1.5 text-center font-figtree text-[11px] leading-4 font-semibold text-[#B4112A]">View details</span>
                </div>
              ))}
            </div>
            <p className="border-b border-[#F4F4F5] bg-[#FAFAFA] px-3.5 py-2 font-figtree text-[11px] leading-4 font-bold tracking-[0.5px] text-[#3F3F47]">PACKAGE OVERVIEW</p>
            {rows.map(([label, a, b]) => (
              <div key={label} className="grid grid-cols-[0.8fr_1fr_1fr] border-b border-[#F4F4F5] font-figtree text-[13px] leading-[18px]">
                <span className="px-3 py-2.5 font-medium text-[#3F3F47]">{label}</span>
                <span className="border-l border-[#F4F4F5] px-3 py-2.5 text-[#1E0306]">{a}</span>
                <span className="border-l border-[#F4F4F5] px-3 py-2.5 text-[#1E0306]">{b}</span>
              </div>
            ))}
          </div>
        </div>
      </Rise>

      <Rise order={2} active={active} className="h-full flex-1">
        <div className="flex h-full flex-col gap-5 rounded-3xl border-[6px] border-[#FEF5F7] bg-white px-7 py-8">
          <div className="relative min-h-0 flex-1">
            <img src={`${DIR}/compare.webp`} alt="A crowd celebrating Holi in red" loading="lazy" decoding="async" className="absolute inset-0 size-full rounded-2xl object-cover" />
          </div>
          <p className={`${BADGE} text-[14px] leading-5 font-semibold`}>TRANSPARENT PRICING</p>
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-3">
              <h3 className={HEADING}>
                Compare <Accent>at a Glance</Accent>
              </h3>
              <p className={BODY}>Evaluate stage sizes, floral volumes, and lighting specs side by side to pick what matches your scale.</p>
            </div>
            <Link href="/packages/browse" className={`${CTA} w-fit`}>
              Compare Packages
            </Link>
          </div>
        </div>
      </Rise>
    </div>
  );
}

function BookingPanel({ active }: { active: boolean }) {
  const guarantees = [
    ["BOOKING FEE", "₹0", "Nothing to pay today"],
    ["ADVANCE", "None", "Not needed to hold your date"],
    ["CANCELLATION FEE", "₹0", "Change of plans? No charge"],
  ];
  return (
    <div className="flex h-full gap-5">
      <Rise order={0} active={active} className="flex h-full w-[504px] shrink-0 flex-col gap-4">
        <div className="flex h-[168px] flex-col justify-center gap-6 rounded-3xl bg-[#F0596F] px-7 shadow-[0px_8px_24px_-4px_rgba(240,89,111,0.25)]">
          <div className="flex items-center gap-3">
            <IconDisc src="calendar" size={40} icon={22} />
            <p className="font-figtree text-[20px] leading-7 font-semibold text-white">Free Booking</p>
          </div>
          <p className="flex items-end gap-3 text-white">
            <span className="font-figtree text-[56px] leading-[56px] font-bold tracking-[-1.5px]">₹0</span>
            <span className="pb-1 font-figtree text-[20px] leading-7 font-medium">paid upfront to lock your date</span>
          </p>
        </div>
        <div className="flex min-h-0 flex-1 flex-col justify-center gap-6 rounded-3xl border-[6px] border-[#FEF5F7] bg-white px-7">
          <p className={`${BADGE} text-[14px] leading-5`}>ZERO UPFRONT RISK</p>
          <div className="flex flex-col gap-3">
            <h3 className={HEADING}>
              Lock Your Date <Accent>For Free</Accent>
            </h3>
            <p className={BODY}>Secure your favorite decor theme and reserve your celebration on the calendar without paying a single rupee upfront.</p>
          </div>
          <div className="flex items-center gap-3.5">
            <Link href="/packages/browse" className={`${CTA} h-[50px] px-8 font-semibold`}>
              Reserve Your Date
            </Link>
            <span className="flex items-center gap-2 rounded-full border border-[#FDECD6] bg-white py-[7px] pr-[15px] pl-[11px] font-figtree text-[14px] leading-5 font-semibold text-[#1E0306]">
              <img src={`${DIR}/shield.svg`} alt="" width={17} height={17} loading="lazy" />
              Zero Cancellation Fee
            </span>
          </div>
        </div>
      </Rise>

      <div className="relative flex h-full flex-1 flex-col gap-4">
        <Rise order={1} active={active} className="min-h-0 flex-1">
          <div aria-hidden className="flex h-full flex-col gap-3.5 rounded-[20px] bg-white p-[18px] shadow-[0px_4px_20px_0px_rgba(60,6,13,0.06)]">
            <div className="flex items-start gap-3.5">
              <div className="w-[58px] overflow-hidden rounded-xl border border-[#E4E4E7] text-center font-figtree">
                <p className="bg-[#790B1A] text-[11px] leading-5 font-bold tracking-[0.6px] text-white">DEC</p>
                <p className="text-[24px] leading-[30px] font-bold text-[#09090B]">19</p>
                <p className="pb-1 text-[11px] leading-4 font-medium text-[#71717B]">Sat</p>
              </div>
              <div className="flex flex-col gap-1 font-figtree">
                <p className="text-[17px] leading-[22px] font-bold text-[#09090B]">Marigold Haldi Decor</p>
                <p className="flex items-center gap-1.5 text-[13px] leading-[18px] font-medium text-[#27272A]">
                  4:00 PM
                  <img src={`${DIR}/arrow.svg`} alt="" width={11} height={5} loading="lazy" />
                  10:00 PM
                  <span className="rounded-full bg-[#F4F4F5] px-2 text-[11px] leading-4 font-semibold text-[#3F3F47]">6hrs</span>
                </p>
                <p className="flex items-center gap-3 pt-0.5 text-[12px] leading-4 text-[#52525B]">
                  <span className="flex items-center gap-[5px]">
                    <img src={`${DIR}/guests.svg`} alt="" width={14} height={14} loading="lazy" />
                    150 guests
                  </span>
                  <span className="flex items-center gap-[5px]">
                    <img src={`${DIR}/booking-id.svg`} alt="" width={14} height={14} loading="lazy" />
                    BK-12347890
                  </span>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 rounded-xl bg-[#FDEEF0] px-3.5 py-[11px]">
              <span className="flex size-6 items-center justify-center rounded-full bg-[#F0596F]">
                <img src={`${DIR}/reserved.svg`} alt="" width={14} height={14} loading="lazy" />
              </span>
              <div className="font-figtree">
                <p className="text-[14px] leading-5 font-bold text-[#1E0306]">Your date is reserved</p>
                <p className="text-[12px] leading-4 text-[#3C060D]">Held for you while the vendor confirms.</p>
              </div>
            </div>
            <div className="flex flex-col gap-[9px] rounded-[14px] border border-[#E4E4E7] bg-[#FAFAFA] p-[15px] font-figtree text-[13px] leading-[18px] text-[#52525B]">
              <p className="text-[11px] leading-4 font-bold tracking-[0.6px]">PRICE SUMMARY</p>
              <p className="flex justify-between">
                Package total <span className="font-semibold text-[#1E0306]">₹45,000</span>
              </p>
              <p className="flex justify-between">
                Advance required <span className="font-semibold text-[#1E0306]">None</span>
              </p>
              <span className="h-px bg-[#E4E4E7]" />
              <p className="flex justify-between font-medium">
                Paid today <span className="text-[15px] font-bold text-[#B4112A]">₹0</span>
              </p>
            </div>
          </div>
        </Rise>
        <Rise order={2} active={active} className="shrink-0">
          <div className="flex h-[118px] items-center rounded-3xl border-[6px] border-[#FEF5F7] bg-white px-3">
            <div className="flex flex-1 items-center gap-3.5 pr-3">
              <IconDisc src="shield-large" size={44} icon={18} />
              <p className="font-figtree text-[18px] leading-6 font-bold text-[#1E0306]">
                Reserve with
                <br />
                zero risk
              </p>
            </div>
            {guarantees.map(([label, value, note]) => (
              <div key={label} className="flex flex-1 flex-col gap-0.5 border-l border-[#FDECD6] pr-1 pl-2 font-figtree">
                <p className="text-[11px] leading-4 font-bold tracking-[0.6px] text-[#B4112A]">{label}</p>
                <p className="text-[26px] leading-8 font-bold text-[#1E0306]">{value}</p>
                <p className="text-[13px] leading-[18px] text-[#3C060D]">{note}</p>
              </div>
            ))}
          </div>
        </Rise>
        <div className="absolute top-6 right-6 flex items-center gap-2.5 rounded-full bg-[#F0596F] py-2.5 pr-5 pl-2.5">
          <span className="flex size-[26px] items-center justify-center rounded-full bg-white">
            <img src={`${DIR}/pill-check.svg`} alt="" width={15} height={15} loading="lazy" />
          </span>
          <span className="font-figtree text-[16px] leading-[22px] font-semibold text-white">No Advance Required</span>
        </div>
      </div>
    </div>
  );
}

const PANELS = [CustomizationPanel, ManagerPanel, ComparisonPanel, BookingPanel];

export default function HowItWorksShowcase() {
  const [active, setActive] = useState(0);
  const [scale, setScale] = useState(1);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [inView, setInView] = useState(false);
  const reducedMotion = useReducedMotion();
  const rootRef = useRef<HTMLElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const frame = frameRef.current;
    const root = rootRef.current;
    if (!frame || !root) return;
    const resize = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0) setScale(Math.min(1, entry.contentRect.width / STAGE_W));
    });
    resize.observe(frame);
    // The timer only runs while the section is actually on screen.
    const visible = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.4 });
    visible.observe(root);
    return () => {
      resize.disconnect();
      visible.disconnect();
    };
  }, []);

  const paused = hovered || focused || !inView;

  function onTabKeyDown(event: React.KeyboardEvent) {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = (active + step + STEPS.length) % STEPS.length;
    setActive(next);
    document.getElementById(`hiw-tab-${next}`)?.focus();
  }

  return (
    <section
      ref={rootRef}
      aria-label="How Eventory makes your event easy"
      className="mx-auto mt-16 hidden w-full max-w-[1440px] px-16 lg:block"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      // Only keyboard focus pauses; a mouse click must not stop the rotation for good.
      onFocus={(event) => setFocused(event.target.matches(":focus-visible"))}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false);
      }}
    >
      <div role="tablist" aria-label="Steps" onKeyDown={onTabKeyDown} className="flex justify-center gap-5">
        {STEPS.map((label, i) => {
          const selected = i === active;
          return (
            <button
              key={label}
              id={`hiw-tab-${i}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`hiw-panel-${i}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActive(i)}
              className="flex min-h-11 min-w-[160px] flex-col gap-2.5 rounded-lg pb-[3px] text-left outline-offset-4 focus-visible:outline-2 focus-visible:outline-[#F0596F] focus:not-focus-visible:outline-none"
            >
              <span className="flex items-center gap-2.5">
                <span
                  className={`flex size-7 items-center justify-center rounded-full font-figtree text-[13px] font-semibold transition-colors duration-500 ${
                    selected ? "bg-[#F0596F] text-white" : "bg-[#FDECD6] text-[#3C060D]"
                  }`}
                >
                  {i + 1}
                </span>
                <span
                  className={`font-figtree text-[14px] leading-5 whitespace-nowrap transition-colors duration-500 ${
                    selected ? "font-semibold text-[#B4112A]" : "font-medium text-[#3C060D]"
                  }`}
                >
                  {label}
                </span>
              </span>
              <span className="relative h-[3px] w-full overflow-hidden rounded-full bg-[#FDECD6]">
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
                    onAnimationEnd={() => setActive((i + 1) % STEPS.length)}
                  />
                )}
              </span>
            </button>
          );
        })}
      </div>

      <div ref={frameRef} className="relative mt-10 w-full" style={{ height: STAGE_H * scale }}>
        <div
          className="absolute top-0 left-0 origin-top-left"
          style={{ width: STAGE_W, height: STAGE_H, transform: `scale(${scale})` }}
        >
          {PANELS.map((Panel, i) => (
            <div
              key={STEPS[i]}
              id={`hiw-panel-${i}`}
              role="tabpanel"
              aria-labelledby={`hiw-tab-${i}`}
              inert={i !== active}
              className={`absolute inset-0 transition-opacity duration-500 ease-out motion-reduce:transition-none ${
                i === active ? "z-10 opacity-100" : "z-0 opacity-0"
              }`}
            >
              <Panel active={i === active} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
