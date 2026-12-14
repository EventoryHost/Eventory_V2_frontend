import Link from "next/link";

// Figma: https://www.figma.com/design/fKzA9Z3TJHMEL93WM31azx/Customer-Side---Final-Dev?node-id=2438-22340
export default function ReadyToBringVisionSection() {
  return (
    <section className="w-full bg-white px-4 py-10 sm:px-6 md:py-16 lg:px-16">
      {/* Phone (Figma 4190:38181 / 4190:38182): photo on top, content below on cream. */}
      <div className="overflow-hidden rounded-[20px] bg-[#FFEFD0] md:hidden">
        <div
          role="img"
          aria-label=""
          className="h-[168px] w-full bg-cover bg-center"
          style={{ backgroundImage: "url(/images/customer/about-us-cta-bg.jpg)" }}
        />
        <div className="flex flex-col gap-4 px-5 py-6">
          <div className="flex flex-col gap-3">
            <h2 className="font-figtree text-[24px] leading-8 font-semibold tracking-[-0.48px] text-[#030303]">
              Ready to bring your vision to life?
            </h2>
            <p className="font-figtree text-[14px] leading-5 font-medium tracking-[-0.14px] text-[#3F3F47]">
              Now that you know who we are, let&apos;s talk about your celebration. Explore curated packages or build something completely custom with us.
            </p>
          </div>
          <div className="flex flex-col gap-3">
            <Link
              href="/packages"
              className="flex items-center justify-center rounded-[34px] bg-[#F0596F] px-6 py-3.5 font-figtree text-[16px] leading-6 font-semibold tracking-[-0.16px] text-white [text-shadow:0_1px_4px_rgba(255,255,255,0.15)]"
            >
              Browse Packages
            </Link>
            <p className="text-center font-figtree text-[12px] leading-[18px] font-medium text-[#3F3F47]">
              Free to browse • No commitments required
            </p>
          </div>
        </div>
      </div>

      <div
        className="relative mx-auto hidden max-w-[1312px] overflow-hidden rounded-[48px] bg-cover bg-center md:block"
        style={{ backgroundImage: "url(/images/customer/about-us-cta-bg.jpg)" }}
      >
        {/* Same fade-to-cream gradient the design uses so the text stays
            readable over the busy table-setting photo without a flat
            overlay hiding the image entirely. */}
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              "linear-gradient(270deg, rgba(255,255,255,0) 19.25%, rgb(255,239,208) 83.9%)",
          }}
        />

        <div className="relative z-10 flex max-w-[692px] flex-col gap-10 px-6 py-12 sm:px-12 sm:py-16">
          <div className="flex flex-col gap-4">
            <h2 className="font-figtree text-[28px] leading-[1.1] font-semibold tracking-[-0.72px] text-[#030303] sm:text-[36px]">
              Ready to bring your vision to life?
            </h2>
            <p className="max-w-[586px] font-figtree text-[16px] leading-[1.35] font-medium tracking-[-0.16px] text-[#3F3F47]">
              Now that you know who we are, let&apos;s talk about your celebration. Explore curated packages or
              build something completely custom with us.
            </p>
          </div>

          <div className="flex flex-col items-start gap-4">
            <Link
              href="/packages"
              className="flex items-center justify-center rounded-[34px] bg-[#F0596F] px-8 py-4 font-figtree text-[16px] font-semibold text-white transition hover:bg-rose-600"
            >
              Browse Packages
            </Link>
            <p className="font-figtree text-[14px] font-medium text-[#3F3F47]">
              Free to browse • No commitments required
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
