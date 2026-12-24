"use client";

import { useRef } from "react";

export default function OtpInputGroup({
  value,
  onChange,
  hasError,
  isVerified = false,
  variant = "default",
}: {
  value: string;
  onChange: (value: string) => void;
  hasError: boolean;
  /** Green "verified" border (the login modal's success state). */
  isVerified?: boolean;
  /** "modal" follows the login-modal designs: dash placeholders, fixed 56px boxes. */
  variant?: "default" | "modal";
}) {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  function updateDigit(index: number, raw: string) {
    const digits = raw.replace(/\D/g, "");

    if (digits.length > 1) {
      const next = digits.slice(0, 6);
      onChange(next);
      inputRefs.current[Math.min(next.length, 5)]?.focus();
      return;
    }

    const otpChars = value.padEnd(6, " ").split("");
    otpChars[index] = digits;
    const next = otpChars.join("").replace(/\s/g, "");
    onChange(next);
    if (digits && index < 5) inputRefs.current[index + 1]?.focus();
  }

  function handlePaste(event: React.ClipboardEvent<HTMLInputElement>) {
    event.preventDefault();
    const digits = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!digits) return;
    onChange(digits);
    inputRefs.current[Math.min(digits.length, 5)]?.focus();
  }

  function handleKeyDown(index: number, event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Backspace" && !value[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  }

  return (
    <div
      className={
        variant === "modal"
          ? "flex w-full max-w-[410px] items-center justify-between gap-2"
          : "flex w-full items-center justify-between"
      }
    >
      {Array.from({ length: 6 }).map((_, index) => (
        <input
          key={index}
          ref={(element) => {
            inputRefs.current[index] = element;
          }}
          autoFocus={index === 0}
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          placeholder={variant === "modal" ? "-" : undefined}
          value={value[index] || ""}
          onChange={(event) => updateDigit(index, event.target.value)}
          onKeyDown={(event) => handleKeyDown(index, event)}
          onPaste={handlePaste}
          readOnly={isVerified}
          className={`h-14 rounded-[15px] border bg-white text-center font-figtree text-[18px] outline-none transition-colors ${
            variant === "modal"
              ? "min-w-0 max-w-14 flex-1 font-normal text-[#030303] placeholder:text-[#9F9FA9]"
              : "w-14 shrink-0 font-semibold text-brand-950"
          } ${
            isVerified
              ? "border-[#008236]"
              : hasError
                ? variant === "modal"
                  ? "border-[#C81E0D]"
                  : "border-error-700"
                : "border-[#E4E4E7] focus:border-brand-primary focus:ring-1 focus:ring-brand-primary"
          }`}
        />
      ))}
    </div>
  );
}
