import { NextRequest, NextResponse } from "next/server";
import { configured, COOKIE, createSession, MAX_AGE, PRIVATE_HEADERS, roleForCode } from "../../../lib/server/access";

export async function POST(request: NextRequest) {
  if (!configured()) {
    return NextResponse.json({ error: "El calendario todavía no está configurado." }, { status: 503, headers: PRIVATE_HEADERS });
  }

  const body = await request.json().catch(() => null);
  const role = typeof body?.code === "string" ? roleForCode(body.code.trim()) : null;
  if (!role) {
    return NextResponse.json({ error: "Ese código no coincide. Revisa e inténtalo otra vez." }, { status: 401, headers: PRIVATE_HEADERS });
  }

  const response = NextResponse.json({ ok: true }, { headers: PRIVATE_HEADERS });
  response.cookies.set(COOKIE, createSession(role), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
  return response;
}


export function DELETE() {
  const response = NextResponse.json({ ok: true }, { headers: PRIVATE_HEADERS });
  response.cookies.delete(COOKIE);
  return response;
}
