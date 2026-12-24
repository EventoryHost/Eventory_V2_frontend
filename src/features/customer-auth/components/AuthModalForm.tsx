"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import type { UseAuthFormReturn } from "../hooks/useAuthForm";
import GoogleIcon from "./GoogleIcon";
import OtpInputGroup from "./OtpInputGroup";

const LABEL = "font-figtree text-[14px] font-medium leading-5 tracking-[-0.02em] text-[#71717B]";
const PILL_BASE =
  "flex h-12 w-full items-center gap-2 rounded-full border bg-white px-4 transition-colors focus-within:border-brand-primary";
const PILL = `${PILL_BASE} border-[#E4E4E7]`;
/** The set-password fields use the stronger neutral border in the design. */
const PILL_STRONG = `${PILL_BASE} border-[#9F9FA9]`;
const PILL_INPUT =
  "h-full min-w-0 flex-1 bg-transparent font-figtree text-[16px] tracking-[-0.02em] text-[#030303] outline-none placeholder:text-[#9F9FA9]";
const PRIMARY_BTN =
  "flex h-12 w-full items-center justify-center rounded-full bg-brand-primary px-4 font-figtree text-[16px] font-semibold tracking-[-0.02em] text-[#FAFAFA] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:hover:opacity-100";
/** Disabled looks differ by screen: the OTP step goes grey, the others a faded pink. */
const DISABLED_PINK = "disabled:bg-[#FBB1BC] disabled:text-white";
const DISABLED_GREY = "disabled:bg-[#F4F4F5] disabled:text-[#71717B]";
const OUTLINE_BTN =
  "flex w-full items-center justify-center rounded-full border border-[#D92640] px-7 py-3 font-figtree text-[16px] font-semibold leading-6 text-[#D92640] transition-colors hover:bg-[#FFF1F3]";

const CONTINUE_LABEL: Record<string, string> = {
  phone: "Send OTP",
  otp: "Continue",
  "set-password": "Save & Continue",
  "phone-password": "Continue",
};

function PhoneField({ form, autoFocus }: { form: UseAuthFormReturn; autoFocus?: boolean }) {
  return (
    <label className="flex flex-col gap-3.5">
      <span className={LABEL}>Phone</span>
      <div className={PILL}>
        <span className="font-figtree text-[16px] tracking-[-0.02em] text-[#9F9FA9]">+91</span>
        <input
          type="tel"
          inputMode="numeric"
          maxLength={10}
          autoFocus={autoFocus}
          value={form.phone}
          onChange={(event) => form.setPhone(event.target.value.replace(/\D/g, "").slice(0, 10))}
          aria-label="Mobile number"
          className={PILL_INPUT}
        />
      </div>
    </label>
  );
}

function NameField({ form }: { form: UseAuthFormReturn }) {
  return (
    <label className="flex flex-col gap-3.5">
      <span className={LABEL}>What&apos;s your Name?</span>
      <div className={PILL}>
        <input
          type="text"
          autoFocus
          value={form.name}
          onChange={(event) => form.setName(event.target.value)}
          placeholder="Full name"
          autoComplete="name"
          aria-label="Full name"
          className={PILL_INPUT}
        />
      </div>
    </label>
  );
}

function PasswordField({
  label,
  value,
  onChange,
  placeholder,
  autoComplete,
  autoFocus,
  strong,
}: {
  strong?: boolean;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  autoComplete: string;
  autoFocus?: boolean;
}) {
  return (
    <label className="flex w-full flex-col gap-3.5">
      <span className={LABEL}>{label}</span>
      <div className={strong ? PILL_STRONG : PILL}>
        <input
          type="password"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          autoFocus={autoFocus}
          aria-label={label}
          className={PILL_INPUT}
        />
      </div>
    </label>
  );
}

/**
 * Form body for the login modal (Figma 3641:54428 / 4191:39619 / 3641:55320 /
 * 3641:55393 / 3641:55468). The /auth page keeps using the shared AuthForm —
 * both are driven by the same `useAuthForm` state, only the presentation
 * differs. Pair with `useAuthForm(…, "login", { showOtpVerified: true })` so
 * the OTP step can show its green "verified" state.
 */
