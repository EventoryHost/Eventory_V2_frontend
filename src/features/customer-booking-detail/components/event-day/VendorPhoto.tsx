/**
 * A photo a vendor uploaded on the day (setup proof, a reply to a request).
 * Deliberately a plain <img>, not next/image: these URLs come from the
 * vendor app and can be on any host, and next/image throws — taking the
 * whole page down — for a host missing from next.config's remotePatterns.
 */
export default function VendorPhoto({ src, alt = "", className = "" }: { src: string; alt?: string; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- vendor-uploaded URL on an unknown host (see above)
    <img src={src} alt={alt} loading="lazy" decoding="async" className={`object-cover ${className}`} />
  );
}
