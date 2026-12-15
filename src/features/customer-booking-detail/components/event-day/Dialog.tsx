"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";

/**
 * The page's modals and side sheets, on the native <dialog> element (as the
 * design prototype is): showModal() gives the top layer, a focus trap,
 * Escape-to-close and focus returning to whatever opened it, for free.
 * Adds what the element doesn't: the page behind stops scrolling, a click on
 * the backdrop closes it, and Escape routes through onClose so React state
 * stays the source of truth.
 *
 * variant "sheet"  — full-height panel from the right (Your packages, All payments)
 * variant "modal"  — centred card; a bottom sheet on phones
 */
export default function Dialog({
  onClose,
  labelledBy,
  variant = "modal",
  width = 560,
  children,
}: {
  onClose: () => void;
  /** id of the element that names the dialog (its heading). */
  labelledBy: string;
  variant?: "modal" | "sheet";
  width?: number;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onCancel = (event: Event) => {
      event.preventDefault();
      onCloseRef.current();
    };
    dialog.addEventListener("cancel", onCancel);
    return () => {
      dialog.removeEventListener("cancel", onCancel);
      document.body.style.overflow = previousOverflow;
      if (dialog.open) dialog.close();
    };
  }, []);

  const shape =
    variant === "sheet"
      ? "ml-auto mr-0 my-0 h-dvh max-h-dvh w-full rounded-none"
      : "m-0 mt-auto w-full max-h-[92dvh] rounded-t-2xl sm:m-auto sm:max-h-[calc(100dvh-48px)] sm:w-[calc(100%-24px)] sm:rounded-2xl";

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      // A click that lands on the <dialog> itself is on the backdrop.
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      style={{ maxWidth: `min(${width}px, 100%)` }}
      className={`${shape} flex-col overflow-hidden border-0 bg-white p-0 text-[#030303] shadow-[0_24px_48px_-12px_rgba(4,34,45,0.16),0_8px_24px_-4px_rgba(4,34,45,0.12)] backdrop:bg-[rgba(4,34,45,0.45)] open:flex`}
    >
      {children}
    </dialog>
  );
}

/** The round close button every dialog header uses. */
export function CloseButton({ onClose, label = "Close", size = 40 }: { onClose: () => void; label?: string; size?: number }) {
  return (
    <button
      type="button"
      onClick={onClose}
      aria-label={label}
      style={{ width: size, height: size }}
      className="grid shrink-0 place-items-center rounded-full text-[#3F3F47] transition-colors hover:bg-[#F4F4F5] active:scale-95"
    >
      <X className="h-4 w-4" strokeWidth={2.2} />
    </button>
  );
}
