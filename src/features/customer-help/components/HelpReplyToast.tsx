"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { EmReplyAlert } from "../hooks/useEmReplyAlert";

// "Your Event Manager replied" popup. On screen for a few seconds; tapping
// it opens the chat (several replies: "Your chats"). Phones get it at the
// top, desktop just above the help floater.

const VISIBLE_MS = 5000;

const SHADOW = "shadow-[0_12px_32px_-8px_rgba(3,3,3,0.18),0_2px_6px_rgba(3,3,3,0.06)]";

type HelpReplyToastProps = {
  alert: EmReplyAlert | null;
  onOpen: (alert: EmReplyAlert) => void;
  onDismiss: () => void;
};

function firstName(name: string | null) {
  return name?.trim().split(/\s+/)[0] || null;
}

export default function HelpReplyToast({ alert, onOpen, onDismiss }: HelpReplyToastProps) {
  useEffect(() => {
    if (!alert) return;
    const t = window.setTimeout(onDismiss, VISIBLE_MS);
    return () => window.clearTimeout(t);
  }, [alert, onDismiss]);

  const who = alert ? firstName(alert.emName) : null;
  const title = !alert
    ? ""
    : alert.count > 1
      ? `Event Managers replied to ${alert.count} of your requests`
      : `${who ?? "Your Event Manager"} replied to your request`;
  const subtitle = !alert
    ? ""
    : alert.count > 1
      ? "Tap to see your chats"
      : `${alert.ticket ? `${alert.ticket} · ` : ""}Tap to open the chat`;

  return (
    <AnimatePresence>
      {alert && (
        <motion.div
          key={`${alert.conversationId}:${alert.count}`}
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: 16, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.98 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className={`fixed inset-x-4 top-[max(12px,env(safe-area-inset-top))] z-[55] overflow-hidden rounded-[16px] border border-[#e4e4e7] bg-white md:inset-x-auto md:bottom-[96px] md:right-6 md:top-auto md:w-[360px] ${SHADOW}`}
        >
          <div className="flex items-center gap-3 p-3 pr-2">
            <button
              type="button"
              onClick={() => onOpen(alert)}
              className="flex min-w-0 flex-1 items-center gap-3 text-left"
            >
              <span className="relative flex size-10 shrink-0 items-center justify-center rounded-full bg-[#fdeef0]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/customer/help/chat-round-line.svg"
                  alt=""
                  width={20}
                  height={20}
                  className="block size-5"
                />
                <span className="absolute right-0 top-0 size-2.5 rounded-full border-2 border-white bg-[#e11d48]" />
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5 font-figtree font-normal">
                <span className="text-[14px] font-medium leading-[20px] text-[#030303]">{title}</span>
                <span className="truncate text-[12px] leading-[18px] text-[#71717b]">{subtitle}</span>
              </span>
            </button>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss"
              className="flex size-8 shrink-0 items-center justify-center rounded-full text-[#71717b] hover:bg-[#f4f4f5]"
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                <path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </button>
          </div>
          {/* How long it stays. */}
          <motion.span
            aria-hidden="true"
            className="block h-[3px] origin-left bg-[#04222d]"
            initial={{ scaleX: 1 }}
            animate={{ scaleX: 0 }}
            transition={{ duration: VISIBLE_MS / 1000, ease: "linear" }}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
