import type { Metadata } from "next";
import PrivacyPolicyPageContent from "@/features/customer-legal/components/PrivacyPolicyPageContent";

export const metadata: Metadata = {
  title: "Privacy Policy | Eventory",
  description: "How Eventory collects, uses, shares, keeps and protects your personal information.",
  alternates: { canonical: "/privacy-policy" },
};

export default function PrivacyPolicyPage() {
  return <PrivacyPolicyPageContent />;
}
