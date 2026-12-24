export type PriceBreakdownContentProps = {
  basePackage: string;
  addonCount: number;
  addonsTotal: string;
  subtotal: string;
  gstPercent: number;
  gstAmount: string;
  total: string;
};

const LABEL = "font-figtree text-[14px] leading-[22.75px] font-normal text-[#3F3F47]";
const VALUE = "font-figtree text-[14px] leading-[22.75px] font-medium text-[#3F3F47]";

// Pricing Breakdown block from the Figma modal (3642:125359): a grey panel
// with the base/add-on lines, a divider, then subtotal + GST. Team &
// equipment has no line of its own — it's folded into the base package
// figure (PM instruction, see getPackageDetail's distributeTeamAndEquipmentCharge).
export default function PriceBreakdownContent({
  basePackage,
  addonCount,
  addonsTotal,
  subtotal,
  gstPercent,
  gstAmount,
  total,
}: PriceBreakdownContentProps) {
  return (
    <div className="flex w-full max-w-[586px] flex-col gap-4 rounded-lg bg-[#F4F4F5] p-2">
      <div className="flex flex-col gap-3 border-b border-[#E4E4E7] pb-4">
        <div className="flex items-start justify-between gap-3">
          <span className={LABEL}>Base package</span>
          <span className={VALUE}>{basePackage}</span>
        </div>
        {addonCount > 0 && (
          <div className="flex items-start justify-between gap-3">
            <span className={LABEL}>Add-ons({addonCount})</span>
            <span className={VALUE}>{addonsTotal}</span>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3 font-semibold">
          <span className="font-figtree text-[14px] leading-[22.75px] text-[#3F3F47]">Package subtotal</span>
          <span className="font-figtree text-[14px] leading-[22.75px] text-[#030303]">{subtotal}</span>
        </div>
        {/* Only when the vendor actually configured GST on this package. */}
        {gstPercent > 0 && (
          <div className="flex items-start justify-between gap-3 text-[#71717B]">
            <span className="font-figtree text-[14px] leading-[22.75px] font-normal">
              GST({gstPercent}%) - applied at package level
            </span>
            <span className="font-figtree text-[14px] leading-[22.75px] font-medium">{gstAmount}</span>
          </div>
        )}
        {gstPercent > 0 && (
          <div className="flex items-start justify-between gap-3 border-t border-[#E4E4E7] pt-3">
            <span className="font-figtree text-[14px] leading-[22.75px] font-semibold text-[#3F3F47]">
              Estimated total
            </span>
            <span className="font-figtree text-[14px] leading-[22.75px] font-semibold text-[#030303]">{total}</span>
          </div>
        )}
      </div>
    </div>
  );
}
