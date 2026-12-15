import Image from "next/image";

const STEPS = [
  {
    number: "1",
    image: "/images/customer/step1.png",
    title: "Tell us what you need",
    description:
      "Share your event type, location, and date. Browse curated packages tailored to your requirements.",
  },
  {
    number: "2",
    image: "/images/customer/step2.png",
    title: "Compare & Add to cart",
    description:
      "See transparent pricing, real reviews, and detailed inclusions. Add your favorites to cart.",
  },
  {
    number: "3",
    image: "/images/customer/step3.png",
    title: "Book & Celebrate",
    description:
      "Confirm your booking with our secure process. We handle coordination with vendors.",
  },
];

export default function HowEventoryWorks() {
  return (
    <section className="mx-auto mt-16 w-full max-w-[1440px] px-4 sm:px-6 lg:px-16">
      <span className="font-figtree text-[13px] font-bold uppercase tracking-wider text-[#F0596F] max-md:block max-md:text-[12px] max-md:leading-[18px] max-md:font-semibold max-md:tracking-[0.5px] max-md:text-[#D92640]">
        How eventory works
      </span>
      <h2 className="mt-2 font-figtree font-semibold text-brand-950 text-[28px] sm:text-[32px] leading-[1.2] tracking-[-0.02em] max-md:text-[24px] max-md:leading-8 max-md:tracking-normal max-md:text-[#030303]">
        Our Step-by-Step Platform Process
      </h2>

      {/* Phones: compact rows with the image beside the text (Figma 3890:48188). */}
      <div className="mt-8 grid grid-cols-1 gap-8 max-md:mt-6 max-md:gap-6 md:grid-cols-3">
        {STEPS.map((step) => (
          <div key={step.number} className="flex flex-col gap-4 max-md:flex-row max-md:items-start">
            <div className="relative aspect-square w-full max-w-[424px] overflow-hidden rounded-[28px] border-4 border-[#FFF0DB] bg-white max-md:size-[120px] max-md:shrink-0 max-md:rounded-3xl">
              <Image
                src={step.image}
                alt={step.title}
                fill
                sizes="(min-width: 768px) 33vw, 112px"
                className="object-cover"
              />
              <span
                className="absolute -bottom-1 -left-1 flex h-14 min-w-14 items-center justify-center rounded-[50px] bg-[#FFF0DB] px-3 py-[1px] font-figtree text-[20px] font-bold text-[#3C060D] max-md:size-11 max-md:min-w-11 max-md:px-0 max-md:text-[#49040E]"
              >
                {step.number}
              </span>
            </div>

            <div className="flex min-w-0 flex-col gap-2">
              <h3 className="font-figtree text-[18px] font-bold text-[#F0596F] max-md:text-[20px] max-md:leading-7 max-md:font-semibold max-md:text-[#D92640]">
                {step.title}
              </h3>
              <p className="font-figtree text-[14px] font-normal leading-[1.5] text-body-secondary max-md:leading-5 max-md:font-medium max-md:text-[#030303]">
                {step.description}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
