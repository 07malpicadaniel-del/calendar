import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";

export type Role = "guest" | "preview";

export const COOKIE = "advent_access";
export const MAX_AGE = 60 * 60 * 24 * 90;
export const PRIVATE_HEADERS = { "Cache-Control": "private, no-store" };

function same(left: string, right: string) {
  const hash = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(hash(left), hash(right));
}

function previewCode() {
  return process.env.ADVENT_PREVIEW_CODE?.trim() || null;
}

function sessionSecret() {
  const configured = process.env.ADVENT_SESSION_SECRET?.trim();
  if (configured) return configured;
  const code = previewCode();
  if (!code) return null;
  return createHash("sha256").update(`advent-preview-secret:${code}`).digest("hex");
}

export function previewConfigured() {
  return Boolean(previewCode() && sessionSecret());
}

function signature(expires: string, code: string) {
  const secret = sessionSecret();
  if (!secret) return null;
  return createHmac("sha256", secret)
    .update(`advent-preview:${expires}:${code}`)
    .digest("base64url");
}

export function isPreviewCode(code: string): boolean {
  const expected = previewCode();
  return Boolean(expected && same(code.trim(), expected));
}

export function createPreviewSession(): string | null {
  const code = previewCode();
  if (!code) return null;
  const expires = String(Math.floor(Date.now() / 1000) + MAX_AGE);
  const signed = signature(expires, code);
  if (!signed) return null;
  return `preview.${expires}.${signed}`;
}

export function getRole(request: NextRequest): Role {
  const value = request.cookies.get(COOKIE)?.value;
  const code = previewCode();
  if (!value || !code || !value.startsWith("preview.")) return "guest";

  const session = value.slice("preview.".length);
  const [expires, signed, extra] = session.split(".");
  if (
    extra !== undefined ||
    !/^\d{10}$/.test(expires) ||
    !signed ||
    Number(expires) <= Math.floor(Date.now() / 1000)
  ) {
    return "guest";
  }

  const expected = signature(expires, code);
  return expected && same(signed, expected) ? "preview" : "guest";
}
