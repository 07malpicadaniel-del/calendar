import { NextRequest, NextResponse } from "next/server";
import { hasAccess, PRIVATE_HEADERS } from "../../../lib/server/access";
import { getCalendar } from "../../../lib/server/schedule";

export function GET(request: NextRequest) {
  if (!hasAccess(request)) {
    return NextResponse.json({ error: "Necesitas el código de invitación." }, { status: 401, headers: PRIVATE_HEADERS });
  }

  return NextResponse.json(getCalendar(), { headers: PRIVATE_HEADERS });
}
