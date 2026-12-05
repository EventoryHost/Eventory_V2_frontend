import Image from "next/image";

// Desktop: Figma 3641:62823 — illustration boxes positioned from each card's
// top/right edge. Phone: Figma 3641:63279 (stacked 113px cards, with its own
// label for the first card) — the `max-sm` part of each imageClass.
const STATS = [
  {
    value: "95%+",
    label: "Satisfaction Rate",
    mobileLabel: "Customer Satisfaction",
    image: "/images/customer/events/stat-satisfaction.png",
    imageClass:
      "top-2 right-0 h-[109px] w-[125px] object-cover sm:top-[51px] sm:right-[10%] sm:h-auto sm:w-[37.5%] sm:object-fill",
  },
  {
    value: "50+",
    label: "Event Delivered",
    mobileLabel: "Event Delivered",
    image: "/images/customer/events/stat-events.png",
    imageClass:
      "top-2 right-2.5 h-[101px] w-[113px] object-cover sm:top-[23px] sm:right-[4.7%] sm:h-auto sm:w-[44.6%] sm:object-fill",
  },
  {
    value: "300+",
    label: "Verified Vendors",
    mobileLabel: "Verified Vendors",
    image: "/images/customer/events/stat-vendors.png",
    imageClass:
      "top-1.5 right-2.5 h-[101px] w-[111px] object-cover sm:top-[50px] sm:right-[4.5%] sm:h-auto sm:w-[38.2%] sm:object-fill",
  },
];

export default function HappyCustomersStats() {
  return (
    <div className="mx-auto mt-16 w-full max-w-[1440px] px-0 sm:px-6 lg:px-16">
      <section className="relative w-full overflow-hidden rounded-none bg-[#FFF7EC] sm:rounded-[44px]">
        {/* Phone (Figma 3641:63279): confetti-only part of the photo (just below the bunting),
            positioned like the design's strip, plus a cream fade over the top 200px. */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden sm:hidden">
          <Image
            src="/images/customer/events/happy-customers-confetti.jpg"
            alt=""
            width={1400}
            height={933}
            sizes="1400px"
            className="absolute -top-[190px] -left-[1010px] max-w-none"
          />
        </div>
        <div className="pointer-events-none absolute top-0 left-0 h-[200px] w-full bg-gradient-to-l from-white/0 to-[#FFFBF5] sm:hidden" />
        <Image
          src="/images/customer/events/happy-customers-confetti.jpg"
          alt=""
          fill
          sizes="(min-width: 1440px) 1312px, 100vw"
          // Figma 3641:62931 shows the lower, confetti-only part of the photo, mirrored.
          className="hidden -scale-x-100 object-cover object-[50%_78%] sm:block"
        />

        <div className="relative z-10 flex flex-col gap-5 p-4 sm:gap-8 sm:p-8 lg:p-12">
          <h2 className="font-figtree text-[20px] leading-7 font-semibold text-[#030303] sm:text-[28px] sm:leading-[1.1] sm:font-bold sm:tracking-[-0.02em] sm:text-[#1E0306] lg:text-[36px]">
            <span className="sm:hidden">Delhi NCR most trusted marketplace.</span>
            <span className="hidden sm:inline">Delhi NCR&rsquo;s most trusted marketplace</span>
          </h2>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            {STATS.map((stat) => (
              <div
                key={stat.label}
                className="relative h-[113px] overflow-hidden rounded-[24px] border border-[#FFEACC] bg-white sm:h-[212px]"
              >
                <div className="absolute top-6 left-6 z-10 sm:left-8">
                  <p className="font-figtree text-[32px] leading-[1.1] font-bold tracking-[-0.02em] text-[#1E0306] sm:text-[48px]">
                    {stat.value}
                  </p>
                  <p className="mt-[13px] font-figtree text-[14px] leading-[18px] font-semibold tracking-[-0.01em] whitespace-nowrap text-[#1E0306] sm:text-[20px] sm:leading-[30px]">
                    <span className="sm:hidden">{stat.mobileLabel}</span>
                    <span className="hidden sm:inline">{stat.label}</span>
                  </p>
                </div>

                <Image
                  src={stat.image}
                  alt=""
                  width={400}
                  height={400}
                  className={`absolute ${stat.imageClass}`}
                />
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
