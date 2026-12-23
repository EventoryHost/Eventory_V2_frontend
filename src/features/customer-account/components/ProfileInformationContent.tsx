"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useCustomerSession } from "@/features/customer-auth/hooks/useCustomerSession";
import {
  setCustomerPassword,
  updateCustomerEmail,
  updateCustomerProfile,
} from "@/features/customer-auth/services/authService";
import { updateCustomer, type Customer } from "@/lib/customerSession";
import ProfileField, { FIELD_BOX_CLASS } from "./ProfileField";
import PhoneEditForm from "./PhoneEditForm";
import WhatsAppConsentToggle from "@/features/customer-whatsapp/components/WhatsAppConsentToggle";

type EditableField = "name" | "phone" | "email" | "password";

/** The two options the design offers. The model also allows Other/PreferNotToSay. */
const GENDER_OPTIONS: Customer["gender"][] = ["Male", "Female"];

function SaveRow({
  isBusy,
  onSave,
  onCancel,
  saveLabel = "Save",
}: {
  isBusy: boolean;
  onSave: () => void;
  onCancel: () => void;
  saveLabel?: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={onSave}
        disabled={isBusy}
        className="rounded-full bg-brand-primary px-4 py-1.5 text-[14px] font-medium text-white disabled:opacity-60"
      >
        {isBusy ? "Saving…" : saveLabel}
      </button>
      <button
        type="button"
        onClick={onCancel}
        className="text-[14px] font-medium text-[#71717B] hover:underline"
      >
        Cancel
      </button>
    </div>
  );
}

/** Figma 4452:72040 radio: 20px black dot-in-ring when picked, 16px grey ring otherwise. */
function MobileRadio({ checked }: { checked: boolean }) {
  return (
    <span
      aria-hidden
      className={`flex shrink-0 items-center justify-center rounded-full border-[1.5px] ${
        checked ? "size-5 border-black p-[3px]" : "size-4 border-[#71717B]"
      }`}
    >
      {checked && <span className="size-full rounded-full bg-black" />}
    </span>
  );
}

const MOBILE_LABEL = "text-[14px] leading-5 text-[#3F3F47]";
const MOBILE_BOX =
  "flex w-full items-center gap-4 rounded-lg border-[0.5px] border-[#E4E4E7] bg-white px-[14px] py-4 text-[16px] leading-6";

