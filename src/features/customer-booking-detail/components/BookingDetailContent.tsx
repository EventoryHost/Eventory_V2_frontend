"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { useCustomerSession } from "@/features/customer-auth/hooks/useCustomerSession";
import { approveExtraCharge, downloadBookingInvoice } from "@/lib/customerBookingApi";
import { createEventMilestonePayment } from "@/lib/customerPaymentApi";
import { ApiError } from "@/lib/apiClient";
import { loadCashfree } from "@/lib/cashfree";
import {
  BOOKING_CHANGED_EVENT,
  OPEN_BOOKING_PACKAGE_EVENT,
  OPEN_BOOKING_PAYMENTS_EVENT,
  OPEN_BOOKING_PROPOSAL_EVENT,
  OPEN_BOOKING_CUSTOMISE_EVENT,
  setHelpPageContext,
} from "@/features/customer-help/helpContext";
import { getBookingDetailView } from "../services/getBookingDetailView";
import { buildBookingBanner } from "../utils/bookingBanner";
import {
  type EDChargeRef,
  buildEvents,
  eventCharges,
  eventDayBanner,
  inr,
  isEventDayPhase,
  paymentPlan,
  toPaise,
} from "../utils/eventDay";
import type { BookingDetailView } from "../types";
import { useIsDesktop } from "../hooks/useIsDesktop";
import BookingPackagePanel from "./BookingPackagePanel";
import ReviewProposalPanel, { type ProposalOutcome } from "./ReviewProposalPanel";
import BookingStatusBanner, { type StatusBannerAction } from "./BookingStatusBanner";
import EventSummaryHeader from "./EventSummaryHeader";
import { EventDetailsCard, MobileTopBar } from "./MobileBookingHeader";
import PackagesCard from "./PackagesCard";
import RightColumn from "./RightColumn";
import TimelineCard from "./TimelineCard";
import { type ChargeActions, ChargesListModal, ExtraChargeModal } from "./event-day/ExtraCharges";
import PaymentModal from "./event-day/PaymentModal";
import QueryModal from "./event-day/QueryModal";

const BREADCRUMBS = [
  { label: "Your account", href: "/account" },
  { label: "Your bookings", href: "/account/bookings" },
];

/** How often the event-day view re-reads the bookings, and the clock ticks. */
const EVENT_DAY_REFRESH_MS = 60_000;
const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

/**
 * Booking Details (Figma "Booking Management", 3971:16168). The route is
 * keyed by one booking, but the page is about the whole event: every
 * booking from the same checkout (see getBookingDetailView). Before the
 * event day it's the planning view; from IST midnight of the event day the
 * timeline opens into the live view, and the banner, pills and payments are
 * all derived from the same bookings + clock by utils/eventDay.ts.
 */
