"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";

// Amplify rejects blank values, so non-prod branches use a placeholder such as "off" — only a real GTM-XXXXXXX ID loads GTM.
const rawGtmId = process.env.NEXT_PUBLIC_GTM_ID?.trim();
const GTM_ID = rawGtmId && /^GTM-[A-Z0-9]+$/i.test(rawGtmId) ? rawGtmId : undefined;

// Checkout and payment pages (where the purchase and lead conversions fire) keep
// loading GTM straight away so a conversion is never at the mercy of a late script.
const CONVERSION_CRITICAL_PATHS = ["/booking-summary", "/contact", "/payment", "/booking-success"];

// Only Google Tag Manager is loaded in code; GA4, Google Ads and Meta Pixel are configured inside GTM.
//
// Performance (PM-approved): everywhere else GTM waits for the page's load event
// and a quiet moment ("lazyOnload"). GTM, GA4 and the Meta Pixel cost ~660 ms of
// main-thread time, which was dragging mobile PageSpeed down ~20 points. Nothing
// is lost: events the site pushes to window.dataLayer before GTM arrives are queued
// and processed when it loads. The only difference is that a visitor who leaves
// within a second or two may not be counted.
export default function TrackingScripts() {
  const pathname = usePathname();
  if (!GTM_ID || pathname?.startsWith("/dashboard")) return null;

  const isConversionCritical = CONVERSION_CRITICAL_PATHS.some(
    (path) => pathname === path || pathname?.startsWith(`${path}/`),
  );

  return (
    <>
      <Script id="gtm-loader" strategy={isConversionCritical ? "afterInteractive" : "lazyOnload"}>
        {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','${GTM_ID}');`}
      </Script>
      <noscript>
        <iframe
          src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
          height="0"
          width="0"
          style={{ display: "none", visibility: "hidden" }}
        />
      </noscript>
    </>
  );
}
