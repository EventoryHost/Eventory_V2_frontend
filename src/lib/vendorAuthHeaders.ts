/**
 * `Authorization` for the vendor dashboard's calls to the backend's vendor
 * routes (/api/bookings…), from the token saved at OTP login. The backend
 * checks it (VENDOR_AUTH_MODE): without it, those calls are refused once
 * the check is enforced.
 */
export function vendorAuthHeaders(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const token = localStorage.getItem("vendor_token");
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
}
