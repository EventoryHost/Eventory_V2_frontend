import { getAccessToken } from "./customerSession";

/**
 * The Authorization header for /api/upload: the vendor's token on the vendor
 * dashboard, the customer's elsewhere. Lets the upload route tell signed-in
 * uploads from anonymous ones (see src/app/api/upload/uploadPolicy.ts).
 * Empty when nobody is signed in — guests can still attach photos.
 */
export function uploadAuthHeaders(): Record<string, string> {
  if (typeof window === "undefined") return {};
  let token: string | null = null;
  try {
    const vendor = localStorage.getItem("vendor_token");
    const onDashboard = window.location.pathname.startsWith("/dashboard");
    token = onDashboard ? vendor || getAccessToken() : getAccessToken() || vendor;
  } catch {
    token = null;
  }
  return token ? { Authorization: `Bearer ${token}` } : {};
}
