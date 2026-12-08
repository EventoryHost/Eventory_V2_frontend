"use client";

import { useSyncExternalStore } from "react";

/** Tailwind's `lg`: the two-column desktop layout starts here; below it is the phone/tablet column. */
const DESKTOP_QUERY = "(min-width: 1024px)";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(DESKTOP_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/**
 * Whether the booking page is on its desktop layout. The phone/tablet
 * layout puts the payments between the event details and the packages, so
 * it's a different order of the same parts, not just restyling — rendering
 * one or the other keeps the DOM (and keyboard) order the same as what's
 * on screen. The server render (and hydration) assumes desktop; the page's
 * content only appears after its data loads on the client anyway.
 */
export function useIsDesktop() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(DESKTOP_QUERY).matches,
    () => true
  );
}
