import Image from "next/image";

// Figma 3641:62823 — three stat cards; illustration boxes are positioned
// from each card's top/right edge, as in the design.
const STATS = [
  {
    value: "95%+",
    label: "Satisfaction Rate",
    image: "/images/customer/events/stat-satisfaction.png",
    imageClass: "top-[51px] right-[10%] w-[37.5%]",
  },
  {
    value: "50+",
    label: "Event Delivered",
    image: "/images/customer/events/stat-events.png",
    imageClass: "top-[23px] right-[4.7%] w-[44.6%]",
  },
  {
    value: "300+",
    label: "Verified Vendors",
    image: "/images/customer/events/stat-vendors.png",
    imageClass: "top-[50px] right-[4.5%] w-[38.2%]",
  },
];

export default function HappyCustomersStats() {
  return (
    <div className="mx-auto mt-16 w-full max-w-[1440px] px-4 sm:px-6 lg:px-16">
      <section className="relative w-full overflow-hidden rounded-[44px]">
        <Image
          src="/images/customer/events/happy-customers-confetti.jpg"
          alt=""
          fill
          sizes="(min-width: 1440px) 1312px, 100vw"
          // Figma 3641:62931 shows the lower, confetti-only part of the photo, mirrored.
          className="-scale-x-100 object-cover object-[50%_78%]"
        />

        <div className="relative z-10 flex flex-col gap-8 p-8 lg:p-12">
          <h2 className="font-figtree text-[28px] leading-[1.1] font-bold tracking-[-0.02em] text-[#1E0306] lg:text-[36px]">
            Delhi NCR&rsquo;s most trusted marketplace
          </h2>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            {STATS.map((stat) => (
              <div
                key={stat.label}
                className="relative h-[212px] overflow-hidden rounded-[24px] border border-[#FFEACC] bg-white"
              >
                <div className="absolute top-6 left-8 z-10">
                  <p className="font-figtree text-[48px] leading-[1.1] font-bold tracking-[-0.02em] text-[#1E0306]">
                    {stat.value}
                  </p>
                  <p className="mt-[13px] font-figtree text-[20px] leading-[30px] font-semibold tracking-[-0.01em] whitespace-nowrap text-[#1E0306]">
                    {stat.label}
                  </p>
                </div>

                <Image
                  src={stat.image}
                  alt=""
                  width={400}
                  height={400}
                  className={`absolute h-auto ${stat.imageClass}`}
                />
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
