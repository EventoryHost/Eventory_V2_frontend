import Image from "next/image";
import Link from "next/link";
import { FEATURED_POST, GRID_POSTS, TOP_RIGHT_POST } from "./BlogsSection";

const CAROUSEL_POSTS = [TOP_RIGHT_POST, ...GRID_POSTS];

function CategoryPill({ category }: { category: string }) {
  return (
    <span className="absolute top-4 left-4 rounded-full bg-white px-3 py-1 font-figtree text-[12px] leading-[18px] font-semibold text-[#6D0917] uppercase">
      {category}
    </span>
  );
}

/** Phone version of the landing page's blogs block (Figma 3890:48516). */
export default function BlogsMobile() {
  return (
    <section className="mt-16 flex w-full flex-col gap-6 md:hidden">
      <div className="flex flex-col gap-2 px-4">
        <p className="font-figtree text-[12px] leading-[18px] font-semibold tracking-[0.5px] text-[#D92640] uppercase">Blogs</p>
        <h2 className="font-figtree text-[24px] leading-8 font-semibold text-[#030303]">Ideas for your next event</h2>
      </div>

      <Link href={FEATURED_POST.href} className="mx-4 flex flex-col overflow-hidden rounded-3xl border border-[#FFEBCC] bg-[#FFFDFA]">
        <div className="relative h-[180px]">
          <Image src={FEATURED_POST.image} alt="" fill sizes="100vw" className="object-cover" />
          <CategoryPill category={FEATURED_POST.category} />
        </div>
        <div className="flex flex-col gap-3 p-4">
          <h3 className="font-figtree text-[20px] leading-7 font-semibold text-[#49040E]">{FEATURED_POST.title}</h3>
          <p className="line-clamp-3 font-figtree text-[14px] leading-5 text-[#3F3F47]">{FEATURED_POST.description}</p>
          <span className="font-figtree text-[14px] leading-5 font-semibold text-[#030303] underline">Read more</span>
          <div className="flex items-center gap-4">
            <span className="relative size-11 shrink-0 overflow-hidden rounded-full bg-[#FFAB01]">
              <Image src={FEATURED_POST.avatar} alt="" fill sizes="44px" className="object-cover" />
            </span>
            <div className="flex flex-col gap-1.5 font-figtree">
              <p className="text-[16px] leading-6 font-semibold text-[#030303]">{FEATURED_POST.author}</p>
              <p className="text-[12px] leading-[18px] font-medium text-[#3F3F47]">{FEATURED_POST.date}</p>
            </div>
          </div>
        </div>
      </Link>

      <ul
        aria-label="More articles"
        className="flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {CAROUSEL_POSTS.map((post) => (
          <li key={post.href} className="flex w-[268px] shrink-0 snap-start">
            <Link href={post.href} className="flex w-full flex-col overflow-hidden rounded-2xl border border-[#F4F4F5] bg-white">
              <div className="relative h-[150px] shrink-0">
                <Image src={post.image} alt="" fill sizes="268px" className="object-cover" />
                <CategoryPill category={post.category} />
              </div>
              <div className="flex flex-1 flex-col gap-2 px-3 pt-3 pb-4 font-figtree">
                <p className="text-[12px] leading-[18px] text-[#71717B]">
                  {post.date} &nbsp;·&nbsp; {post.readTime}
                </p>
                <h3 className="text-[16px] leading-6 font-medium text-[#49040E]">{post.title}</h3>
                <p className="flex-1 text-[14px] leading-5 text-[#71717B]">{post.description}</p>
                <div className="flex items-center gap-2.5">
                  <span className="relative size-8 shrink-0 overflow-hidden rounded-2xl bg-[#FEF5F7]">
                    <Image src={post.avatar} alt="" fill sizes="32px" className="object-cover" />
                  </span>
                  <span className="text-[14px] leading-5 font-semibold text-[#18181B]">{post.author}</span>
                </div>
              </div>
            </Link>
          </li>
        ))}
      </ul>

      <Link href="/blogs" className="mx-auto flex items-center gap-2 font-figtree text-[16px] leading-6 font-semibold text-[#D92640]">
        Read all articles
        {/* eslint-disable-next-line @next/next/no-img-element -- static local SVG */}
        <img src="/images/customer/blogs/arrow-right-brand.svg" alt="" width={20} height={20} />
      </Link>
    </section>
  );
}
