// src/app/auth/page.tsx
import AuthPage from "@/features/customer-auth/components/AuthPage";
import { safeRedirect } from "@/features/customer-auth/utils/safeRedirect";

/** The customer login page — where every "log in" entry point lands first. */
export default async function Auth({
  searchParams,
}: {
  searchParams: Promise<{ redirectTo?: string }>;
}) {
  const { redirectTo } = await searchParams;

  return <AuthPage redirectTo={safeRedirect(redirectTo)} />;
}
