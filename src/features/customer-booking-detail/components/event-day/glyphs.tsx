/**
 * The small status glyphs of the Booking Details design (Figma "Booking
 * Management": vendor stepper, timeline rail, event strip, payment stepper),
 * drawn with the exact geometry and colours of the Figma vectors.
 */

/** Vendor stepper — a finished step (Figma "Done", 24px, success green). */
export function StepDone({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M12 2C17.5228 2 22 6.47715 22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2ZM16.0303 8.96973C15.7374 8.67683 15.2626 8.67683 14.9697 8.96973L12.7344 11.2041L10.5 13.4395L9.03027 11.9697C8.73738 11.6768 8.26262 11.6768 7.96973 11.9697C7.67683 12.2626 7.67683 12.7374 7.96973 13.0303L9.96973 15.0303C10.2626 15.3232 10.7374 15.3232 11.0303 15.0303L16.0303 10.0303C16.3232 9.73738 16.3232 9.26262 16.0303 8.96973Z"
        fill="#00A63E"
      />
    </svg>
  );
}

/** Vendor stepper — the step in progress (Figma "Current", 20px, warning amber). */
export function StepCurrent({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden>
      <rect x="1" y="1" width="18" height="18" rx="9" stroke="#E17100" strokeWidth="2" />
      <circle cx="10" cy="10" r="4" fill="#E17100" />
    </svg>
  );
}

/** Vendor stepper — a step still to come (Figma "Upcoming": 20px ring). */
export function StepUpcoming() {
  return <span aria-hidden className="block size-5 shrink-0 rounded-full border-[1.5px] border-[#9F9FA9] bg-white" />;
}

/** Timeline rail — a reached step (Figma "Node", 24px coral with a tick). */
export function RailDone() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect width="24" height="24" rx="12" fill="#F0596F" />
      <path d="M6.85714 12L10.2857 15.4286L17.1429 8.57143" strokeWidth="2.14286" strokeLinecap="round" strokeLinejoin="round" stroke="#FAFAFA" />
    </svg>
  );
}

/** Timeline rail — the step in progress (Figma "Step node", coral ring with a dot). */
export function RailNow() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect x="1.2" y="1.2" width="21.6" height="21.6" rx="10.8" stroke="#F0596F" strokeWidth="2.4" />
      <circle cx="12" cy="12" r="4.8" fill="#F0596F" />
    </svg>
  );
}

/** Timeline rail — a step not reached yet (grey ring). */
export function RailNext() {
  return <span aria-hidden className="block size-6 shrink-0 rounded-full border-[1.8px] border-[#9F9FA9] bg-white" />;
}

/** "Locked in" status tick (Figma "Icon / ok", 14px, success text green). */
export function OkTick({ className = "" }: { className?: string }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden className={className}>
      <path d="M12.25 7C12.25 9.8995 9.8995 12.25 7 12.25C4.10051 12.25 1.75 9.8995 1.75 7C1.75 4.10051 4.10051 1.75 7 1.75C9.8995 1.75 12.25 4.10051 12.25 7Z" strokeWidth="1.16667" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor" />
      <path d="M4.95833 7.29167L6.41667 8.75L9.04167 5.83333" strokeWidth="1.16667" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor" />
    </svg>
  );
}

/**
 * Event strip status icon — the shape carries the state (Figma ED / Event
 * group): ring = upcoming, ring with a dot = live, tick = ended.
 */
export function EventStateIcon({ state }: { state: "upcoming" | "live" | "ended" }) {
  if (state === "ended") return <RailDone />;
  if (state === "live") return <RailNow />;
  return <span aria-hidden className="block size-6 shrink-0 rounded-full border-[1.8px] border-[#9F9FA9]" />;
}
