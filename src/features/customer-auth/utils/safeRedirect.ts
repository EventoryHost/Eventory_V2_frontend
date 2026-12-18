/**
 * Only same-origin paths are honoured — "//evil.example" is a
 * protocol-relative URL the browser would treat as another origin, so it's
 * rejected along with anything that isn't a plain absolute path.
 */
export function safeRedirect(value: string | string[] | undefined) {
  if (typeof value !== "string") return "/";
  if (!value.startsWith("/") || value.startsWith("//")) return "/";
  return value;
}
