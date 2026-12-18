import Image from "next/image";

// Card 2 and card 6 are genuinely duplicates in the design handoff (both
// "Get Paid Fast & Secure", same copy, same icon) — kept as given rather
// than silently "fixed" to a different heading, since that would be
// inventing content not specified.
const STEPS = [
  {
    title: "Reach Thousands of Customers",
    description: "Put your business in front of couples and planners actively looking for vendors like you.",
    image: "/images/customer/become/reach.png",
  },
  {
    title: "Get Paid Fast & Secure",
    description: "Receive secure payments without constantly chasing clients for what you're owed.",
    image: "/images/customer/become/get.png",
  },
  {
    title: "Dedicated Support",
    description: "Our team is here to help you get set up, manage your business, and make the most of the platform.",
    image: "/images/customer/become/dedicated.png",
  },
  {
    title: "Manage Everything in One Place",
    description: "Manage bookings, your calendar, payments, and business insights from a single dashboard.",
    image: "/images/customer/become/manage.png",
  },
  {
    title: "Build Trust & Reputation",
    description: "Verified profiles, genuine reviews, and real customer feedback help you win more business.",
    image: "/images/customer/become/build.png",
  },
  {
    title: "Get Paid Fast & Secure",
    description: "Receive secure payments without constantly chasing clients for what you're owed.",
    image: "/images/customer/become/get.png",
  },
];

export default function WhyChooseSection() {
  return (
    <section className="w-full bg-white px-4 py-10 sm:pt-12 sm:pb-16 sm:px-6 lg:px-16">
      <div className="mx-auto max-w-[1320px]">
        <p className="font-figtree text-[12px] leading-[18px] font-semibold tracking-[0.05em] text-[#D92640] uppercase sm:text-[13px] sm:text-[#EA1D3B]">
          Why Choose Eventory
        </p>
        <h2 className="mt-2 font-figtree text-[24px] leading-8 font-semibold tracking-[-0.5px] text-[#030303] sm:text-[36px] sm:leading-[44px] sm:font-bold sm:tracking-[-0.72px]">
          Our Step-by-Step Platform Process
        </h2>

        <div className="mt-6 grid grid-cols-1 gap-3 sm:mt-10 sm:gap-[33px] sm:grid-cols-2 lg:grid-cols-3">
          {STEPS.map((step, index) => (
            <div
              key={`${step.title}-${index}`}
              className="flex w-full items-center gap-4 rounded-2xl border border-[#FFE4B2] bg-white p-4 sm:max-w-[414px] sm:flex-col sm:items-stretch sm:gap-0 sm:rounded-[24px] sm:p-6"
            >
              <div className="relative size-[88px] shrink-0 sm:h-[178px] sm:w-full sm:max-w-[304px]">
                <Image src={step.image} alt="" fill className="object-contain" />
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-1 sm:block">
                <h3 className="font-figtree text-[16px] leading-6 font-semibold text-[#49040E] sm:mt-5 sm:text-[20px] sm:leading-[28px] sm:font-bold sm:text-[#1E0306]">
                  {step.title}
                </h3>
                <p className="font-figtree text-[14px] leading-5 font-medium text-[#3F3F47] sm:mt-2 sm:text-[16px] sm:leading-[24px]">
                  {step.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
