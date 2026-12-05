import crypto from "node:crypto";

/**
 * What /api/upload accepts, and who is uploading. Kept apart from the route
 * so it can be unit tested (uploadPolicy.test.ts).
 *
 * Every file kind the site's upload inputs offer is allowed (images, video,
 * audio, PDF/Office documents, CSV/text). Anything a browser would run when
 * opened from our CDN (HTML, SVG, JS…) is refused. The stored extension and
 * Content-Type come from this table, never from the client.
 */

export type UploadKind = "image" | "video" | "audio" | "document";

type FileType = { ext: string; mime: string; kind: UploadKind; magic?: (b: Buffer) => boolean };

const at = (b: Buffer, offset: number, bytes: number[]) => bytes.every((v, i) => b[offset + i] === v);
const ascii = (b: Buffer, offset: number, text: string) => b.subarray(offset, offset + text.length).toString("latin1") === text;
/** ISO media (mp4, mov, m4a, heic, avif, 3gp): "ftyp" at byte 4. */
const ftyp = (b: Buffer) => ascii(b, 4, "ftyp");
/** QuickTime/MP4 video: older files can start with another top-level atom. */
const isoMedia = (b: Buffer) => ["ftyp", "moov", "wide", "mdat", "free", "skip"].some((atom) => ascii(b, 4, atom));
const zip = (b: Buffer) => at(b, 0, [0x50, 0x4b, 0x03, 0x04]);
const ole = (b: Buffer) => at(b, 0, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);

