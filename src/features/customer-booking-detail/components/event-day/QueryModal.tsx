"use client";

import { useEffect, useRef, useState } from "react";
import { Check, FileText, ImageIcon, TriangleAlert, Upload, X } from "lucide-react";
import { ApiError } from "@/lib/apiClient";
import { createBookingHelpRequest } from "@/lib/customerHelpApi";
import { uploadImage } from "@/lib/uploadImage";
import { OPEN_HELP_EVENT, type OpenHelpDetail } from "@/features/customer-help/helpContext";
import { type EDBooking, type EDExtraCharge, clock, dayMonth, inr, istMidnight, vendorProgress, weekdayDayMonth } from "../../utils/eventDay";
import { vendorTypeLabel } from "../../utils/vendorTypes";
import Dialog, { CloseButton } from "./Dialog";
import VendorPhoto from "./VendorPhoto";

/**
 * The design's reasons, and the Help report issue each one files as (the
 * same keys the Help panel's own event-day report uses — assistant/eventDay.ts),
 * so the Event Manager's queue and the vendor's alert read the same.
 */
const REASONS = [
  { label: "Not what I booked", issue: "wrong" },
  { label: "Something is missing or damaged", issue: "missing" },
  { label: "Not here yet or running late", issue: "late" },
  { label: "An extra charge I didn’t expect", issue: "extra" },
  { label: "Something else", issue: "other" },
] as const;

/**
 * "Ask about this charge" (Figma 8b): the reasons a customer questions an
 * event-day extra charge. All file as issue "charge" with
 * report.extraChargeId, which puts the charge on hold (backend
 * createBookingHelpRequest).
 */
const CHARGE_REASONS = [
  { label: "I didn’t agree to this", issue: "charge" },
  { label: "The amount doesn’t match", issue: "charge" },
  { label: "Not done or not as shown", issue: "charge" },
  { label: "Something else", issue: "charge" },
] as const;
type Reason = { readonly label: string; readonly issue: string };

const MAX_FILES = 5;
const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED = /\.(jpe?g|png|webp|heic|heif|pdf|docx?)$/i;

interface Attachment {
  id: string;
  file: File;
  isImage: boolean;
  preview: string | null;
  state: "uploading" | "done" | "error";
  url: string | null;
  error: string | null;
}

const sizeLabel = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

/**
 * "Raise a query" about one vendor (Figma "Query · Modal B"). Goes to the
 * customer's Event Manager as an event-day report on the existing Help
 * backend (POST /customer/chat/booking-help: a GRV ticket, Slack, and an
 * issue on the booking), with the booking details attached so they don't
 * have to explain it again. Then offers to open that chat in the Help panel.
 */
