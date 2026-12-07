// Figma 3641:63781
export default function SpecialDiscountBadge({ label }: { label: string }) {
  return (
    <span className="flex items-center justify-center gap-1 rounded-[26px] bg-[#D92640] py-1 pr-1.5 pl-1">
      {/* Plain <img>: local SVGs are blocked by next/image (same as the navbar logo). */}
      <span className="flex size-4 shrink-0 items-center justify-center opacity-95">
        <img src="/images/customer/packages/special-discount-icon.svg" alt="" width={14} height={14} />
      </span>
      <span className="font-figtree text-[14px] leading-4 font-bold tracking-[-0.14px] whitespace-nowrap text-white uppercase">
        {label}
      </span>
    </span>
  );
}
