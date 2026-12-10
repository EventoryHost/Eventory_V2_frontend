"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { listHelpConversations } from "@/lib/customerHelpApi";

// "Your Event Manager replied" popup: an Event Manager answered a help
// request while the customer was away. Checked when the site loads and
// when they come back to the tab; each reply is announced once (by its
// time, kept in localStorage), so it doesn't pop up on every page.

const SHOWN_KEY = "eventory_help_reply_alerts";
/** Coming back to the tab re-checks at most this often. */
const RECHECK_MS = 60_000;
/** Let the page settle before the first check. */
const FIRST_CHECK_DELAY_MS = 1500;

export type EmReplyAlert = {
  conversationId: string;
  emName: string | null;
  ticket: string | null;
  /** How many chats have a new reply; more than one opens "Your chats". */
  count: number;
};

function readShown(): Record<string, string> {
  try {
    const raw = localStorage.getItem(SHOWN_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeShown(shown: Record<string, string>) {
  try {
    localStorage.setItem(SHOWN_KEY, JSON.stringify(shown));
  } catch {
    // Storage blocked: the popup may show again next visit, which is fine.
  }
}

export function useEmReplyAlert({
  enabled,
  openConversationId,
}: {
  /** False while the help panel is open: the customer is already there. */
  enabled: boolean;
  /** The chat on screen in the panel, if any; never announced. */
  openConversationId: string | null;
}) {
  const [alert, setAlert] = useState<EmReplyAlert | null>(null);
  // The panel opened: the popup goes, and doesn't come back when it closes.
  if (!enabled && alert) setAlert(null);
  const lastCheck = useRef(0);
  const enabledRef = useRef(enabled);
  const openIdRef = useRef(openConversationId);
  useEffect(() => {
    enabledRef.current = enabled;
    openIdRef.current = openConversationId;
  }, [enabled, openConversationId]);

  const check = useCallback(async () => {
    if (!enabledRef.current) return;
    lastCheck.current = Date.now();
    let rows;
    try {
      rows = await listHelpConversations();
    } catch {
      return; // Offline or signed out: nothing to announce.
    }
    const shown = readShown();
    const fresh = rows
      .filter(
        (r) =>
          r.unread &&
          r.replyAt &&
          shown[r.conversationId] !== r.replyAt &&
          r.conversationId !== openIdRef.current,
      )
      .sort((a, b) => Date.parse(b.replyAt!) - Date.parse(a.replyAt!));
    if (!fresh.length || !enabledRef.current) return;

    // Only chats still listed are kept, so the record stays small.
    const next: Record<string, string> = {};
    for (const r of rows) if (shown[r.conversationId]) next[r.conversationId] = shown[r.conversationId];
    for (const r of fresh) next[r.conversationId] = r.replyAt!;
    writeShown(next);

    const latest = fresh[0];
    setAlert({
      conversationId: latest.conversationId,
      emName: latest.emName ?? null,
      ticket: latest.ticket,
      count: fresh.length,
    });
  }, []);

  useEffect(() => {
    const first = window.setTimeout(() => void check(), FIRST_CHECK_DELAY_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible" && Date.now() - lastCheck.current > RECHECK_MS) void check();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearTimeout(first);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [check]);

  const dismiss = useCallback(() => setAlert(null), []);
  return { alert, dismiss };
}