export default function QueryModal({
  booking,
  allReferences,
  now,
  charge = null,
  onClose,
  onSent,
}: {
  booking: EDBooking;
  /** Every booking of the event — the ticket is about the event, this vendor flagged. */
  allReferences: string[];
  now: number;
  /** "Ask about this charge": the Pending extra charge on `booking` it's about. Sending holds it. */
  charge?: EDExtraCharge | null;
  onClose: () => void;
  onSent: () => void;
}) {
  const progress = vendorProgress(booking, now);
  const isLate = !charge && progress.state === "late";
  const reasons: readonly Reason[] = charge ? CHARGE_REASONS : REASONS;
  const [reason, setReason] = useState<Reason | null>(isLate ? REASONS[2] : null);
  const [text, setText] = useState(
    isLate ? `${booking.vendorName} hasn’t arrived yet. They were expected at ${progress.detail.split(" · ")[0].replace("Expected at ", "")}.` : ""
  );
  const [files, setFiles] = useState<Attachment[]>([]);
  const [dragging, setDragging] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<null | { conversationId: string; ticket: string; held: boolean }>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const dragDepth = useRef(0);

  // Object URLs for previews are released when they go.
  const previews = useRef(new Set<string>());
  useEffect(() => {
    const urls = previews.current;
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, []);

  const okCount = files.filter((f) => f.state !== "error").length;
  const uploading = files.some((f) => f.state === "uploading");

  function addFiles(list: FileList | File[]) {
    const incoming = Array.from(list);
    let room = MAX_FILES - okCount;
    const added: Attachment[] = incoming.map((file) => {
      const isImage = file.type.startsWith("image/");
      const reject = !(isImage || ALLOWED.test(file.name))
        ? "Not supported. Use JPG, PNG, PDF or Word."
        : file.size > MAX_BYTES
          ? "Over 10 MB. Try a smaller file."
          : room <= 0
            ? `You can add up to ${MAX_FILES} files.`
            : null;
      if (!reject) room--;
      const preview = isImage && !reject ? URL.createObjectURL(file) : null;
      if (preview) previews.current.add(preview);
      return {
        id: Math.random().toString(36).slice(2, 10),
        file,
        isImage,
        preview,
        state: reject ? "error" : "uploading",
        url: null,
        error: reject,
      };
    });
    setFiles((prev) => [...prev, ...added]);
    for (const a of added.filter((x) => x.state === "uploading")) {
      uploadImage(a.file)
        .then((url) => setFiles((prev) => prev.map((f) => (f.id === a.id ? { ...f, state: "done", url } : f))))
        .catch(() =>
          setFiles((prev) => prev.map((f) => (f.id === a.id ? { ...f, state: "error", error: "Couldn’t upload. Remove it and try again." } : f)))
        );
    }
  }

  function removeFile(id: string) {
    setFiles((prev) => {
      const gone = prev.find((f) => f.id === id);
      if (gone?.preview) {
        URL.revokeObjectURL(gone.preview);
        previews.current.delete(gone.preview);
      }
      return prev.filter((f) => f.id !== id);
    });
  }

  const context = [
    ["Event", `${booking.eventType ?? "Your event"} · ${weekdayDayMonth(new Date(booking.eventDate).getTime())}`],
    ["Vendor", booking.vendorName],
    ["Package", booking.packageName],
    ["Right now", `${progress.status} · ${clock(now)}`],
    ...(charge
      ? ([
          ["Charge", `${charge.title} · ${inr(charge.total)}`],
          ["Proof", charge.proofPhotos.length ? `Vendor’s photo, ${chargeTime(charge.raisedAt, now)}` : "Vendor’s written note"],
          ["Decision", "On hold until this is sorted"],
        ] as const)
      : []),
  ] as const;

  async function send() {
    if (!reason || uploading || sending) return;
    setSending(true);
    setError(null);
    const done = files.filter((f) => f.state === "done" && f.url);
    const attachments = done.map((f) => ({ url: f.url!, name: f.file.name, kind: f.isImage ? ("image" as const) : ("file" as const) }));
    // A no-show is the duty manager's too, like the Help panel's own "Hasn't arrived".
    const noShow = reason.issue === "late" && isLate;
    const conversationId = crypto.randomUUID();
    try {
      const res = await createBookingHelpRequest({
        bookingRefs: allReferences,
        topic: (charge ? `Charge: ${charge.title} · ${reason.label}` : `${reason.label} · ${booking.vendorName}`).slice(0, 120),
        text: text.trim() || reason.label,
        details: [
          ...context.map(([k, v]) => `${k}: ${v}`),
          ...(charge ? charge.proofPhotos.map((url, i) => `Vendor proof ${i + 1}: ${url}`) : []),
          ...attachments.map((a) => `${a.kind === "image" ? "Photo" : "File"}: ${a.name} — ${a.url}`),
        ].slice(0, 20),
        conversationId,
        pageUrl: typeof window !== "undefined" ? window.location.href.slice(0, 500) : undefined,
        report: {
          issue: noShow ? "noshow" : reason.issue,
          label: reason.label,
          packageRef: booking.bookingId,
          urgent: noShow || undefined,
          photoUrl: attachments.find((a) => a.kind === "image")?.url,
          attachments: attachments.length ? attachments : undefined,
          extraChargeId: charge?._id,
        },
      });
      setSent({ conversationId, ticket: res.ticket, held: res.chargeHold?.held ?? false });
      onSent();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Couldn’t send that. Please try again.");
      // The charge was answered meanwhile (approved, withdrawn…): show the page as it is now.
      if (charge && err instanceof ApiError && err.code === "CHARGE_NOT_OPEN") onSent();
    } finally {
      setSending(false);
    }
  }

  const sendHint = uploading ? "Uploading your files…" : !reason ? "Choose what it’s about to send." : "";

  if (sent) {
    const doneFiles = files.filter((f) => f.state === "done");
    return (
      <Dialog onClose={onClose} labelledBy="query-sent-title" width={600}>
        <div className="flex justify-end px-4 pt-4">
          <CloseButton onClose={onClose} />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="grid justify-items-center gap-2 px-6 pt-2 text-center">
            <span className="grid size-10 place-items-center rounded-full bg-[#00A63E] text-white">
              <Check className="h-5 w-5" strokeWidth={3} />
            </span>
            <h2 id="query-sent-title" className="mt-2 text-[16px] font-semibold">
              {charge && sent.held ? "Charge on hold" : "Sent to your Help chat"}
            </h2>
            <p className="max-w-[52ch] text-[14px] leading-5 text-[#3F3F47]">
              {charge
                ? `Your event manager has the charge, the ${inr(charge.total)} amount and the vendor’s ${charge.proofPhotos.length ? "photo" : "note"}. ${
                    sent.held ? "" : "The charge changed just as you sent this, so it wasn’t put on hold. "
                  }The reply comes to your Help chat. Ref ${sent.ticket}.`
                : `Your event manager has everything below. The reply will come to your Help chat. Ref ${sent.ticket}.`}
            </p>
          </div>
          <div className="mx-6 mb-2 mt-5 grid gap-3 rounded-xl p-4 shadow-[inset_0_0_0_1px_#E4E4E7]">
            <span className="justify-self-start rounded-full bg-[#F4F4F5] px-3 py-1 text-[12px] font-semibold text-[#3F3F47]">{reason?.label}</span>
            {text.trim() && <p className="text-[14px] leading-5">{text.trim()}</p>}
            {doneFiles.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                {doneFiles.map((f) =>
                  f.preview ? (
                    // eslint-disable-next-line @next/next/no-img-element -- local object URL preview
                    <img key={f.id} src={f.preview} alt={f.file.name} className="size-12 rounded-lg object-cover" />
                  ) : (
                    <span key={f.id} className="flex items-center gap-2 rounded-xl px-3 py-2 text-[12px] font-semibold shadow-[inset_0_0_0_1px_#E4E4E7]">
                      <FileText className="h-4 w-4" />
                      {f.file.name}
                    </span>
                  )
                )}
              </div>
            )}
            <hr className="border-[#E4E4E7]" />
            <ContextList rows={context} />
          </div>
        </div>
        <footer className="flex shrink-0 justify-start gap-3 border-t border-[#E4E4E7] px-6 pb-5 pt-4">
          <button type="button" onClick={onClose} className="rounded-full border border-[#030303] px-6 py-2.5 text-[16px] font-semibold">
            Done
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              window.dispatchEvent(new CustomEvent<OpenHelpDetail>(OPEN_HELP_EVENT, { detail: { conversationId: sent.conversationId } }));
            }}
            className="rounded-full bg-brand-primary px-6 py-2.5 text-[16px] font-semibold text-white hover:bg-[#E14E64]"
          >
            Open Help chat
          </button>
        </footer>
      </Dialog>
    );
  }

  return (
    <Dialog onClose={onClose} labelledBy="query-title" width={600}>
      <header className="flex shrink-0 items-start justify-between gap-3 pb-3 pl-6 pr-4 pt-5">
        <div>
          <h2 id="query-title" className="text-[16px] font-semibold leading-6">
            {charge ? "Ask about this charge" : "Raise a query"}
          </h2>
          <p className="text-[12px] leading-[18px] text-[#9F9FA9]">
            {charge
              ? "It stays on hold, and out of your payment, until your event manager sorts it."
              : "Goes to your event manager with the details below, so you don’t have to explain it again."}
          </p>
        </div>
        <CloseButton onClose={onClose} />
      </header>

      <div
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6"
        onDragEnter={(e) => {
          e.preventDefault();
          dragDepth.current++;
          setDragging(true);
        }}
        onDragOver={(e) => e.preventDefault()}
        onDragLeave={() => {
          dragDepth.current = Math.max(0, dragDepth.current - 1);
          if (!dragDepth.current) setDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          dragDepth.current = 0;
          setDragging(false);
          if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
        }}
      >
        <div className="grid gap-6 pb-5 pt-1">
          {charge && (
            <div>
              <h3 className="mb-2 text-[14px] font-semibold">Extra Request</h3>
              <div className="flex items-center gap-3 rounded-xl p-3 shadow-[inset_0_0_0_1px_#E4E4E7]">
                <span className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-lg bg-[#F4F4F5] text-[#9F9FA9]">
                  {charge.proofPhotos[0] ? (
                    <VendorPhoto src={charge.proofPhotos[0]} alt={`Proof for ${charge.title}`} className="size-full" />
                  ) : (
                    <ImageIcon className="h-5 w-5" strokeWidth={1.5} />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <b className="block truncate text-[14px] font-semibold">{charge.title}</b>
                  <small className="text-[12px] text-[#3F3F47]">
                    {vendorTypeLabel(booking.vendorType)} · requested at the venue · {chargeTime(charge.raisedAt, now)}
                  </small>
                </span>
                <b className="shrink-0 text-[14px] font-semibold tabular-nums">{inr(charge.total)}</b>
              </div>
            </div>
          )}
          <fieldset className="m-0 min-w-0 border-0 p-0">
            <legend className="mb-2 text-[14px] font-semibold">{charge ? "What’s wrong with it?" : "What’s it about?"}</legend>
            <div role="radiogroup" aria-label={charge ? "What is wrong with it" : "What is it about"} className="flex flex-wrap gap-2">
              {reasons.map((r, i) => (
                <button
                  key={r.label}
                  type="button"
                  role="radio"
                  aria-checked={reason?.label === r.label}
                  tabIndex={reason ? (reason.label === r.label ? 0 : -1) : i === 0 ? 0 : -1}
                  onClick={() => setReason(r)}
                  onKeyDown={(e) => {
                    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
                    if (!d) return;
                    e.preventDefault();
                    const next = reasons[(i + d + reasons.length) % reasons.length];
                    setReason(next);
                    (e.currentTarget.parentElement?.children[(i + d + reasons.length) % reasons.length] as HTMLElement)?.focus();
                  }}
                  className={`h-[42px] rounded-full px-4 text-[14px] font-medium transition-colors active:scale-[0.97] ${
                    reason?.label === r.label ? "bg-[#030303] text-white" : "bg-white shadow-[inset_0_0_0_1px_#9F9FA9]"
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </fieldset>

          <div>
            <label htmlFor="query-text" className="mb-2 block text-[14px] font-semibold">
              {charge ? "Anything to add?" : "Tell us what happened"} <small className="ml-1.5 text-[12px] font-normal text-[#71717B]">Optional</small>
            </label>
            <textarea
              id="query-text"
              value={text}
              maxLength={500}
              onChange={(e) => setText(e.target.value)}
              onPaste={(e) => {
                if (e.clipboardData.files.length) {
                  e.preventDefault();
                  addFiles(e.clipboardData.files);
                }
              }}
              placeholder="What’s wrong, and what would you like done?"
              className="min-h-28 w-full resize-y rounded-xl border border-[#9F9FA9] p-3 text-[16px] leading-5 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#030303]"
            />
            <p className="mt-1 text-right text-[12px] tabular-nums text-[#71717B]">{text.length}/500</p>
          </div>

          <div>
            <span className="mb-2 block text-[14px] font-semibold">
              Photos or files <small className="ml-1.5 text-[12px] font-normal text-[#71717B]">Optional</small>
            </span>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              aria-describedby="query-files-hint"
              className={`grid w-full justify-items-center gap-1 rounded-xl border-[1.5px] border-dashed px-4 py-5 text-center transition-colors ${
                dragging ? "border-[#F0596F] bg-[#FEF5F7]" : "border-[#D4D4D8]"
              }`}
            >
              <Upload className="h-5 w-5 text-[#9F9FA9]" />
              <b className="text-[14px] font-semibold">Drop photos or files here</b>
              <span className="text-[12px] font-medium leading-[18px] text-[#3F3F47]">or</span>
              <span className="text-[12px] font-medium leading-[18px] text-[#3F3F47]">
                Browse · Up to {MAX_FILES} files · JPG, PNG, PDF or Word · 10 MB each
              </span>
            </button>
            <input
              ref={inputRef}
              type="file"
              hidden
              multiple
              accept="image/*,.pdf,.doc,.docx"
              onChange={(e) => {
                if (e.target.files) addFiles(e.target.files);
                e.target.value = "";
              }}
            />

            {files.some((f) => f.preview && f.state !== "error") && (
              <div className="mt-3 flex flex-wrap gap-2">
                {files
                  .filter((f) => f.preview && f.state !== "error")
                  .map((f) => (
                    <div key={f.id} className="relative size-[72px] overflow-hidden rounded-lg bg-[#F4F4F5]">
                      {/* eslint-disable-next-line @next/next/no-img-element -- local object URL preview */}
                      <img src={f.preview!} alt={f.file.name} className="size-full object-cover" />
                      {f.state === "uploading" && <span className="absolute bottom-0 left-0 h-[3px] w-1/2 animate-pulse bg-[#F0596F]" />}
                      <button
                        type="button"
                        onClick={() => removeFile(f.id)}
                        aria-label={`Remove ${f.file.name}`}
                        className="absolute right-1 top-1 grid size-[22px] place-items-center rounded-full bg-black text-white"
                      >
                        <X className="h-3 w-3" strokeWidth={2.5} />
                      </button>
                    </div>
                  ))}
              </div>
            )}
            {files
              .filter((f) => !(f.preview && f.state !== "error"))
              .map((f) => (
                <div
                  key={f.id}
                  className={`mt-3 flex items-center gap-3 rounded-xl py-3 pl-4 pr-3 ${
                    f.state === "error" ? "bg-[#FFFBEB] shadow-[inset_0_0_0_1px_#FEE685]" : "shadow-[inset_0_0_0_1px_#E4E4E7]"
                  }`}
                >
                  <span className="grid size-9 place-items-center rounded-md bg-[#F4F4F5]">
                    {f.state === "error" ? <TriangleAlert className="h-4 w-4 text-[#BB4D00]" /> : <FileText className="h-4 w-4" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <b className="block truncate text-[14px] font-semibold">{f.file.name}</b>
                    <small className={`text-[12px] ${f.state === "error" ? "text-[#BB4D00]" : "text-[#71717B]"}`}>
                      {f.error ?? (f.state === "uploading" ? "Uploading…" : sizeLabel(f.file.size))}
                    </small>
                  </span>
                  <button
                    type="button"
                    onClick={() => removeFile(f.id)}
                    aria-label={`Remove ${f.file.name}`}
                    className="grid size-8 place-items-center rounded-full bg-black text-white"
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={2.5} />
                  </button>
                </div>
              ))}
            <p id="query-files-hint" className="mt-2 text-[12px] leading-[18px] text-[#71717B]">
              Photos and screenshots help us sort it faster. Please don’t upload ID documents or card details.
            </p>
          </div>

          <div>
            <h3 className="mb-2 text-[14px] font-semibold">Sent with your message</h3>
            <ContextList rows={context} />
          </div>
        </div>
      </div>

      <footer className="grid shrink-0 gap-3 border-t border-[#E4E4E7] px-6 pb-5 pt-4">
        {(error || sendHint) && (
          <p role="status" className={`text-[12px] leading-[18px] ${error ? "text-[#C81E0D]" : "text-[#71717B]"}`}>
            {error ?? sendHint}
          </p>
        )}
        <div className="flex items-center justify-end gap-3">
          <button type="button" onClick={onClose} className="rounded-full border border-[#030303] px-6 py-2.5 text-[16px] font-semibold">
            Cancel
          </button>
          <button
            type="button"
            onClick={send}
            disabled={!reason || uploading || sending}
            className="rounded-full bg-brand-primary px-6 py-2.5 text-[16px] font-semibold text-white transition-colors hover:bg-[#E14E64] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {sending ? "Sending…" : uploading ? "Uploading…" : charge ? "Send and hold charge" : "Send to Help chat"}
          </button>
        </div>
      </footer>
    </Dialog>
  );
}

function ContextList({ rows }: { rows: readonly (readonly [string, string])[] }) {
  return (
    <ul className="grid gap-2">
      {rows.map(([k, v]) => (
        <li key={k} className="grid grid-cols-[16px_1fr] items-start gap-2 text-[12px] leading-[18px] text-[#3F3F47]">
          <Check className="mt-px h-3 w-3 text-[#00A63E]" strokeWidth={3} />
          <span>
            <b className="font-semibold text-[#030303]">{k}</b> · {v}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** When a charge was raised: "11:05 AM" today, else "12 Dec, 11:05 AM". */
function chargeTime(iso: string, now: number) {
  const ms = new Date(iso).getTime();
  return istMidnight(ms) === istMidnight(now) ? clock(ms) : `${dayMonth(ms)}, ${clock(ms)}`;
}
