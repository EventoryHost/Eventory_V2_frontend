// Shown while /packages/browse streams in its (dynamic, per-request) content.
//
// Without this, the first paint had the navbar, an EMPTY <main> and the footer
// (the page content arrives ~100 KB later in the same response), so the footer
// sat near the top of the screen and was then pushed ~2,200px down when the
// grid appeared — a 0.409 Cumulative Layout Shift. This placeholder uses the
// same frame as PackageListingContent (min-h-screen, same container and
// sidebar width), so the footer starts below the fold and nothing visible
// moves when the real page replaces it.
export default function PackageBrowseLoading() {
  return (
    <div className="min-h-screen bg-[#fafafa]" aria-busy="true" aria-label="Loading packages">
      <div className="mx-auto flex w-full max-w-[1440px] gap-8 px-4 pt-8 pb-16 sm:px-6 lg:px-16">
        <div className="hidden w-[292px] shrink-0 lg:block">
          <div className="h-[560px] animate-pulse rounded-2xl border border-black/5 bg-neutral-subtle/40" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-col gap-6">
            <div className="h-12 animate-pulse rounded-[14px] bg-neutral-subtle/40" />
            <div className="h-10 animate-pulse rounded-full bg-neutral-subtle/40" />
            <div className="h-8 w-48 animate-pulse rounded-lg bg-neutral-subtle/40" />
          </div>

          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="h-[500px] animate-pulse rounded-2xl border border-black/5 bg-neutral-subtle/40" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
