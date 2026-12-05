import Link from "next/link";

const DIR = "/images/customer/ready-mobile";

/**
 * Phone version of the landing page's closing banner (Figma 3890:48561). The
 * artwork is drawn in the design's 358 x 176 box so it scales as one piece.
 */
export default function ReadyToPlanMobile({ href }: { href: string }) {
  return (
    <section className="mt-16 w-full px-4 md:hidden">
      <div className="mx-auto flex max-w-[420px] flex-col overflow-hidden rounded-3xl bg-gradient-to-l from-white/0 to-[#FFEFD0]">
        <div className="flex flex-col gap-3 px-5 pt-5">
          <div className="flex flex-col gap-2">
            <h2 className="font-figtree text-[20px] leading-7 font-semibold tracking-[-0.4px] text-[#030303]">
              Ready to plan your perfect Event?
            </h2>
            <p className="font-figtree text-[12px] leading-[18px] font-medium tracking-[-0.12px] text-[#3F3F47]">
              Corporate event planning made better with verified vendors’ coordination, a dedicated event manager, and
              professional on-ground execution.
            </p>
          </div>
          <Link
            href={href}
            className="flex items-center justify-center rounded-[34px] bg-[#F0596F] px-4 py-3 font-figtree text-[14px] leading-5 font-semibold tracking-[-0.14px] text-white"
          >
            Get started - It’s Free
          </Link>
          <p className="text-center font-figtree text-[11px] leading-4 font-medium text-[#3F3F47]">
            100% free to Browse • Instant access
          </p>
        </div>

        <svg viewBox="0 0 358 176" role="img" aria-label="Excited customers" className="block w-full">
          <image
            href={`${DIR}/blob-pink.svg`}
            x={-111.1}
            y={-109.175}
            width={222.2}
            height={218.35}
            preserveAspectRatio="none"
            transform="translate(296.04 145.78) rotate(18.88)"
          />
          <image href={`${DIR}/blob-blue.svg`} x={-18.55} y={53.1} width={250.25} height={374.55} preserveAspectRatio="none" />
          <image
            href={`${DIR}/man.webp`}
            x={-132.502}
            y={-107.59}
            width={265.004}
            height={215.183}
            preserveAspectRatio="xMidYMid slice"
            transform="translate(252.67 113.09) rotate(-155.4) scale(1 -1)"
          />
          <image href={`${DIR}/woman.webp`} x={-2.05} y={54.2} width={224.373} height={149.6} preserveAspectRatio="xMidYMid slice" />
        </svg>
      </div>
    </section>
  );
}
