import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";

type Role = "guest" | "preview";

export const COOKIE = "advent_access";
export const MAX_AGE = 60 * 60 * 24 * 90;
export const PRIVATE_HEADERS = { "Cache-Control": "private, no-store" };

export function configured() {
  return Boolean(codeFor("guest")?.trim() && process.env.ADVENT_SESSION_SECRET?.trim());
}

function same(left: string, right: string) {
  const hash = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(hash(left), hash(right));
}

function codeFor(role: Role) {
  return role === "preview" ? process.env.ADVENT_PREVIEW_CODE : process.env.ADVENT_ACCESS_CODE;
}

function signature(expires: string, role: Role, code: string) {
  const purpose = role === "preview" ? "advent-preview" : "advent";
  return createHmac("sha256", process.env.ADVENT_SESSION_SECRET!)
    .update(`${purpose}:${expires}:${code}`)
    .digest("base64url");
}

export function roleForCode(code: string): Role | null {
  if (!configured()) return null;
  const guestCode = codeFor("guest");
  if (guestCode && same(code, guestCode.trim())) return "guest";
  const previewCode = codeFor("preview");
  if (previewCode?.trim() && same(code, previewCode.trim())) return "preview";
  return null;
}

export function createSession(role: Role) {
  const expires = String(Math.floor(Date.now() / 1000) + MAX_AGE);
  const session = `${expires}.${signature(expires, role, codeFor(role)!)}`;
  return role === "preview" ? `preview.${session}` : session;
}

export function getRole(request: NextRequest): Role | null {
  const value = request.cookies.get(COOKIE)?.value;
  if (!configured() || !value) return null;

  const role = value.startsWith("preview.") ? "preview" : "guest";
  const session = role === "preview" ? value.slice("preview.".length) : value;
  const code = codeFor(role);
  const [expires, signed, extra] = session.split(".");
  if (extra !== undefined || !/^\d{10}$/.test(expires) || !signed || !code ||
      Number(expires) <= Math.floor(Date.now() / 1000)) return null;

  return same(signed, signature(expires, role, code)) ? role : null;
}
