export default function BookingSummaryHeader() {
  return (
    <div className="flex max-w-[868px] flex-col gap-1 sm:gap-[5px]">
      <h1 className="font-figtree text-[24px] leading-8 font-semibold sm:text-[28px] sm:leading-[36px] tracking-[-0.42px] text-[#030303]">
        Review your Booking
      </h1>
      <p className="font-figtree text-[14px] leading-[20px] font-normal text-[#3F3F47]">
        Open a package to see its pricing breakdown, or view full details.
      </p>
    </div>
  );
}