export default function ProfileInformationContent() {
  const { session } = useCustomerSession();

  const [editing, setEditing] = useState<EditableField | null>(null);
  const [draft, setDraft] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function startEditing(field: EditableField, initial: string) {
    setEditing(field);
    setDraft(initial);
    setError(null);
    setNotice(null);
  }

  function stopEditing() {
    setEditing(null);
    setDraft("");
    setError(null);
  }

  /** Every save funnels through here so the store, the busy flag and the error banner stay in step. */
  async function runSave(action: () => Promise<Customer | void>, successNotice?: string) {
    if (!session) return;
    setIsBusy(true);
    setError(null);
    try {
      const updated = await action();
      if (updated) updateCustomer(updated);
      setNotice(successNotice ?? "Saved.");
      stopEditing();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save that. Try again.");
    } finally {
      setIsBusy(false);
    }
  }

  if (!session) return null;

  const hasPassword = session.authProviders?.some((provider) => provider.provider === "local");

  return (
    <>
      {/* Phone layout — Figma 4452:72040 (read) / 4452:72152 (editing the name). */}
      <div className="flex flex-col gap-3 pb-6 lg:hidden">
        <div className="flex items-center gap-2">
          <Link href="/account" aria-label="Back to account" className="shrink-0">
            <ArrowLeft className="size-6 text-[#030303]" />
          </Link>
          <h1 className="min-w-0 flex-1 text-[20px] font-semibold leading-7 text-[#030303]">Personal Information</h1>
        </div>

        <div className="flex flex-col gap-5">
          {/* Full name */}
          <div className="flex flex-col gap-2">
            <p className={editing === "name" ? "text-[14px] font-bold leading-5 text-[#3F3F47]" : MOBILE_LABEL}>
              Full Name
            </p>
            {editing === "name" ? (
              <>
                <input
                  aria-label="Full name"
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  maxLength={120}
                  className="w-full rounded-lg border-2 border-[#9F9FA9] bg-white px-[14px] py-4 text-[16px] leading-6 text-[#030303] outline-none"
                />
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => {
                      const name = draft.trim();
                      if (!name) {
                        setError("Name can't be empty.");
                        return;
                      }
                      runSave(() => updateCustomerProfile(session.id, { name }));
                    }}
                    className="rounded-xl bg-brand-primary px-5 py-2 text-[14px] leading-5 text-white disabled:opacity-60"
                  >
                    {isBusy ? "Saving…" : "Save"}
                  </button>
                  <button type="button" onClick={stopEditing} className="rounded-xl px-5 py-2 text-[14px] leading-5 text-[#030303]">
                    Cancel
                  </button>
                </div>
              </>
            ) : (
              <div className={MOBILE_BOX}>
                <span className="min-w-0 flex-1 truncate text-[#030303]">{session.name || "Not set"}</span>
                <button type="button" onClick={() => startEditing("name", session.name ?? "")} className="shrink-0 font-semibold text-[#1447E6]">
                  Edit
                </button>
              </div>
            )}
          </div>

          {/* Gender */}
          <fieldset className="flex flex-col gap-2">
            <legend className={`${MOBILE_LABEL} mb-2`}>Your Gender</legend>
            <div className="flex items-center gap-3">
              {GENDER_OPTIONS.map((option) => (
                <label key={option} className="flex cursor-pointer items-center gap-2">
                  <input
                    type="radio"
                    name="gender-mobile"
                    value={option}
                    checked={session.gender === option}
                    disabled={isBusy}
                    onChange={() => runSave(() => updateCustomerProfile(session.id, { gender: option }))}
                    className="peer sr-only"
                  />
                  <MobileRadio checked={session.gender === option} />
                  <span className={`text-[16px] leading-6 text-[#030303] ${session.gender === option ? "font-semibold" : ""}`}>{option}</span>
                </label>
              ))}
            </div>
          </fieldset>

          {/* Mobile number */}
          <div className="flex flex-col gap-2">
            <p className={MOBILE_LABEL}>Mobile Number</p>
            {editing === "phone" ? (
              <PhoneEditForm
                onCancel={stopEditing}
                onSaved={(customer) => {
                  updateCustomer(customer);
                  setNotice("Mobile number updated.");
                  stopEditing();
                }}
              />
            ) : (
              <div className={MOBILE_BOX}>
                <span className="min-w-0 flex-1 truncate text-[#030303]">{session.phone || "Not set"}</span>
                <button type="button" onClick={() => startEditing("phone", "")} className="shrink-0 font-semibold text-[#1447E6]">
                  Edit
                </button>
              </div>
            )}
          </div>

          {/* Email */}
          <div className="flex flex-col gap-2">
            <p className={MOBILE_LABEL}>Email</p>
            {editing === "email" ? (
              <>
                <input
                  type="email"
                  autoComplete="email"
                  aria-label="Email address"
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  className="w-full rounded-lg border-2 border-[#9F9FA9] bg-white px-[14px] py-4 text-[16px] leading-6 text-[#030303] outline-none"
                />
                <p className="text-[12px] leading-[18px] text-[#71717B]">Changing this marks the address unverified.</p>
                <SaveRow
                  isBusy={isBusy}
                  onCancel={stopEditing}
                  onSave={() => {
                    const email = draft.trim();
                    if (!email) {
                      setError("Email can't be empty.");
                      return;
                    }
                    runSave(() => updateCustomerEmail(session.id, email), "Email updated — it's not verified yet.");
                  }}
                />
              </>
            ) : (
              <div className={MOBILE_BOX}>
                <span className="min-w-0 flex-1 truncate text-[#030303]">{session.email || "Not set"}</span>
                <button type="button" onClick={() => startEditing("email", session.email ?? "")} className="shrink-0 font-semibold text-[#1447E6]">
                  Edit
                </button>
              </div>
            )}
          </div>

          {error && <p className="text-[12px] leading-[18px] text-[#C81E0D]">{error}</p>}
          {notice && !error && <p className="text-[12px] leading-[18px] text-[#008236]">{notice}</p>}
        </div>
      </div>

      {/* Laptop layout */}
      <div className="hidden flex-col gap-6 lg:flex lg:flex-row lg:items-start lg:gap-8">
      {/* Left column — the form */}
      <section className="flex min-w-0 flex-1 flex-col gap-4">
        <h1 className="text-[24px] font-semibold leading-8 text-[#030303]">Profile Information</h1>

        <div className="@container rounded-[20px] border border-[#E4E4E7] bg-white p-[19px]">
          <div className="flex w-full max-w-[464px] flex-col gap-8">
            {/* Full name + gender */}
            <div className="flex flex-col gap-3">
              <ProfileField
                label="Full Name"
                isEditing={editing === "name"}
                onEdit={() => startEditing("name", session.name ?? "")}
                onCancel={stopEditing}
                value={session.name || "Not set"}
              >
                {/* Figma 4452:120529 — the Save button sits beside the field, outside the 464px column. */}
                <div className="flex w-full flex-col gap-3 @[440px]:w-[min(632px,calc(100cqw-38px))] @[440px]:max-w-none @[440px]:flex-row @[440px]:items-start @[440px]:gap-[35px]">
                  <input
                    aria-label="Full name"
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    maxLength={120}
                    className="h-12 w-full min-w-0 flex-1 rounded-xl border border-[#18181B] bg-white px-[15px] text-[14px] leading-5 font-medium text-[#030303] outline-none"
                  />
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => {
                      const name = draft.trim();
                      if (!name) {
                        setError("Name can't be empty.");
                        return;
                      }
                      runSave(() => updateCustomerProfile(session.id, { name }));
                    }}
                    className="flex h-12 w-full shrink-0 items-center justify-center rounded-xl bg-brand-primary px-6 text-[16px] leading-6 font-semibold text-[#FAFAFA] disabled:opacity-60 @[440px]:w-[133px]"
                  >
                    {isBusy ? "Saving…" : "Save"}
                  </button>
                </div>
              </ProfileField>

              {/* Gender saves on selection — the design gives it no Edit control of its own. */}
              <fieldset className="flex flex-col gap-3">
                <legend className="text-[14px] leading-5 text-[#71717B]">Your Gender</legend>
                <div className="flex items-center gap-3">
                  {GENDER_OPTIONS.map((option) => (
                    <label key={option} className="flex cursor-pointer items-center gap-2">
                      <input
                        type="radio"
                        name="gender"
                        value={option}
                        checked={session.gender === option}
                        disabled={isBusy}
                        onChange={() => runSave(() => updateCustomerProfile(session.id, { gender: option }))}
                        className="peer sr-only"
                      />
                      {/* Figma 4452:117379 — grey radio art: 18px filled when picked, 16px ring otherwise. */}
                      <span className="flex size-[18px] items-center justify-center rounded-full peer-focus-visible:ring-2 peer-focus-visible:ring-brand-primary/40">
                        <img
                          src={`/images/customer/account/radio/${editing === "name" ? "edit-" : ""}${session.gender === option ? "checked" : "unchecked"}.svg`}
                          alt=""
                          className={editing !== "name" && session.gender !== option ? "size-4" : "size-[18px]"}
                        />
                      </span>
                      <span className={`text-[12px] leading-[18px] ${editing === "name" ? "text-[#030303]" : "text-[#71717B]"}`}>{option}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>

            {/* Mobile */}
            <ProfileField
              label="Mobile Number"
              isEditing={editing === "phone"}
              onEdit={() => startEditing("phone", "")}
              onCancel={stopEditing}
              value={session.phone || "Not set"}
            >
              <PhoneEditForm
                onCancel={stopEditing}
                onSaved={(customer) => {
                  updateCustomer(customer);
                  setNotice("Mobile number updated.");
                  stopEditing();
                }}
              />
            </ProfileField>

            <WhatsAppConsentToggle phone={session.phone} source="profile" />

            {/* Email */}
            <ProfileField
              label="Email"
              isEditing={editing === "email"}
              onEdit={() => startEditing("email", session.email ?? "")}
              onCancel={stopEditing}
              value={session.email || "Not set"}
            >
              <div className="flex flex-col gap-3">
                <input
                  type="email"
                  autoComplete="email"
                  aria-label="Email address"
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  className={`${FIELD_BOX_CLASS} text-[#030303] outline-none focus:border-brand-primary`}
                />
                <p className="text-[12px] leading-[18px] text-[#71717B]">
                  Changing this marks the address unverified.
                </p>
                <SaveRow
                  isBusy={isBusy}
                  onCancel={stopEditing}
                  onSave={() => {
                    const email = draft.trim();
                    if (!email) {
                      setError("Email can't be empty.");
                      return;
                    }
                    runSave(
                      () => updateCustomerEmail(session.id, email),
                      "Email updated — it's not verified yet."
                    );
                  }}
                />
              </div>
            </ProfileField>

            {/* Password */}
            <ProfileField
              label="Password"
              isEditing={editing === "password"}
              onEdit={() => startEditing("password", "")}
              onCancel={stopEditing}
              value={hasPassword ? "••••••••" : "Not set"}
            >
              <div className="flex flex-col gap-3">
                <input
                  type="password"
                  autoComplete="new-password"
                  aria-label="New password"
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder="At least 8 characters"
                  className={`${FIELD_BOX_CLASS} text-[#030303] outline-none focus:border-brand-primary`}
                />
                <SaveRow
                  isBusy={isBusy}
                  onCancel={stopEditing}
                  saveLabel={hasPassword ? "Update password" : "Set password"}
                  onSave={() => {
                    if (draft.length < 8) {
                      setError("Password must be at least 8 characters.");
                      return;
                    }
                    runSave(() => setCustomerPassword(draft), "Password updated.");
                  }}
                />
              </div>
            </ProfileField>

            {error && <p className="text-[12px] leading-[18px] text-[#C81E0D]">{error}</p>}
            {notice && !error && (
              <p className="text-[12px] leading-[18px] text-[#008236]">{notice}</p>
            )}
          </div>
        </div>
      </section>

      {/* Right column — FAQs. The design ships this card empty, so it stays a
          shell until someone supplies the questions. */}
      <section className="flex w-full flex-col gap-4 lg:w-[316px] lg:shrink-0">
        <h2 className="text-[24px] font-semibold leading-8 text-[#030303]">FAQs</h2>
        <div className="min-h-[200px] rounded-[20px] border border-[#E4E4E7] bg-white lg:min-h-[538px]" />
      </section>
    </div>
    </>
  );
}
