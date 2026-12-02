import { NextRequest, NextResponse } from "next/server";
import {
  COOKIE,
  createPreviewSession,
  isPreviewCode,
  MAX_AGE,
  previewConfigured,
  PRIVATE_HEADERS,
} from "../../../lib/server/access";

export const dynamic = "force-dynamic";

function isHttps(request: NextRequest) {
  return (
    request.nextUrl.protocol === "https:" ||
    request.headers.get("x-forwarded-proto") === "https"
  );
}

export async function POST(request: NextRequest) {
  if (!previewConfigured()) {
    return NextResponse.json(
      { error: "La vista previa no está configurada en este despliegue." },
      { status: 503, headers: PRIVATE_HEADERS },
    );
  }

  const body = await request.json().catch(() => null);
  const valid = typeof body?.code === "string" && isPreviewCode(body.code);
  if (!valid) {
    return NextResponse.json(
      { error: "Ese código no coincide. Revisa e inténtalo otra vez." },
      { status: 401, headers: PRIVATE_HEADERS },
    );
  }

  const session = createPreviewSession();
  if (!session) {
    return NextResponse.json(
      { error: "No pudimos iniciar la vista previa." },
      { status: 500, headers: PRIVATE_HEADERS },
    );
  }

  const response = NextResponse.json({ ok: true }, { headers: PRIVATE_HEADERS });
  response.cookies.set(COOKIE, session, {
    httpOnly: true,
    secure: isHttps(request),
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
  return response;
}

export function DELETE(request: NextRequest) {
  const response = NextResponse.json({ ok: true }, { headers: PRIVATE_HEADERS });
  response.cookies.set(COOKIE, "", {
    httpOnly: true,
    secure: isHttps(request),
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