export default function AuthModalForm({
  form,
  variant = "modal",
  onGoogle,
  loginHref = "/auth",
  registerHref = "/register",
}: {
  form: UseAuthFormReturn;
  /**
   * "modal" = the centred login modal. "page" = the phone layout of /auth and
   * /register (Figma 3922:37318 …): "Log In" wording, a Google option under
   * the form, and Sign Up / Log In as real links between the two routes.
   */
  variant?: "modal" | "page";
  /** Shows "or / Continue with Google" under the form (page variant only). Omit to hide it. */
  onGoogle?: () => void;
  /** Where the page variant's Log In / Sign Up links go — carries redirectTo along. */
  loginHref?: string;
  registerHref?: string;
}) {
  const verb = variant === "page" ? "Log In" : "Sign In";
  const {
    intent,
    step,
    otp,
    setOtp,
    otpVerified,
    password,
    setPassword,
    confirmPassword,
    setConfirmPassword,
    loading,
    error,
    resendTimer,
    canContinue,
    passwordMismatch,
    handleContinue,
    handleResendOtp,
    handleSkipSetPassword,
    switchToPasswordLogin,
    switchToPhoneEntry,
    switchToRegister,
    switchToLogin,
  } = form;

  const otpError = step === "otp" && !otpVerified && Boolean(error);
  // A password / phone error sits under the fields; the OTP one sits under the boxes.
  const showSpinner = loading && !otpVerified;

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void handleContinue();
      }}
      className="flex flex-col"
    >
      <AnimatePresence mode="wait">
        {step === "phone-password" && (
          <motion.div
            key={step}
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -12 }}
            transition={{ duration: 0.2 }}
            className="flex flex-col gap-5"
          >
            <PhoneField form={form} autoFocus />

            <div className="flex flex-col items-end gap-3">
              <PasswordField
                label="Password"
                value={password}
                onChange={setPassword}
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={switchToPhoneEntry}
                className="font-figtree text-[14px] font-medium leading-5 tracking-[-0.02em] text-brand-primary hover:underline"
              >
                Forgot your password ?
              </button>
            </div>
          </motion.div>
        )}

        {step === "phone" && (
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 12 }}
            transition={{ duration: 0.2 }}
            className="flex flex-col gap-5"
          >
            {intent === "register" && <NameField form={form} />}
            <PhoneField form={form} autoFocus={intent !== "register"} />
          </motion.div>
        )}

        {step === "otp" && (
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 12 }}
            transition={{ duration: 0.2 }}
            className="flex flex-col gap-8"
          >
            <div className="flex flex-col gap-2">
              <OtpInputGroup
                value={otp}
                onChange={setOtp}
                hasError={otpError}
                isVerified={otpVerified}
                variant="modal"
              />
              {otpVerified && (
                <p role="status" className="font-figtree text-[14px] leading-8 tracking-[-0.01em] text-[#008236]">
                  OTP verified
                </p>
              )}
              {otpError && (
                <p role="alert" className="font-figtree text-[14px] leading-8 tracking-[-0.01em] text-[#C81E0D]">
                  {error}
                </p>
              )}
            </div>

            <div className="flex items-start justify-between font-figtree text-[16px] leading-8 tracking-[-0.01em]">
              <span className="text-[#9F9FA9]">{resendTimer > 0 ? `Resend in ${resendTimer} s` : "Didn't get it?"}</span>
              <button
                type="button"
                onClick={handleResendOtp}
                disabled={loading || resendTimer > 0}
                className="text-brand-primary hover:underline disabled:cursor-not-allowed disabled:no-underline disabled:opacity-40"
              >
                Resend
              </button>
            </div>
          </motion.div>
        )}

        {step === "set-password" && (
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 12 }}
            transition={{ duration: 0.2 }}
            className="flex flex-col gap-[42px]"
          >
            <p
              className={`font-figtree tracking-[-0.01em] text-[#9F9FA9] ${
                variant === "page" ? "text-[14px] leading-5" : "text-[16px] leading-[1.35]"
              }`}
            >
              Set a password so you can log in faster next time without the need for OTP ( Optional - can be done
              later)
            </p>
            <div className="flex flex-col gap-5">
              <PasswordField
                strong
                label="Password"
                value={password}
                onChange={setPassword}
                placeholder="At least 8 characters"
                autoComplete="new-password"
                autoFocus
              />
              <PasswordField
                strong
                label="Confirm password"
                value={confirmPassword}
                onChange={setConfirmPassword}
                placeholder="Re-enter your password"
                autoComplete="new-password"
              />
              {passwordMismatch && (
                <p className="font-figtree text-[12px] text-[#C81E0D]">Passwords don&apos;t match.</p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {error && step !== "otp" && (
        <p role="alert" className="mt-4 font-figtree text-[12px] font-medium text-[#C81E0D]">
          {error}
        </p>
      )}

      <div
        className={`flex flex-col ${step === "set-password" ? "gap-3" : "gap-5"} ${
          step === "otp"
            ? "mt-10"
            : step === "set-password"
              ? "mt-8"
              : step === "phone" && intent === "register"
                ? "mt-10"
                : step === "phone"
                  ? "mt-5"
                  : "mt-6"
        }`}
      >
        <button
          type="submit"
          disabled={!canContinue || loading || otpError}
          className={`${PRIMARY_BTN} ${step === "otp" ? DISABLED_GREY : DISABLED_PINK}`}
        >
          {showSpinner ? <Loader2 className="h-5 w-5 animate-spin" /> : CONTINUE_LABEL[step]}
        </button>

        {step === "phone-password" && (
          <button type="button" onClick={switchToPhoneEntry} className={OUTLINE_BTN}>
            {verb} with OTP
          </button>
        )}

        {step === "phone" && intent === "login" && (
          <button type="button" onClick={switchToPasswordLogin} className={OUTLINE_BTN}>
            {verb} with password
          </button>
        )}

        {step === "set-password" && (
          <button
            type="button"
            onClick={handleSkipSetPassword}
            className={`flex h-12 w-full items-center justify-center rounded-full font-figtree text-[16px] text-[#D92640] transition-colors hover:bg-[#FFF1F3] ${
              variant === "page" ? "font-medium" : "font-semibold"
            }`}
          >
            Skip
          </button>
        )}
      </div>

      {variant === "page" && onGoogle && (step === "phone" || step === "phone-password") && (
        <>
          <div className="mt-8 flex items-center gap-4">
            <span className="h-px flex-1 bg-[#E4E4E7]" />
            <span className="font-figtree text-[14px] font-medium leading-5 tracking-[-0.02em] text-[#9F9FA9]">or</span>
            <span className="h-px flex-1 bg-[#E4E4E7]" />
          </div>
          <button
            type="button"
            onClick={onGoogle}
            className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-full border border-[#E4E4E7] bg-white px-4 font-figtree text-[16px] font-medium tracking-[-0.02em] text-[#3F3F47] transition-colors hover:bg-[#FAFAFA]"
          >
            <GoogleIcon className="h-5 w-5" />
            Continue with Google
          </button>
        </>
      )}

      {step === "phone-password" && (
        <p
          className={`text-center font-figtree text-[14px] font-medium leading-5 tracking-[-0.02em] text-[#71717B] ${
            variant === "page" ? "mt-6" : "mt-8"
          }`}
        >
          Don&apos;t have an account ?{" "}
          {variant === "page" ? (
            <Link href={registerHref} className="text-brand-primary hover:underline">
              Sign Up
            </Link>
          ) : (
            <button type="button" onClick={switchToRegister} className="text-brand-primary hover:underline">
              Create Account
            </button>
          )}
        </p>
      )}

      {step === "phone" && intent === "register" && (
        <p
          className={`text-center font-figtree text-[14px] font-medium leading-5 tracking-[-0.02em] text-[#71717B] ${
            variant === "page" ? "mt-6" : "mt-6"
          }`}
        >
          Already have an account{variant === "page" ? "?" : " ?"}{" "}
          {variant === "page" ? (
            <Link href={loginHref} className="text-brand-primary hover:underline">
              Log In
            </Link>
          ) : (
            <button type="button" onClick={switchToLogin} className="text-brand-primary hover:underline">
              Sign In
            </button>
          )}
        </p>
      )}
    </form>
  );
}
