import type { Metadata } from "next";
import TermsPageContent from "@/features/customer-legal/components/TermsPageContent";

export const metadata: Metadata = {
  title: "Terms | Eventory",
  description: "The legal terms that apply to your use of Eventory's website, app and related services.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return <TermsPageContent />;
}