export default function BookingDetailContent({
  bookingId,
  openProposal = false,
}: {
  bookingId: string;
  /** Open this booking's Review Proposal panel on load (?proposal=1). */
  openProposal?: boolean;
}) {
  const { isLoggedIn, isHydrated } = useCustomerSession();
  const router = useRouter();
  /** Desktop: two columns. Phone/tablet (Figma 4409:136849): one column, payments after the event details. */
  const isDesktop = useIsDesktop();

  const [view, setView] = useState<BookingDetailView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hasSettled, setHasSettled] = useState(false);
  /** Booking reference of the package whose panel is open (node 1629:9256). */
  const [openPackage, setOpenPackage] = useState<string | null>(null);
  /** Booking reference whose Review Proposal panel is open (node 2276:15962). */
  const [reviewingProposal, setReviewingProposal] = useState<string | null>(openProposal ? bookingId : null);
  /** Help's "Customise package contents": this package's editor, opened directly. */
  const [customising, setCustomising] = useState<string | null>(null);
  /** Bumped to re-read the event: after an answer, a payment, or on the event-day refresh. */
  const [reloadKey, setReloadKey] = useState(0);
  /** One-line confirmation after the customer answers a proposal or sends a query. */
  const [notice, setNotice] = useState<string | null>(null);
  /** The page's clock, in ms — ticks on the event day so states move without a reload. */
  const [now, setNow] = useState(() => Date.now());

  const [payOpen, setPayOpen] = useState(false);
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  /** The booking ref whose invoice is being prepared. */
  const [invoiceBusy, setInvoiceBusy] = useState<string | null>(null);
  const [invoiceError, setInvoiceError] = useState<string | null>(null);
  /** Booking reference the "Raise a query" form is open for. */
  const [queryFor, setQueryFor] = useState<string | null>(null);
  /** The extra charge open full size; `fromPay` gives it a way back to the payment. */
  const [chargeOpen, setChargeOpen] = useState<{ ref: string; id: string; fromPay: boolean } | null>(null);
  const [chargesListOpen, setChargesListOpen] = useState(false);
  /** "Ask about this charge": the query form, about this charge. */
  const [chargeQuery, setChargeQuery] = useState<{ ref: string; id: string } | null>(null);
  const [chargeBusyId, setChargeBusyId] = useState<string | null>(null);
  const [chargeError, setChargeError] = useState<string | null>(null);

  useEffect(() => {
    if (!isHydrated) return;
    if (!isLoggedIn) {
      router.replace(`/register?redirectTo=/bookings/${bookingId}`);
      return;
    }

    let cancelled = false;
    getBookingDetailView(bookingId)
      .then((next) => {
        if (cancelled) return;
        setView(next);
        setError(null);
        setNow(Date.now());
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        // A failed background refresh keeps the page that's already showing.
        setError(err instanceof Error ? err.message : "Could not load this booking");
      })
      .finally(() => {
        if (!cancelled) setHasSettled(true);
      });

    return () => {
      cancelled = true;
    };
  }, [bookingId, isHydrated, isLoggedIn, router, reloadKey]);

  const events = useMemo(() => (view ? buildEvents(view.eventBookings) : []), [view]);
  const eventDay = isEventDayPhase(events, now);
  const plan = useMemo(() => (view ? paymentPlan(view.eventBookings, now, events) : null), [view, now, events]);

  // On the event day: tick the clock and re-read the event every minute, and
  // straight away when the customer comes back to the tab.
  useEffect(() => {
    if (!eventDay) return;
    const tick = window.setInterval(() => {
      setNow(Date.now());
      if (document.visibilityState === "visible") setReloadKey((k) => k + 1);
    }, EVENT_DAY_REFRESH_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") setReloadKey((k) => k + 1);
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(tick);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [eventDay]);

  // The help panel answers about this event (v6f9 "Help with your booking").
  useEffect(() => {
    if (!view) return;
    setHelpPageContext({
      kind: "booking",
      reference: view.reference,
      eventTitle: view.eventTitle,
      eventDate: view.eventDate,
      startTime: view.startTime,
      endTime: view.endTime,
      location: view.location,
      guestsLabel: view.guestsLabel,
      packages: view.packages.map((p) => ({
        reference: p.reference,
        name: p.name,
        vendorName: p.vendorName,
        variantLabel: p.variantLabel,
        image: p.image,
        vendorType: p.vendorType,
        statusLabel: p.statusLabel,
        statusTone: p.statusTone,
      })),
      proposalsAwaitingReview: view.proposalsAwaitingReview,
    });
    return () => setHelpPageContext(null);
  }, [view]);

  // What the help panel hands back to this page.
  useEffect(() => {
    const ref = (e: Event) => (e as CustomEvent<string>).detail;
    const openPackagePanel = (e: Event) => setOpenPackage(ref(e));
    const openProposalPanel = (e: Event) => setReviewingProposal(ref(e));
    const openCustomiseEditor = (e: Event) => {
      setOpenPackage(null);
      setReviewingProposal(null);
      setCustomising(ref(e));
    };
    const showPayments = () =>
      document.getElementById("booking-payments")?.scrollIntoView({ behavior: "smooth", block: "start" });
    const reload = () => setReloadKey((key) => key + 1);
    window.addEventListener(OPEN_BOOKING_PACKAGE_EVENT, openPackagePanel);
    window.addEventListener(OPEN_BOOKING_PROPOSAL_EVENT, openProposalPanel);
    window.addEventListener(OPEN_BOOKING_CUSTOMISE_EVENT, openCustomiseEditor);
    window.addEventListener(OPEN_BOOKING_PAYMENTS_EVENT, showPayments);
    window.addEventListener(BOOKING_CHANGED_EVENT, reload);
    return () => {
      window.removeEventListener(OPEN_BOOKING_PACKAGE_EVENT, openPackagePanel);
      window.removeEventListener(OPEN_BOOKING_PROPOSAL_EVENT, openProposalPanel);
      window.removeEventListener(OPEN_BOOKING_CUSTOMISE_EVENT, openCustomiseEditor);
      window.removeEventListener(OPEN_BOOKING_PAYMENTS_EVENT, showPayments);
      window.removeEventListener(BOOKING_CHANGED_EVENT, reload);
    };
  }, []);

  const openPayment = useCallback(() => {
    setPayError(null);
    setPayOpen(true);
  }, []);

  /**
   * Pays every unpaid milestone of the plan's next step in ONE Cashfree
   * order across the event's bookings, then hands off to Cashfree's hosted
   * page exactly as checkout does. The return page brings the customer back.
   */
  async function pay() {
    if (!view || !plan?.next || paying) return;
    setPaying(true);
    setPayError(null);
    const shown = plan.next.amount;
    // Any reply that disagrees with what's on screen: refresh, never charge.
    const stale = (message: string) => {
      setPaying(false);
      setPayError(`${message} We’ve refreshed your payments — please check the amount again.`);
      setReloadKey((k) => k + 1);
    };
    try {
      const payment = await createEventMilestonePayment(
        view.reference,
        plan.next.items.map((item) => ({ bookingId: item.ref, milestoneId: item.milestoneId })),
        shown
      );
      if (payment.paymentStatus === "PAID") return stale("This payment has already been made.");
      if (toPaise(payment.amount) !== toPaise(shown)) return stale(`This payment is now ${inr(payment.amount)}.`);
      const cashfree = await loadCashfree();
      // Navigates away entirely — nothing after this runs.
      await cashfree.checkout({ paymentSessionId: payment.paymentSessionId, redirectTarget: "_self" });
    } catch (err: unknown) {
      setPaying(false);
      if (
        err instanceof ApiError &&
        (err.code === "ALREADY_PAID" ||
          err.code === "AMOUNT_CHANGED" ||
          err.code === "CHARGES_PENDING" ||
          err.status === 404 ||
          err.status === 410)
      ) {
        // The plan on screen is out of date — re-read it before they try again.
        return stale(`${err.message}.`);
      }
      setPayError(err instanceof Error ? err.message : "Couldn't start that payment. Please try again.");
    }
  }

  // ─── extra charges ────────────────────────────────────────────────────────

  const charges = useMemo(() => (view ? eventCharges(view.eventBookings) : null), [view]);
  /** A charge as it is in the latest read of the event (the modals follow it). */
  const findCharge = (ref: string, id: string): EDChargeRef | null =>
    charges?.all.find((c) => c.ref === ref && c.charge._id === id) ?? null;
  /** Where approving puts a charge's total, in words. */
  const chargeAddsTo = !plan?.next ? "as an additional payment" : plan.next.isFinal ? "to your final payment" : "to your payments";

  function openCharge(item: EDChargeRef, fromPay = false) {
    setChargeError(null);
    if (fromPay) setPayOpen(false);
    setChargesListOpen(false);
    setChargeOpen({ ref: item.ref, id: item.charge._id, fromPay });
  }

  function askAboutCharge(item: EDChargeRef) {
    setChargeError(null);
    setPayOpen(false);
    setChargesListOpen(false);
    setChargeOpen(null);
    setChargeQuery({ ref: item.ref, id: item.charge._id });
  }

  /**
   * "This looks right": approves the charge at exactly the total on screen
   * (expectedTotal). If the backend has a different figure, nothing is
   * approved — the page re-reads and the customer sees the new one.
   */
  async function approveCharge(item: EDChargeRef) {
    if (chargeBusyId) return;
    setChargeBusyId(item.charge._id);
    setChargeError(null);
    const addsTo = chargeAddsTo;
    try {
      const res = await approveExtraCharge(item.ref, item.charge._id, item.charge.total);
      // Show the decision straight away; the money (plan, totals) comes with the re-read.
      setView((v) =>
        v && {
          ...v,
          eventBookings: v.eventBookings.map((b) =>
            b.bookingId === item.ref
              ? { ...b, extraCharges: (b.extraCharges ?? []).map((c) => (c._id === item.charge._id ? { ...c, ...res.charge } : c)) }
              : b
          ),
        }
      );
      setNotice(`Charge approved. ${inr(item.charge.total)} is added ${addsTo}.`);
    } catch (err: unknown) {
      if (err instanceof ApiError && err.code === "AMOUNT_CHANGED") {
        setChargeError("This charge’s amount has changed. We’ve refreshed it — please check it again.");
      } else if (err instanceof ApiError && (err.code === "CHARGE_NOT_OPEN" || err.code === "CHARGE_CHANGED" || err.status === 404)) {
        setChargeError("This charge was just updated. We’ve refreshed it for you.");
      } else {
        setChargeError(err instanceof Error ? err.message : "Couldn’t approve that. Please try again.");
      }
    } finally {
      setChargeBusyId(null);
      setReloadKey((k) => k + 1);
    }
  }

  const chargeActions: ChargeActions = {
    onOpen: (item) => openCharge(item),
    onApprove: approveCharge,
    onAsk: askAboutCharge,
    busyId: chargeBusyId,
  };

  function reviewCharges() {
    const pending = charges?.pending ?? [];
    setChargeError(null);
    if (pending.length === 1) openCharge(pending[0]);
    else if (pending.length > 1) setChargesListOpen(true);
    else scrollToEventDay();
  }

  /** One booking's invoice (one vendor's); the page's own booking by default. */
  async function downloadInvoice(reference?: string) {
    const ref = reference ?? view?.reference;
    if (!ref || invoiceBusy) return;
    setInvoiceBusy(ref);
    setInvoiceError(null);
    try {
      const blob = await downloadBookingInvoice(ref);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${ref}.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err: unknown) {
      setInvoiceError(err instanceof Error ? err.message : "Could not download that invoice");
    } finally {
      setInvoiceBusy(null);
    }
  }

  function scrollToEventDay() {
    const target = document.getElementById("event-day") ?? document.getElementById("timeline-title");
    target?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      block: "start",
    });
  }

  function handleProposalResolved(outcome: ProposalOutcome) {
    setReviewingProposal(null);
    setCustomising(null);
    setNotice(
      outcome === "confirmed"
        ? "Proposal accepted. Your booking is confirmed."
        : outcome === "accepted"
          ? "Proposal accepted. We'll let you know as soon as the vendor confirms your booking."
          : "Your requests were sent to the vendor. We'll let you know when their updated proposal is ready."
    );
    setReloadKey((key) => key + 1);
  }

  /** The one banner: the engine's on the event day, the planning set before it. */
  const banner = useMemo((): {
    art: Parameters<typeof BookingStatusBanner>[0]["art"];
    title: string;
    description: string;
    action: StatusBannerAction | null;
  } | null => {
    if (!view || !plan) return null;
    if (eventDay) {
      const b = eventDayBanner(view.eventBookings, now);
      if (!b) return null;
      const action: StatusBannerAction | null = !b.action
        ? null
        : b.action.kind === "pay"
          ? { label: b.action.label, style: "primary", onClick: openPayment }
          : b.action.kind === "review"
            ? { label: b.action.label, style: "primary", href: `/bookings/${view.reference}/review` }
            : b.action.kind === "charges"
              ? { label: b.action.label, style: "primary", onClick: reviewCharges }
              : { label: b.action.label, style: "link", onClick: scrollToEventDay };
      return { art: b.art, title: b.title, description: b.description, action };
    }

    const pre = buildBookingBanner(view);
    if (!pre) {
      // Nothing waiting on anyone: every package locked in (prototype "all-set").
      const allLocked = view.packages.length > 0 && view.packages.every((p) => p.statusTone === "confirmed");
      if (!allLocked) return null;
      const step = plan.next ? plan.steps[plan.nextIndex] : null;
      return {
        art: "all-set",
        title: "Every package is locked in",
        description: !plan.next
          ? "Everything is paid. See you on your event day."
          : plan.next.isFinal
            ? `Your last payment, ${inr(plan.next.amount)}, is ${lowerFirst(plan.next.dueLabel)}.`
            : `Next payment: ${inr(plan.next.amount)}, ${lowerFirst(plan.next.dueLabel)}.`,
        action: step && plan.next?.payable ? { label: "View", style: "link", onClick: () => document.getElementById("booking-payments")?.scrollIntoView({ behavior: "smooth", block: "start" }) } : null,
      };
    }
    // Money due before the event: the plan's next payment, across every
    // vendor, paid in one go — not the opened booking's own milestone.
    if (pre.variant === "advance-due" && plan.next) {
      const step = plan.steps[plan.nextIndex];
      return {
        art: "advance-due",
        title: `${step.title} is due`,
        description:
          plan.next.remainingAfter > 0
            ? `Pay ${inr(plan.next.amount)} to stay on track. ${inr(plan.next.remainingAfter)} remaining after this.`
            : `Pay ${inr(plan.next.amount)}. This settles everything for your event.`,
        action: plan.next.payable ? { label: `Pay ${inr(plan.next.amount)}`, style: "primary", onClick: openPayment } : null,
      };
    }
    const a = pre.action;
    const action: StatusBannerAction = a.href
      ? { label: a.label, style: "primary", href: a.href }
      : {
          label: a.label,
          style: a.style === "primary" ? "primary" : "link",
          disabledReason: a.disabledReason,
          onClick: () => {
            if (pre.variant === "proposal" && a.bookingReference) setReviewingProposal(a.bookingReference);
            else if (a.packageReference) setOpenPackage(a.packageReference);
            else scrollToEventDay();
          },
        };
    return { art: pre.variant, title: pre.title, description: pre.description, action };
    // reviewCharges reads `charges`, which follows `view`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, plan, eventDay, now, openPayment]);

  const queryBooking = queryFor ? view?.eventBookings.find((b) => b.bookingId === queryFor) : null;
  const openedCharge = chargeOpen ? findCharge(chargeOpen.ref, chargeOpen.id) : null;
  const queriedCharge = chargeQuery ? findCharge(chargeQuery.ref, chargeQuery.id) : null;
  const queriedChargeBooking = chargeQuery ? view?.eventBookings.find((b) => b.bookingId === chargeQuery.ref) : null;

  const noticeEl = notice && (
    <div
      role="status"
      className="flex items-start justify-between gap-3 rounded-2xl border border-[#B9F8CF] bg-[#F0FDF4] px-4 py-3 text-[14px] leading-5 text-[#016630]"
    >
      <span>{notice}</span>
      <button type="button" onClick={() => setNotice(null)} className="shrink-0 text-[12px] font-medium hover:underline">
        Dismiss
      </button>
    </div>
  );

  const bannerEl = (compact: boolean) =>
    banner && (
      <BookingStatusBanner
        art={banner.art}
        title={banner.title}
        description={banner.description}
        action={banner.action}
        isBusy={paying}
        compact={compact}
      />
    );

  const invoiceErrorEl = (className: string) =>
    invoiceError && (
      <p role="alert" className={`text-[12px] leading-4 text-[#C81E0D] ${className}`}>
        {invoiceError}
      </p>
    );

  return (
    <>
      <MobileTopBar view={view} />
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-4 px-4 pb-8 pt-4 max-lg:bg-white sm:gap-5 sm:px-6 sm:pt-5 lg:gap-8 lg:px-16 lg:py-8">
        <div className="flex flex-col gap-4 max-lg:hidden">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-[14px] leading-5">
            {BREADCRUMBS.map((crumb) => (
              <span key={crumb.href} className="flex items-center gap-1">
                <Link href={crumb.href} className="text-[#1447E6] hover:underline">
                  {crumb.label}
                </Link>
                <ChevronRight className="h-4 w-4 text-[#1447E6]" />
              </span>
            ))}
            <span aria-current="page" className="font-semibold text-[#1447E6]">
              Booking Details
            </span>
          </nav>

          <h1 className="text-[24px] font-semibold leading-[1.35] tracking-[-0.48px] text-[#030303]">Booking Details</h1>
        </div>

        {!hasSettled ? (
          <p className="text-[14px] leading-5 text-[#71717B]">Loading this booking…</p>
        ) : !view ? (
          <div className="flex flex-col items-start gap-3">
            <p className="text-[14px] leading-5 text-[#C81E0D]">{error ?? "Could not load this booking"}</p>
            <Link
              href="/account/bookings"
              className="rounded-full border border-[#E4E4E7] px-4 py-1.5 text-[14px] font-medium text-[#27272A] transition-colors hover:bg-[#FAFAFA]"
            >
              Back to my bookings
            </Link>
          </div>
        ) : (
          <>
            {isDesktop ? (
              <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
                <div className="flex min-w-0 flex-1 flex-col gap-8">
                  <EventSummaryHeader view={view} />

                  {noticeEl}

                  {bannerEl(false)}

                  <PackagesCard view={view} onOpenPackage={setOpenPackage} onReviewProposal={setReviewingProposal} />

                  <TimelineCard
                    view={view}
                    now={now}
                    onReviewProposal={setReviewingProposal}
                    onInvoice={() => downloadInvoice()}
                    invoiceBusy={invoiceBusy !== null}
                    onRaiseQuery={setQueryFor}
                    chargeActions={chargeActions}
                  />
                  {invoiceErrorEl("-mt-6")}
                </div>

                {plan && (
                  <RightColumn
                    view={view}
                    plan={plan}
                    onPay={openPayment}
                    paying={paying}
                    payError={payOpen ? null : payError}
                    onInvoice={downloadInvoice}
                    invoiceBusy={invoiceBusy}
                  />
                )}
              </div>
            ) : (
              // Phone/tablet: banner, event details, payments, price breakdown,
              // policy, packages, timeline (Figma 4409:136850).
              <div className="flex flex-col gap-4 sm:gap-5">
                {noticeEl}
                {bannerEl(true)}
                <EventDetailsCard view={view} />
                {plan && (
                  <RightColumn
                    view={view}
                    plan={plan}
                    onPay={openPayment}
                    paying={paying}
                    payError={payOpen ? null : payError}
                    onInvoice={downloadInvoice}
                    invoiceBusy={invoiceBusy}
                    stacked
                  />
                )}
                {invoiceErrorEl("-mt-2")}
                <PackagesCard view={view} onOpenPackage={setOpenPackage} onReviewProposal={setReviewingProposal} compact />
                <TimelineCard
                  view={view}
                  now={now}
                  onReviewProposal={setReviewingProposal}
                  onInvoice={() => downloadInvoice()}
                  invoiceBusy={invoiceBusy !== null}
                  onRaiseQuery={setQueryFor}
                  chargeActions={chargeActions}
                  compact
                />
              </div>
            )}

            {payOpen && plan?.next && (
              <PaymentModal
                plan={plan}
                bookings={view.eventBookings}
                eventTitle={events.length > 1 ? events.map((e) => e.name).join(" & ") : view.eventTitle}
                now={now}
                onClose={() => setPayOpen(false)}
                onPay={pay}
                paying={paying}
                error={chargeError ?? payError}
                onOpenCharge={(item) => openCharge(item, true)}
                onApproveCharge={approveCharge}
                onAskCharge={askAboutCharge}
                chargeBusyId={chargeBusyId}
              />
            )}

            {chargeOpen && openedCharge && (
              <ExtraChargeModal
                key={openedCharge.charge._id}
                item={openedCharge}
                booking={view.eventBookings.find((b) => b.bookingId === openedCharge.ref)}
                now={now}
                addsTo={chargeAddsTo}
                onClose={() => setChargeOpen(null)}
                onBack={
                  chargeOpen.fromPay && plan?.next
                    ? () => {
                        setChargeOpen(null);
                        openPayment();
                      }
                    : undefined
                }
                onApprove={() => approveCharge(openedCharge)}
                onAsk={() => askAboutCharge(openedCharge)}
                busy={chargeBusyId === openedCharge.charge._id}
                error={chargeError}
              />
            )}

            {chargesListOpen && charges && (
              <ChargesListModal
                items={charges.pending}
                bookings={view.eventBookings}
                now={now}
                onClose={() => setChargesListOpen(false)}
                onOpen={(item) => openCharge(item)}
                onApprove={approveCharge}
                onAsk={askAboutCharge}
                busyId={chargeBusyId}
                error={chargeError}
              />
            )}

            {chargeQuery && queriedCharge && queriedChargeBooking && (
              <QueryModal
                booking={queriedChargeBooking}
                charge={queriedCharge.charge}
                allReferences={view.eventBookings.map((b) => b.bookingId)}
                now={now}
                onClose={() => setChargeQuery(null)}
                onSent={() => setReloadKey((k) => k + 1)}
              />
            )}

            {queryBooking && (
              <QueryModal
                booking={queryBooking}
                allReferences={view.eventBookings.map((b) => b.bookingId)}
                now={now}
                onClose={() => setQueryFor(null)}
                onSent={() => {
                  setReloadKey((k) => k + 1);
                }}
              />
            )}

            {openPackage && (
              <BookingPackagePanel
                bookingReference={openPackage}
                onClose={() => setOpenPackage(null)}
                onReviewProposal={(reference) => {
                  setOpenPackage(null);
                  setReviewingProposal(reference);
                }}
              />
            )}

            {customising && (
              <ReviewProposalPanel
                key={customising}
                bookingReference={customising}
                startWithChanges
                onClose={() => setCustomising(null)}
                onResolved={handleProposalResolved}
                onStale={() => setReloadKey((key) => key + 1)}
              />
            )}

            {reviewingProposal && (
              <ReviewProposalPanel
                bookingReference={reviewingProposal}
                onClose={() => setReviewingProposal(null)}
                onResolved={handleProposalResolved}
                onStale={() => setReloadKey((key) => key + 1)}
              />
            )}
          </>
        )}
      </div>
    </>
  );
}
