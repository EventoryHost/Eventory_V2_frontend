// src/app/(customer)/account/settings/page.tsx
import type { Metadata } from "next";
import SettingsContent from "@/features/customer-account/components/SettingsContent";

export const metadata: Metadata = {
  title: "Settings",
};

// Client-side inside SettingsContent; auth gate + sidebar come from the /account layout.
export default function SettingsPage() {
  return <SettingsContent />;
}
