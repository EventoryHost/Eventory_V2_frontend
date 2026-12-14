import { apiFetch } from "./apiClient";

// Customer WhatsApp notification consent — Eventory_V2_backend
// src/routes/customerWhatsAppRoutes.js. The backend only messages customers
// whose consent status is "opted_in" and whose phone is verified, so nothing
// is sent until the customer turns this on themselves.

export type WhatsAppConsentSource = "signup" | "checkout" | "booking" | "profile" | "settings" | "support";

export interface WhatsAppConsent {
  optedIn: boolean;
  /** null: never asked or never answered. */
  status: "opted_in" | "opted_out" | null;
  optedInAt: string | null;
  optedOutAt: string | null;
  source: WhatsAppConsentSource | null;
  phone: string | null;
  isPhoneVerified: boolean;
}

interface ConsentResponse {
  success: boolean;
  data: WhatsAppConsent;
  message?: string;
  /** Set when the customer opted in without a verified phone. */
  warning?: string;
}

export async function getWhatsAppConsent(): Promise<WhatsAppConsent> {
  const res = await apiFetch<ConsentResponse>("/customer/whatsapp-consent");
  return res.data;
}

export async function setWhatsAppConsent(
  optIn: boolean,
  source: WhatsAppConsentSource
): Promise<{ consent: WhatsAppConsent; warning?: string }> {
  const res = await apiFetch<ConsentResponse>("/customer/whatsapp-consent", {
    method: "PUT",
    body: { optIn, source },
  });
  return { consent: res.data, warning: res.warning };
}
