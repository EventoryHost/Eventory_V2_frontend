// src/app/register/page.tsx
import AuthPage from "@/features/customer-auth/components/AuthPage";
import { safeRedirect } from "@/features/customer-auth/utils/safeRedirect";

export default async function Register({
  searchParams,
}: {
  searchParams: Promise<{ redirectTo?: string }>;
}) {
  const { redirectTo } = await searchParams;

  return <AuthPage intent="register" redirectTo={safeRedirect(redirectTo)} />;
}
