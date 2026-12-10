import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { anonymousAllowed, checkFile, makeLimiter, uploaderFromAuth, MAX_BYTES } from "./uploadPolicy.ts";

const bytes = (...parts: (number[] | string)[]) =>
  Buffer.concat(parts.map((p) => (typeof p === "string" ? Buffer.from(p, "latin1") : Buffer.from(p))));
const JPG = bytes([0xff, 0xd8, 0xff, 0xe0], "rest");
const PNG = bytes([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a]);
const PDF = bytes("%PDF-1.7\n");
const MP4 = bytes([0, 0, 0, 0x18], "ftypmp42");
const DOCX = bytes([0x50, 0x4b, 0x03, 0x04]);

test("every file kind the site's inputs offer is accepted, stored with our extension and type", () => {
  assert.deepEqual(checkFile("photo.JPEG", 100, JPG), { ok: true, ext: ".jpg", mime: "image/jpeg", kind: "image" });
  assert.equal((checkFile("a.png", 100, PNG) as { mime: string }).mime, "image/png");
  assert.equal((checkFile("policy.pdf", 100, PDF) as { kind: string }).kind, "document");
  assert.equal((checkFile("clip.mp4", 100, MP4) as { kind: string }).kind, "video");
  assert.equal((checkFile("clip.mov", 100, bytes([0, 0, 0, 8], "wide")) as { ok: boolean }).ok, true);
  assert.equal((checkFile("menu.docx", 100, DOCX) as { ok: boolean }).ok, true);
  assert.equal((checkFile("list.csv", 100, bytes("name,qty\nrose,4\n")) as { mime: string }).mime, "text/csv");
  assert.equal((checkFile("song.mp3", 100, bytes("ID3abc")) as { kind: string }).kind, "audio");
  assert.equal((checkFile("IMG_1.heic", 100, bytes([0, 0, 0, 0x18], "ftypheic")) as { ok: boolean }).ok, true);
});

test("a photo with the wrong image extension is stored as what it is; no extension goes by the bytes", () => {
  assert.equal((checkFile("phone.jpg", 100, PNG) as { ext: string }).ext, ".png");
  assert.equal((checkFile("blob", 100, JPG) as { ext: string }).ext, ".jpg");
});

test("pages, scripts and SVG are refused, as are lies about the type", () => {
  for (const name of ["x.html", "x.svg", "x.js", "x.exe", "x.php"]) {
    assert.equal(checkFile(name, 10, bytes("<html>")).ok, false, name);
  }
  assert.equal(checkFile("evil.pdf", 10, bytes("<html><script>")).ok, false);
  assert.equal(checkFile("evil.txt", 10, bytes("<!DOCTYPE html><script>alert(1)</script>")).ok, false);
  assert.equal(checkFile("evil.png", 10, bytes("<svg onload=alert(1)>")).ok, false);
  assert.equal(checkFile("blob", 10, bytes("hello")).ok, false);
});

test("size limits per kind, and empty files", () => {
  assert.equal(checkFile("a.jpg", 0, JPG).ok, false);
  assert.equal(checkFile("a.jpg", MAX_BYTES.image, JPG).ok, true);
  const big = checkFile("a.jpg", MAX_BYTES.image + 1, JPG);
  assert.equal(big.ok, false);
  assert.equal((big as { status: number }).status, 413);
  assert.equal(checkFile("a.mp4", MAX_BYTES.image + 1, MP4).ok, true, "videos get more room");
});

const SECRET = "test-secret";
const sign = (claims: object, secret = SECRET, alg = "HS256") => {
  const h = Buffer.from(JSON.stringify({ alg, typ: "JWT" })).toString("base64url");
  const p = Buffer.from(JSON.stringify(claims)).toString("base64url");
  const s = crypto.createHmac("sha256", secret).update(`${h}.${p}`).digest("base64url");
  return `Bearer ${h}.${p}.${s}`;
};

test("uploader: vendor and customer tokens are recognised; forged, expired and other roles are not", () => {
  const exp = Math.floor(Date.now() / 1000) + 3600;
  assert.deepEqual(uploaderFromAuth(sign({ id: "VEN1", exp }), SECRET), { kind: "vendor", id: "VEN1" });
  assert.deepEqual(uploaderFromAuth(sign({ id: "c1", role: "customer", exp }), SECRET), { kind: "customer", id: "c1" });
  assert.equal(uploaderFromAuth(sign({ id: "x", role: "admin", exp }), SECRET), null);
  assert.equal(uploaderFromAuth(sign({ id: "VEN1", exp }, "other"), SECRET), null, "wrong secret");
  assert.equal(uploaderFromAuth(sign({ id: "VEN1", exp: 1 }), SECRET), null, "expired");
  assert.equal(uploaderFromAuth(sign({ id: "VEN1", exp }, SECRET, "none"), SECRET), null, "alg none");
  assert.equal(uploaderFromAuth(null, SECRET), null);
  assert.equal(uploaderFromAuth("Bearer garbage", SECRET), null);
  assert.equal(uploaderFromAuth(sign({ id: "VEN1", exp }), undefined), null, "no secret configured");
});

test("anonymous uploads: everything in report mode; enforce keeps guests' photos only", () => {
  assert.equal(anonymousAllowed(undefined, { kind: "video" }, 1e8), true);
  assert.equal(anonymousAllowed("report", { kind: "document" }, 1e6), true);
  assert.equal(anonymousAllowed("enforce", { kind: "image" }, 5e6), true);
  assert.equal(anonymousAllowed("enforce", { kind: "image" }, 11 * 1024 * 1024), false);
  assert.equal(anonymousAllowed("ENFORCE", { kind: "document" }, 10), false);
});

test("limiter", () => {
  const hit = makeLimiter(2, 1000);
  assert.equal(hit("a", 0), true);
  assert.equal(hit("a", 10), true);
  assert.equal(hit("a", 20), false);
  assert.equal(hit("b", 20), true);
  assert.equal(hit("a", 1500), true, "window passed");
});