const TYPES: FileType[] = [
  { ext: ".jpg", mime: "image/jpeg", kind: "image", magic: (b) => at(b, 0, [0xff, 0xd8, 0xff]) },
  { ext: ".png", mime: "image/png", kind: "image", magic: (b) => at(b, 0, [0x89, 0x50, 0x4e, 0x47]) },
  { ext: ".webp", mime: "image/webp", kind: "image", magic: (b) => ascii(b, 0, "RIFF") && ascii(b, 8, "WEBP") },
  { ext: ".gif", mime: "image/gif", kind: "image", magic: (b) => ascii(b, 0, "GIF8") },
  { ext: ".heic", mime: "image/heic", kind: "image", magic: ftyp },
  { ext: ".heif", mime: "image/heif", kind: "image", magic: ftyp },
  { ext: ".avif", mime: "image/avif", kind: "image", magic: ftyp },
  { ext: ".mp4", mime: "video/mp4", kind: "video", magic: isoMedia },
  { ext: ".mov", mime: "video/quicktime", kind: "video", magic: isoMedia },
  { ext: ".m4v", mime: "video/x-m4v", kind: "video", magic: isoMedia },
  { ext: ".3gp", mime: "video/3gpp", kind: "video", magic: isoMedia },
  { ext: ".webm", mime: "video/webm", kind: "video", magic: (b) => at(b, 0, [0x1a, 0x45, 0xdf, 0xa3]) },
  { ext: ".mp3", mime: "audio/mpeg", kind: "audio", magic: (b) => ascii(b, 0, "ID3") || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0) },
  { ext: ".m4a", mime: "audio/mp4", kind: "audio", magic: ftyp },
  { ext: ".wav", mime: "audio/wav", kind: "audio", magic: (b) => ascii(b, 0, "RIFF") && ascii(b, 8, "WAVE") },
  { ext: ".aac", mime: "audio/aac", kind: "audio" },
  { ext: ".ogg", mime: "audio/ogg", kind: "audio", magic: (b) => ascii(b, 0, "OggS") },
  { ext: ".pdf", mime: "application/pdf", kind: "document", magic: (b) => ascii(b, 0, "%PDF-") },
  { ext: ".doc", mime: "application/msword", kind: "document", magic: ole },
  { ext: ".docx", mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", kind: "document", magic: zip },
  { ext: ".xls", mime: "application/vnd.ms-excel", kind: "document", magic: ole },
  { ext: ".xlsx", mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", kind: "document", magic: zip },
  { ext: ".csv", mime: "text/csv", kind: "document", magic: (b) => isPlainText(b) },
  { ext: ".txt", mime: "text/plain", kind: "document", magic: (b) => isPlainText(b) },
];

const ALIASES: Record<string, string> = { ".jpeg": ".jpg", ".jfif": ".jpg", ".qt": ".mov", ".mpeg": ".mp3" };

/** Text that no browser would treat as a page or script. */
function isPlainText(b: Buffer) {
  const head = b.subarray(0, 4096);
  if (head.includes(0)) return false;
  const s = head.toString("utf8").toLowerCase();
  return !/<\s*(html|script|svg|iframe|body|!doctype)/.test(s);
}

/** MB per kind. Generous: they only guard against abuse, not normal use. */
export const MAX_BYTES: Record<UploadKind, number> = {
  image: 20 * 1024 * 1024,
  document: 25 * 1024 * 1024,
  audio: 50 * 1024 * 1024,
  video: 250 * 1024 * 1024,
};
export const MAX_ANY_BYTES = Math.max(...Object.values(MAX_BYTES));

export type Checked = { ok: true; ext: string; mime: string; kind: UploadKind } | { ok: false; status: number; error: string };

/**
 * Works out what the file really is. The name's extension says what the
 * user picked; the bytes must agree with it. A photo saved with the wrong
 * image extension (a PNG named .jpg, common from phones) is stored as what
 * it really is rather than refused.
 */
export function checkFile(name: string, size: number, head: Buffer): Checked {
  const rawExt = (/\.[a-z0-9]{1,8}$/i.exec(name || "")?.[0] ?? "").toLowerCase();
  const ext = ALIASES[rawExt] ?? rawExt;
  let type = TYPES.find((t) => t.ext === ext);

  if (!type) {
    // No usable extension (e.g. a pasted image "blob"): go by the bytes,
    // images only.
    type = TYPES.find((t) => t.kind === "image" && t.magic && t.magic(head));
    if (!type) return { ok: false, status: 415, error: "This file type isn't supported" };
  } else if (type.magic && !type.magic(head)) {
    const real = type.kind === "image" ? TYPES.find((t) => t.kind === "image" && t.magic && t.magic(head)) : undefined;
    if (!real) return { ok: false, status: 415, error: "The file doesn't match its type" };
    type = real;
  }

  if (size <= 0) return { ok: false, status: 400, error: "The file is empty" };
  if (size > MAX_BYTES[type.kind]) {
    return { ok: false, status: 413, error: `The file is too large (max ${Math.round(MAX_BYTES[type.kind] / 1024 / 1024)} MB)` };
  }
  return { ok: true, ext: type.ext, mime: type.mime, kind: type.kind };
}

export type Uploader = { kind: "vendor" | "customer"; id: string } | null;

/**
 * Who is uploading, from `Authorization: Bearer <token>` — the backend's
 * own HS256 tokens (vendor OTP login: no role; customer: role "customer"),
 * verified with the shared JWT_SECRET. null when there's no valid token.
 */
export function uploaderFromAuth(header: string | null, secret: string | undefined, now = Date.now()): Uploader {
  const [scheme, token] = String(header || "").split(" ");
  if (scheme !== "Bearer" || !token || !secret) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  try {
    const head = JSON.parse(Buffer.from(parts[0], "base64url").toString("utf8"));
    if (head.alg !== "HS256") return null;
    const expected = crypto.createHmac("sha256", secret).update(`${parts[0]}.${parts[1]}`).digest();
    const given = Buffer.from(parts[2], "base64url");
    if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) return null;
    const claims = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
    if (typeof claims.exp === "number" && claims.exp * 1000 < now) return null;
    if (!claims.id) return null;
    if (claims.role === "customer") return { kind: "customer", id: String(claims.id) };
    if (!claims.role) return { kind: "vendor", id: String(claims.id) };
    return null;
  } catch {
    return null;
  }
}

/**
 * Who may upload what:
 *   report  (default) — everyone, as before; uploads without a valid token
 *                       are logged so the remaining callers can be found.
 *   enforce           — without a token: images only, up to 10 MB (guests
 *                       attach photos to notes before signing in).
 * Switched by UPLOAD_AUTH_MODE.
 */
export const ANON_IMAGE_MAX_BYTES = 10 * 1024 * 1024;

export function anonymousAllowed(mode: string | undefined, file: { kind: UploadKind }, size: number) {
  if (String(mode || "report").toLowerCase() !== "enforce") return true;
  return file.kind === "image" && size <= ANON_IMAGE_MAX_BYTES;
}

/** Simple per-instance limiter: `limit` uploads per `windowMs` per key. */
export function makeLimiter(limit: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  return (key: string, now = Date.now()) => {
    const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
    if (recent.length >= limit) {
      hits.set(key, recent);
      return false;
    }
    recent.push(now);
    hits.set(key, recent);
    if (hits.size > 5000) for (const k of hits.keys()) { hits.delete(k); if (hits.size <= 4000) break; }
    return true;
  };
}
