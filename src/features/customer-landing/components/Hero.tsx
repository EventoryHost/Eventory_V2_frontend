import HeroHeading from "./HeroHeading";
import HeroSubtext from "./HeroSubtext";
import HeroSearch from "./HeroSearch";
import ExploreEvents from "./ExploreEvents";
import BrowseVendors from "./BrowseVendors";
import PackagesCarousel from "./PackagesCarousel";
import HowEventoryWorks from "./HowEventoryWorks";
import NeedHelpBanner from "./NeedHelpBanner";
import WhyChooseEventory from "./WhyChooseEventory";
import CorporateEventsBanner from "./CorporateEventsBanner";
import BrandsBar from "./BrandsBar";
import ReviewsCarousel from "./ReviewsCarousel";
import ReelsCarousel from "./ReelsCarousel";
import BlogsSection from "./BlogsSection";
import BlogsMobile from "./BlogsMobile";
import ReadyToPlanMobile from "./ReadyToPlanMobile";
import ReadyToPlanBanner from "./ReadyToPlanBanner";

const Hero = () => {
  return (
    <section className="relative isolate w-full overflow-hidden pb-10">
      {/*
        Design team's pre-composed gradient-spot background — see
        hero-bg.svg. The server markup has this flush at inset-x-0/top-0
        with zero padding/margin above it (verified directly against the
        rendered HTML), so a visible pale strip here isn't a CSS gap — it's
        the asset's own top rows being a light/cream color that blends into
        the page background. Shifted up via a negative `top` (clipped by
        this section's `overflow-hidden`) to crop that strip out of view;
        tweak the -Npx value below if it's still showing or now shows too
        much of the image cut off.
      */}
      {/*
        Performance: this is the page's LCP element. hero-bg.svg was an SVG
        wrapping a 110 KB base64 PNG; hero-bg.webp is the same artwork (max
        pixel difference 5/255) at ~3 KB. fetchPriority="high" tells the
        browser to fetch it ahead of everything else, and width/height give it
        its intrinsic ratio up front.
      */}
      {/* eslint-disable-next-line @next/next/no-img-element -- decorative background; plain img keeps the exact -top-20 crop */}
      <img
        src="/images/customer/hero-bg.webp"
        alt=""
        aria-hidden="true"
        width={1440}
        height={557}
        fetchPriority="high"
        decoding="async"
        className="pointer-events-none absolute inset-x-0 -top-20 -z-10 w-full object-cover"
      />

      <div className="px-4 pt-6 sm:px-6 sm:pt-8 lg:px-16 lg:pt-10">
        <div className="relative z-10">
          <HeroHeading />
          <HeroSubtext />
          <HeroSearch />
        </div>
      </div>
      <ExploreEvents />
      <BrowseVendors />
      <PackagesCarousel />
      <HowEventoryWorks />
      <NeedHelpBanner />
      <WhyChooseEventory />
      <CorporateEventsBanner />
      <BrandsBar />
      <ReviewsCarousel />
      <ReelsCarousel />
      {/* Phones have their own blogs block and closing banner. */}
      <BlogsMobile />
      <div className="hidden md:block">
        <BlogsSection />
      </div>
      <ReadyToPlanMobile href="/packages/browse" />
      <div className="mx-auto hidden w-full max-w-[1440px] px-4 sm:px-6 md:block lg:px-16">
        <ReadyToPlanBanner primaryHref="/packages/browse" />
      </div>
    </section>
  );
};

export default Hero;
