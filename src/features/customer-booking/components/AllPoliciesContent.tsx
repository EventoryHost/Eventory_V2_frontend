export type AllPoliciesContentProps = {
  policies: { id: string; title: string; description: string }[];
  /** Eventory's refund windows for this booking, or null if the event date isn't known. */
  cancellationTiers?: { freeUntil: string; halfUntil: string } | null;
};

const ROW = "flex items-baseline justify-between gap-3 py-1.5 font-figtree text-[14px] leading-5";

export default function AllPoliciesContent({ policies, cancellationTiers = null }: AllPoliciesContentProps) {
  // The vendor's written cancellation text sits under the tier table; every
  // other policy is a heading + paragraph (Figma 3642:125385).
  const written = policies.find((policy) => policy.id === "policy-cancellation");
  const others = policies.filter((policy) => policy.id !== "policy-cancellation");

  if (!cancellationTiers && policies.length === 0) {
    return (
      <p className="font-figtree text-[14px] font-normal leading-[22.75px] text-[#71717B]">
        No policies have been added for this package yet.
      </p>
    );
  }

  return (
    <div className="flex w-full max-w-[586px] flex-col gap-5">
      {(cancellationTiers || written) && (
        <div className="flex flex-col gap-2">
          <h4 className="font-figtree text-[14px] leading-5 font-semibold text-[#030303]">Cancellation</h4>
          {cancellationTiers && (
            <div className="flex flex-col gap-1.5">
              <div className={ROW}>
                <span className="text-[#3F3F47]">Until {cancellationTiers.freeUntil}</span>
                <span className="text-[#030303]">Free cancellation</span>
              </div>
              <div className={ROW}>
                <span className="text-[#3F3F47]">Until {cancellationTiers.halfUntil}</span>
                <span className="text-[#030303]">50% refund</span>
              </div>
              <div className={ROW}>
                <span className="text-[#3F3F47]">After that</span>
                <span className="text-[#030303]">No refund</span>
              </div>
            </div>
          )}
          {written && (
            <p className="font-figtree text-[14px] font-normal leading-[22.75px] whitespace-pre-line text-[#3F3F47]">
              {written.description}
            </p>
          )}
        </div>
      )}

      {others.map((policy) => (
        <div key={policy.id} className="flex flex-col gap-2">
          <h4 className="font-figtree text-[14px] leading-5 font-semibold text-[#030303]">{policy.title}</h4>
          <p className="font-figtree text-[14px] font-normal leading-[22.75px] whitespace-pre-line text-[#3F3F47]">
            {policy.description}
          </p>
        </div>
      ))}
    </div>
  );
}
