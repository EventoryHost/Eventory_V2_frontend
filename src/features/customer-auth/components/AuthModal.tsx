"use client";

import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import type { AuthSuccessPayload } from "../types";
import { useAuthForm } from "../hooks/useAuthForm";
import Image from "next/image";
import AuthModalForm from "./AuthModalForm";

export default function AuthModal({
  isOpen,
  onClose,
  onAuthenticated,
}: {
  isOpen: boolean;
  onClose: () => void;
  onAuthenticated?: (payload: AuthSuccessPayload) => void;
}) {
  const form = useAuthForm(
    (payload) => {
      onAuthenticated?.(payload);
      onClose();
    },
    "login",
    { showOtpVerified: true }
  );

  // Heading + sub-line per step (Figma 3641:54428 sign in, 3641:55320 OTP).
  const registering = form.intent === "register" && form.step === "phone";
  const heading =
    form.step === "otp"
      ? "Enter OTP"
      : form.step === "set-password"
        ? "Set password"
        : registering
          ? "Create Account"
          : "Sign In";
  // Set password (Figma 3641:60705) has no sub-line in the header; its copy sits in the form.
  const subheading =
    form.step === "otp"
      ? `We have sent you an OTP at your number +91${form.phone}`
      : form.step === "set-password"
        ? ""
        : registering
          ? "Join Eventory in 30 Seconds"
          : "Sign In to your account";

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Log in or create an account"
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.2 }}
            className="relative w-full max-w-[488px] rounded-[24px] border border-[#E4E4E7] bg-white px-6 py-10 shadow-2xl sm:px-8"
          >
            <button
              type="button"
              aria-label="Close"
              onClick={onClose}
              className="absolute top-5 right-5 flex h-6 w-6 items-center justify-center text-[#030303] transition-opacity hover:opacity-60"
            >
              <X size={24} />
            </button>

            <div className="mx-auto flex w-full max-w-[424px] flex-col items-center">
              <div className="flex flex-col items-center gap-6 text-center">
                <Image src="/images/customer/auth/ev-icon.svg" alt="Eventory" width={31} height={31} />
                <div className="flex flex-col items-center gap-1">
                  <h2 className="font-figtree text-[24px] font-semibold leading-8 tracking-[-0.01em] text-black">
                    {heading}
                  </h2>
                  {subheading && (
                    <p
                      className={`font-figtree text-[14px] leading-5 ${
                        form.step === "otp"
                          ? "tracking-[-0.01em] text-[#71717B]"
                          : "font-medium tracking-[-0.02em] text-[#9F9FA9]"
                      }`}
                    >
                      {subheading}
                    </p>
                  )}
                </div>
              </div>

              <div className={`w-full ${form.step === "otp" ? "mt-6" : "mt-8"}`}>
                <AuthModalForm form={form} />
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
