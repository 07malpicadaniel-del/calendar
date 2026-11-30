import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { NextRequest, NextResponse } from "next/server";
import gifts from "../../../../content/gifts.json";
import { getRole, PRIVATE_HEADERS } from "../../../../lib/server/access";
import { isUnlocked, isValidDay } from "../../../../lib/server/schedule";
import type { Gift } from "../../../../lib/types";

export const runtime = "nodejs";

const catalog = gifts as Gift[];

export async function GET(request: NextRequest, context: RouteContext<"/api/gifts/[day]">) {
  const role = getRole(request);
  if (!role) {
    return NextResponse.json({ error: "Vuelve a introducir el código." }, { status: 401, headers: PRIVATE_HEADERS });
  }

  const { day: parameter } = await context.params;
  const day = Number(parameter);
  if (String(day) !== parameter || !isValidDay(day)) {
    return NextResponse.json({ error: "No encontramos esa casilla." }, { status: 404, headers: PRIVATE_HEADERS });
  }

  if (role === "guest" && !isUnlocked(day)) {
    return NextResponse.json({ error: "Este regalo todavía está cerrado." }, { status: 403, headers: PRIVATE_HEADERS });
  }

  const gift = catalog[day - 1];
  if (request.nextUrl.searchParams.has("foto")) {
    if (gift.kind !== "photo") return new Response(null, { status: 404, headers: PRIVATE_HEADERS });

    const photo = await readFile(join(process.cwd(), "content", `c${day}.jpeg`));
    return new Response(new Uint8Array(photo), {
      headers: { ...PRIVATE_HEADERS, "Content-Type": "image/jpeg", "X-Content-Type-Options": "nosniff" },
    });
  }

  return NextResponse.json(gift, { headers: PRIVATE_HEADERS });
}
