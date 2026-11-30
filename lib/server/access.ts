import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";

export const COOKIE = "advent_access";
export const MAX_AGE = 60 * 60 * 24 * 90;
export const PRIVATE_HEADERS = { "Cache-Control": "private, no-store" };

export function configured() {
  return Boolean(process.env.ADVENT_ACCESS_CODE && process.env.ADVENT_SESSION_SECRET);
}

function same(left: string, right: string) {
  const hash = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(hash(left), hash(right));
}

function signature(expires: string) {
  return createHmac("sha256", process.env.ADVENT_SESSION_SECRET!)
    .update(`advent:${expires}:${process.env.ADVENT_ACCESS_CODE}`)
    .digest("base64url");
}

export function checkCode(code: string) {
  return configured() && same(code, process.env.ADVENT_ACCESS_CODE!);
}

export function createSession() {
  const expires = String(Math.floor(Date.now() / 1000) + MAX_AGE);
  return `${expires}.${signature(expires)}`;
}

export function hasAccess(request: NextRequest) {
  const value = request.cookies.get(COOKIE)?.value;
  if (!configured() || !value) return false;

  const [expires, signed, extra] = value.split(".");
  return extra === undefined && Boolean(
    /^\d{10}$/.test(expires) && signed &&
    Number(expires) > Math.floor(Date.now() / 1000) &&
    same(signed, signature(expires))
  );
}
