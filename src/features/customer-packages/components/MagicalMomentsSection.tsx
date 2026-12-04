import Image from "next/image";
import type { MagicalMomentsBlock } from "../types";
import PackagePromoCard from "./PackagePromoCard";
import PlaceholderMedia from "./PlaceholderMedia";
import ScrollableRow from "./ScrollableRow";

export default function MagicalMomentsSection({ data }: { data: MagicalMomentsBlock }) {
  return (
    <section className="w-full bg-[#EAF2FF] py-12 sm:py-16 lg:py-20">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-16">
        {/* One frame for the whole section: the collage up top, the package
            cards below it, both inside the same bordered/shadowed shape —
            previously two separate pieces (a bordered image, then a bare
            row of cards sitting directly on the section background). */}
        <div className="relative overflow-hidden rounded-2xl border-4 border-white bg-[#EAF2FF] shadow-2xl sm:rounded-[32px] lg:border-8">
          <div className="relative h-[260px] w-full sm:h-[420px] lg:h-[540px]">
            {data.campaignImage ? (
              <Image
                src={data.campaignImage}
                alt={data.title}
                fill
                sizes="100vw"
                className="object-cover"
              />
            ) : (
              <PlaceholderMedia seed={3} className="absolute inset-0" />
            )}

          </div>

          <ScrollableRow contentClassName="px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
            {data.packages.map((item, i) => (
              <PackagePromoCard key={item.id} item={item} seed={i} variant="campaign" />
            ))}
          </ScrollableRow>
        </div>
      </div>
    </section>
  );
}
