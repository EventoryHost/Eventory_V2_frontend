"use client";

import { useCustomerSession } from "@/features/customer-auth/hooks/useCustomerSession";
import WhatsAppConsentToggle from "@/features/customer-whatsapp/components/WhatsAppConsentToggle";

/** Account → Settings. Notification preferences for now. */
export default function SettingsContent() {
  const { session } = useCustomerSession();
  if (!session) return null;

  return (
    <section className="flex min-w-0 flex-1 flex-col gap-4">
      <h1 className="text-[24px] font-semibold leading-8 text-[#030303]">Settings</h1>

      <div className="rounded-[20px] border border-[#E4E4E7] bg-white p-[19px]">
        <div className="flex w-full max-w-[560px] flex-col gap-4">
          <h2 className="text-[16px] font-semibold leading-6 text-[#030303]">Notifications</h2>
          <WhatsAppConsentToggle phone={session.phone} source="settings" />
        </div>
      </div>
    </section>
  );
}
