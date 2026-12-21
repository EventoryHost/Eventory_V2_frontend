import type { NextConfig } from "next";
import os from "os";

// Generate all possible local network IPs & subnets dynamically so mobile devices on any Wi-Fi/Hotspot are allowed
const generateAllowedDevOrigins = (): string[] => {
  const origins = new Set<string>([
    "*",
    "*.local",
    "localhost",
    "127.0.0.1",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
  ]);

  // Common subnets (0..254 for 192.168.0.x, 192.168.1.x, 192.168.2.x, 192.168.29.x, 192.168.43.x, 172.20.10.x, etc.)
  const commonSubnets = [
    "192.168.0",
    "192.168.1",
    "192.168.2",
    "192.168.29",
    "192.168.43",
    "192.168.8",
    "172.20.10",
    "10.0.0",
  ];

  try {
    const interfaces = os.networkInterfaces();
    for (const name of Object.keys(interfaces)) {
      for (const iface of interfaces[name] || []) {
        if (iface.family === "IPv4" && !iface.internal) {
          const parts = iface.address.split(".");
          if (parts.length === 4) {
            const activeSubnet = `${parts[0]}.${parts[1]}.${parts[2]}`;
            if (!commonSubnets.includes(activeSubnet)) {
              commonSubnets.push(activeSubnet);
            }
          }
        }
      }
    }
  } catch (e) {
    // Ignore fallback
  }

  for (const subnet of commonSubnets) {
    for (let i = 1; i <= 254; i++) {
      const ip = `${subnet}.${i}`;
      origins.add(ip);
      origins.add(`http://${ip}`);
      origins.add(`http://${ip}:3000`);
      origins.add(`https://${ip}`);
      origins.add(`https://${ip}:3000`);
    }
  }

  return Array.from(origins);
};

const nextConfig: NextConfig = {
  allowedDevOrigins: generateAllowedDevOrigins(),
  // Performance: files in /public were served with a 5 second cache lifetime,
  // so every visit re-downloaded ~1.5 MB of images (PageSpeed "Use efficient
  // cache lifetimes"). 30 days + a day of stale-while-revalidate. If you ever
  // replace one of these files in place, give the new file a new name so
  // returning visitors don't keep the old copy.
  async headers() {
    const longCache = [{ key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=86400" }];
    return [{ source: "/images/:path*", headers: longCache }];
  },
  // Legacy URLs from the old Eventory site that Google still crawls (reported as
  // 404 in Search Console). Old vendor/gallery IDs don't map to the new IDs, so
  // they go to the closest listing page. Permanent so Google drops the old URLs.
  async redirects() {
    const permanent = true;
    return [
      { source: "/SearchPage", destination: "/vendors", permanent },
      { source: "/allVendors", destination: "/vendors", permanent },
      { source: "/vendorDetails/:path*", destination: "/vendors", permanent },
      { source: "/gallery/:path*", destination: "/vendors", permanent },
      { source: "/EventType", destination: "/events", permanent },
      { source: "/EventListing", destination: "/events", permanent },
      { source: "/customerlogin", destination: "/login", permanent },
      { source: "/customerloginnew", destination: "/login", permanent },
      { source: "/customersignup", destination: "/signup", permanent },
      { source: "/about", destination: "/about-us", permanent },
      { source: "/business", destination: "/become-a-vendor", permanent },
    ];
  },
  images: {
    // Optimized images (/_next/image) were revalidated every 4 hours; their
    // source URLs are unique per upload, so a month is safe.
    minimumCacheTTL: 2592000,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "d1u34m45xfa3ar.cloudfront.net",
      },
      {
        protocol: "https",
        hostname: "dkuacgndftndz.cloudfront.net",
      },
      {
        // Prod CloudFront distribution — dev/prod use separate CDN domains.
        protocol: "https",
        hostname: "d2mpjhtg0p589t.cloudfront.net",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        // Some packages' photos were saved as Slack file links; without this
        // the whole page crashes with next/image's unconfigured-host error.
        protocol: "https",
        hostname: "files.slack.com",
      },
      {
        // Seen in real backend test/seed data (e.g. a promo card's image
        // field set to a picsum.photos placeholder) — allowlisted so those
        // real records render instead of crashing next/image.
        protocol: "https",
        hostname: "picsum.photos",
      },
      {
        // The raw production S3 bucket URL — some real records (e.g. a
        // Decorator package's uploaded image) resolve to this instead of
        // going through the CloudFront distributions above. Same bucket
        // name as APP_AWS_S3_BUCKET_NAME's "prod" variant.
        protocol: "https",
        hostname: "eventory-bucket-prod.s3.ap-south-1.amazonaws.com",
      },
      {
        // Non-prod counterpart of the bucket above (matches AWS_S3_BUCKET_NAME
        // used elsewhere in this repo/backend, "eventory-bucket") — allowlisted
        // preemptively so a dev/test-seeded image doesn't hit the same crash.
        protocol: "https",
        hostname: "eventory-bucket.s3.ap-south-1.amazonaws.com",
      },
      {
        // Web-assets bucket (e.g. the WhatsApp/Interakt template images under
        // /assets/interakt/ — "Romantic Room Decor+1.png"). Package photos can
        // point here, and without the entry next/image crashes the whole page.
        protocol: "https",
        hostname: "eventory-web-prod.s3.ap-south-1.amazonaws.com",
      },
    ],
  },
  env: {
    APP_AWS_REGION: process.env.APP_AWS_REGION,
    APP_AWS_ACCESS_KEY_ID: process.env.APP_AWS_ACCESS_KEY_ID,
    APP_AWS_SECRET_ACCESS_KEY: process.env.APP_AWS_SECRET_ACCESS_KEY,
    APP_AWS_S3_BUCKET_NAME: process.env.APP_AWS_S3_BUCKET_NAME,
    CLOUDFRONT_DOMAIN: process.env.CLOUDFRONT_DOMAIN,
  },
};

export default nextConfig;
