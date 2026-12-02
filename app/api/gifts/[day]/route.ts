import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { NextRequest, NextResponse } from "next/server";
import gifts from "../../../../content/gifts.json";
import { isUnlocked, isValidDay, NO_STORE_HEADERS } from "../../../../lib/server/schedule";
import type { Gift } from "../../../../lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const catalog = gifts as Gift[];

export async function GET(request: NextRequest, context: RouteContext<"/api/gifts/[day]">) {
  const { day: parameter } = await context.params;
  const day = Number(parameter);
  if (String(day) !== parameter || !isValidDay(day)) {
    return NextResponse.json({ error: "No encontramos esa casilla." }, { status: 404, headers: NO_STORE_HEADERS });
  }

  if (!isUnlocked(day)) {
    return NextResponse.json({ error: "Este regalo todavía está cerrado." }, { status: 403, headers: NO_STORE_HEADERS });
  }

  const gift = catalog[day - 1];
  if (request.nextUrl.searchParams.has("foto")) {
    if (gift.kind !== "photo") return new Response(null, { status: 404, headers: NO_STORE_HEADERS });

    const photo = await readFile(join(process.cwd(), "content", `c${day}.jpeg`));
    return new Response(new Uint8Array(photo), {
      headers: { ...NO_STORE_HEADERS, "Content-Type": "image/jpeg", "X-Content-Type-Options": "nosniff" },
    });
  }

  return NextResponse.json(gift, { headers: NO_STORE_HEADERS });
}
