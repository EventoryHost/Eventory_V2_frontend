// Figma: https://www.figma.com/design/fKzA9Z3TJHMEL93WM31azx/Customer-Side---Final-Dev?node-id=2706-25322
export default function HeroSection() {
  return (
    // Full-bleed: no max-width cap, so the image spans edge-to-edge with no
    // side gaps at any viewport width. Text overlays the top of the
    // illustration (where it has its own built-in blank space) rather than
    // sitting above it on plain white. The container is locked to the
    // image's real aspect ratio (1672x941) so the image is NEVER cropped
    // (object-cover only crops when the container's ratio differs from the
    // image's own — here they always match). The text's top offset is a
    // PERCENTAGE of that height — matching the proportion between Figma's
    // image (810 tall) and text block (starting 104px into it, ~12.8%) —
    // so it stays correctly placed at every viewport width instead of
    // fixed pixels drifting off position as the image scales, with a
    // further 100px pulled up on top of that (PM request, 2026-10-13;
    // widened to 100px, from 60px, since the text block itself can't push
    // the image down — it's `absolute` over a static photo, so the only
    // way to open a gap above the stage graphic baked into that photo is
    // moving the whole text block further up).
    <section className="relative flex w-full flex-col sm:block sm:aspect-[1672/941]">
      {/* Phone: the photo is cropped as in the mobile design (Figma 4169:143707) — 130% tall, shifted up 27%. */}
      <div className="relative order-2 aspect-[2.311] w-full overflow-hidden sm:absolute sm:inset-0 sm:aspect-auto sm:h-full">
      <img
        src="/images/customer/about-us-hero-event.png"
        alt="An outdoor corporate event at dusk — a stage reading 'Building What's Next' with string lights, lanterns and guests mingling at cocktail tables"
        className="absolute top-[-27.24%] left-0 h-[130.09%] w-full max-w-none object-cover sm:inset-0 sm:top-0 sm:h-full"
      />
      </div>

      <div className="order-1 z-10 mx-auto w-full px-4 pt-6 pb-6 sm:absolute sm:inset-x-0 sm:top-[calc(12.8%-100px)] sm:p-0 flex max-w-[745px] flex-col items-center gap-4 sm:gap-5 sm:px-4 text-center">
        <div className="rounded-[49px] bg-[linear-gradient(90deg,_#FFF0F2_0%,_#FFFFFF_100%)] px-[9px] py-[7px] shadow-[0_0_0_1px_#FFE0E4]">
          <span className="font-figtree text-[14px] leading-[16px] font-semibold tracking-[-0.56px] text-[#D92640] sm:text-[#EA1D3B]">
            About Us
          </span>
        </div>

        <h1 className="mb-1 font-figtree sm:mb-0 text-[28px] leading-9 font-medium tracking-[-0.56px] text-[#49040E] sm:leading-[1.05] sm:tracking-[-0.96px] sm:text-[#1E0306] lg:text-[48px]">
          We bring the right people together to create{" "}
          <span className="italic" style={{ fontFamily: "var(--font-lora)", color: "#F0596F" }}>
            unforgettable events
          </span>
        </h1>

        <p className="max-w-[492px] font-figtree text-[14px] leading-5 font-normal tracking-[-0.28px] text-[#636363] sm:text-[16px] sm:leading-[1.35] sm:tracking-[-0.32px]">
          Eventory connects customers, vendors, and services to make event planning feel simpler, smoother, and more memorable
        </p>
      </div>
    </section>
  );
}
