"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Drives the "how it works" step change shared by the desktop and phone showcases:
 * the old step's content fades out, the background shells morph into the new
 * layout (overlapping the end of the fade), then the new content rises in.
 *
 * Timings are in ms. Autoplay is slower and softer than a tap on a tab.
 */
const AUTO = { exit: 200, lead: 100, morph: 700, start: 360 };
const CLICK = { exit: 120, lead: 40, morph: 450, start: 220 };
const INSTANT = { exit: 0, lead: 0, morph: 0, start: 0 };

export type StepState = "in" | "out" | "off";

export function useStepTransition(count: number, reducedMotion: boolean | null) {
  const [active, setActive] = useState(0);
  const [shellStep, setShellStep] = useState(0); // layout the shells currently show
  const [entered, setEntered] = useState<number | null>(0); // step whose content is visible
  const [leaving, setLeaving] = useState<number | null>(null); // step whose content is fading out
  const activeRef = useRef(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  const goTo = useCallback(
    (next: number, byUser: boolean) => {
      const prev = activeRef.current;
      if (next === prev) return;
      activeRef.current = next;
      timers.current.forEach(clearTimeout);
      timers.current = [];
      const t = reducedMotion ? INSTANT : byUser ? CLICK : AUTO;
      stageRef.current?.style.setProperty("--hiw-morph", `${t.morph}ms`);
      stageRef.current?.style.setProperty("--hiw-exit", `${t.exit}ms`);
      setActive(next);
      setLeaving(prev);
      setEntered(null);
      timers.current.push(
        setTimeout(() => setLeaving(null), t.exit),
        setTimeout(() => setShellStep(next), t.lead),
        setTimeout(() => setEntered(next), t.start),
      );
    },
    [reducedMotion],
  );

  const step = useCallback(
    (delta: number, byUser: boolean) => goTo((activeRef.current + delta + count) % count, byUser),
    [goTo, count],
  );

  const stateOf = (i: number): StepState => (i === entered ? "in" : i === leaving ? "out" : "off");

  return { active, shellStep, stateOf, goTo, step, stageRef };
}

/** clip-path that shows only the rectangle `rect`, `inset` px smaller on every side. */
export function clipRect(
  [x, y, w, h]: [number, number, number, number],
  inset: number,
  stageW: number,
  stageH: number,
  radius: number,
) {
  const r = Math.max(radius - inset, Math.min(radius, 12));
  return `inset(${y + inset}px ${stageW - x - w + inset}px ${stageH - y - h + inset}px ${x + inset}px round ${r}px)`;
}
